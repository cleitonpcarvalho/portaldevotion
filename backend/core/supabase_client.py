import os
from typing import Optional

from django.conf import settings
from supabase import Client, create_client

SUPABASE_URL = getattr(settings, "SUPABASE_URL", os.getenv("SUPABASE_URL", "")).strip()
SUPABASE_SERVICE_KEY = getattr(settings, "SUPABASE_SERVICE_KEY", os.getenv("SUPABASE_SERVICE_KEY", "")).strip()


def _build_client() -> Optional[Client]:
    if not getattr(settings, "SUPABASE_CONFIGURED", False):
        return None

    try:
        return create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    except Exception:
        return None


supabase_client = _build_client()
