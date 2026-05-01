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
        self.bucket_name = getattr(settings, "SUPABASE_STORAGE_BUCKET", "products")
        self.supabase_url = getattr(settings, "SUPABASE_URL", "").rstrip("/")
        self._local_storage = FileSystemStorage(
            location=getattr(settings, "MEDIA_ROOT", None),
            base_url=getattr(settings, "MEDIA_URL", None),
        )

    def _use_supabase(self) -> bool:
        return bool(getattr(settings, "SUPABASE_CONFIGURED", False) and supabase_client is not None)

    def _normalize_name(self, name: str) -> str:
        normalized = str(PurePosixPath(str(name).replace("\\", "/"))).lstrip("/")

        # Local upload_to usa "products/"; no bucket products queremos apenas o filename/dir relativo.
        prefix = "products/"
        if normalized.startswith(prefix):
            normalized = normalized[len(prefix) :]

        return normalized or uuid4().hex

    def _public_url(self, normalized_name: str) -> str:
        return f"{self.supabase_url}/storage/v1/object/public/{self.bucket_name}/{normalized_name}"

    def _open(self, name, mode="rb"):
        if not self._use_supabase():
            return self._local_storage._open(name, mode)
        raise NotImplementedError("Abertura direta de ficheiros remotos não suportada.")

    def _save(self, name, content):
        if not self._use_supabase():
            return self._local_storage._save(name, content)

        normalized_name = self._normalize_name(name)
        upload_name = normalized_name

        if self.exists(normalized_name):
            parent = posixpath.dirname(normalized_name)
            filename = posixpath.basename(normalized_name)
            upload_name = f"{uuid4().hex}_{filename}"
            if parent:
                upload_name = posixpath.join(parent, upload_name)

        file_obj = getattr(content, "file", content)
        if hasattr(file_obj, "seek"):
            file_obj.seek(0)

        content_type = mimetypes.guess_type(upload_name)[0] or "application/octet-stream"

        supabase_client.storage.from_(self.bucket_name).upload(
            path=upload_name,
            file=file_obj,
            file_options={"content-type": content_type, "upsert": "false"},
        )

        return upload_name

    def delete(self, name):
        if not name:
            return

        if not self._use_supabase():
            self._local_storage.delete(name)
            return

        supabase_client.storage.from_(self.bucket_name).remove([self._normalize_name(name)])

    def exists(self, name):
        if not self._use_supabase():
            return self._local_storage.exists(name)

        normalized_name = self._normalize_name(name)
        directory = posixpath.dirname(normalized_name)
        filename = posixpath.basename(normalized_name)

        files = supabase_client.storage.from_(self.bucket_name).list(directory or "")
        return any(item.get("name") == filename for item in files)

    def url(self, name):
        if not self._use_supabase():
            return self._local_storage.url(name)

        normalized_name = self._normalize_name(name)
        return self._public_url(normalized_name)

    def size(self, name):
        if not self._use_supabase():
            return self._local_storage.size(name)

        normalized_name = self._normalize_name(name)
        directory = posixpath.dirname(normalized_name)
        filename = posixpath.basename(normalized_name)
        files = supabase_client.storage.from_(self.bucket_name).list(directory or "")

        for item in files:
            if item.get("name") == filename:
                metadata = item.get("metadata") or {}
                return int(metadata.get("size") or 0)

        return 0

    def path(self, name):
        if not self._use_supabase():
            return self._local_storage.path(name)
        raise NotImplementedError("SupabaseStorage não expõe caminho local.")
