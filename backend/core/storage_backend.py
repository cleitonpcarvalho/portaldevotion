import mimetypes
import posixpath
from pathlib import PurePosixPath
from uuid import uuid4

from django.conf import settings
from django.core.files.storage import FileSystemStorage, Storage
from django.utils.deconstruct import deconstructible

from .supabase_client import supabase_client


@deconstructible
class SupabaseStorage(Storage):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.default_bucket = getattr(settings, "SUPABASE_STORAGE_BUCKET", "products")
        self.products_bucket = getattr(settings, "SUPABASE_PRODUCTS_BUCKET", "products")
        self.avatars_bucket = getattr(settings, "SUPABASE_AVATARS_BUCKET", "avatars")
        self.supabase_url = getattr(settings, "SUPABASE_URL", "").rstrip("/")
        self._local_storage = FileSystemStorage(
            location=getattr(settings, "MEDIA_ROOT", None),
            base_url=getattr(settings, "MEDIA_URL", None),
        )

    def _use_supabase(self) -> bool:
        return bool(getattr(settings, "SUPABASE_CONFIGURED", False) and supabase_client is not None)

    def _normalize_path(self, name: str) -> str:
        return str(PurePosixPath(str(name).replace("\\", "/"))).lstrip("/")

    def _resolve_bucket_and_object(self, name: str) -> tuple[str, str, str | None]:
        normalized = self._normalize_path(name)

        if normalized.startswith("products/"):
            object_name = normalized[len("products/") :] or uuid4().hex
            return self.products_bucket, object_name, "products"

        if normalized.startswith("avatars/"):
            object_name = normalized[len("avatars/") :] or uuid4().hex
            return self.avatars_bucket, object_name, "avatars"

        return self.default_bucket, (normalized or uuid4().hex), None

    def _to_storage_name(self, object_name: str, prefix: str | None) -> str:
        if prefix:
            return f"{prefix}/{object_name}"
        return object_name

    def _public_url(self, bucket: str, object_name: str) -> str:
        return f"{self.supabase_url}/storage/v1/object/public/{bucket}/{object_name}"

    def _open(self, name, mode="rb"):
        if not self._use_supabase():
            return self._local_storage._open(name, mode)
        raise NotImplementedError("Abertura direta de ficheiros remotos não suportada.")

    def _save(self, name, content):
        if not self._use_supabase():
            return self._local_storage._save(name, content)

        bucket, object_name, prefix = self._resolve_bucket_and_object(name)
        upload_name = object_name

        if self.exists(name):
            parent = posixpath.dirname(object_name)
            filename = posixpath.basename(object_name)
            upload_name = f"{uuid4().hex}_{filename}"
            if parent:
                upload_name = posixpath.join(parent, upload_name)

        file_obj = getattr(content, "file", content)
        if hasattr(file_obj, "seek"):
            file_obj.seek(0)

        content_type = mimetypes.guess_type(upload_name)[0] or "application/octet-stream"

        supabase_client.storage.from_(bucket).upload(
            path=upload_name,
            file=file_obj,
            file_options={"content-type": content_type, "upsert": "false"},
        )

        return self._to_storage_name(upload_name, prefix)

    def delete(self, name):
        if not name:
            return

        if not self._use_supabase():
            self._local_storage.delete(name)
            return

        bucket, object_name, _ = self._resolve_bucket_and_object(name)
        supabase_client.storage.from_(bucket).remove([object_name])

    def exists(self, name):
        if not self._use_supabase():
            return self._local_storage.exists(name)

        bucket, object_name, _ = self._resolve_bucket_and_object(name)
        directory = posixpath.dirname(object_name)
        filename = posixpath.basename(object_name)

        files = supabase_client.storage.from_(bucket).list(directory or "")
        return any(item.get("name") == filename for item in files)

    def url(self, name):
        if not self._use_supabase():
            return self._local_storage.url(name)

        bucket, object_name, _ = self._resolve_bucket_and_object(name)
        return self._public_url(bucket, object_name)

    def size(self, name):
        if not self._use_supabase():
            return self._local_storage.size(name)

        bucket, object_name, _ = self._resolve_bucket_and_object(name)
        directory = posixpath.dirname(object_name)
        filename = posixpath.basename(object_name)
        files = supabase_client.storage.from_(bucket).list(directory or "")

        for item in files:
            if item.get("name") == filename:
                metadata = item.get("metadata") or {}
                return int(metadata.get("size") or 0)

        return 0

    def path(self, name):
        if not self._use_supabase():
            return self._local_storage.path(name)
        raise NotImplementedError("SupabaseStorage não expõe caminho local.")
