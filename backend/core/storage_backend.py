import logging
import os
import uuid

from django.conf import settings
from django.core.files.storage import Storage

logger = logging.getLogger(__name__)


class SupabaseStorage(Storage):
    def __init__(self):
        from supabase import create_client

        self.supabase = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_KEY,
        )
        self.products_bucket = getattr(settings, "SUPABASE_PRODUCTS_BUCKET", "products")
        self.avatars_bucket = getattr(settings, "SUPABASE_AVATARS_BUCKET", "avatars")
        self.bucket = self.products_bucket

    def _resolve_bucket_and_name(self, name: str) -> tuple[str, str]:
        normalized = str(name or "").lstrip("/")
        if normalized.startswith("avatars/"):
            return self.avatars_bucket, normalized.replace("avatars/", "", 1)
        if normalized.startswith("products/"):
            return self.products_bucket, normalized.replace("products/", "", 1)
        return self.bucket, normalized

    def _save(self, name, content):
        try:
            bucket, normalized_name = self._resolve_bucket_and_name(name)
            ext = os.path.splitext(normalized_name)[1] or os.path.splitext(str(name))[1]
            unique_name = f"{uuid.uuid4().hex}{ext}"

            file_data = content.read()
            self.supabase.storage.from_(bucket).upload(
                unique_name,
                file_data,
                {
                    "content-type": content.content_type if hasattr(content, "content_type") else "image/jpeg",
                    "upsert": "true",
                },
            )

            if bucket == self.avatars_bucket:
                return f"avatars/{unique_name}"
            if bucket == self.products_bucket:
                return unique_name
            return unique_name
        except Exception as exc:
            logger.error("Supabase upload error: %s", exc)
            raise

    def url(self, name):
        if not name:
            return None
        if str(name).startswith("http"):
            return name

        bucket, normalized_name = self._resolve_bucket_and_name(name)
        return f"{settings.SUPABASE_URL}/storage/v1/object/public/{bucket}/{normalized_name}"

    def exists(self, name):
        return False

    def delete(self, name):
        try:
            if not name:
                return
            bucket, normalized_name = self._resolve_bucket_and_name(name)
            self.supabase.storage.from_(bucket).remove([normalized_name])
        except Exception:
            pass
