from datetime import timedelta
import os
from pathlib import Path
import socket
from urllib.parse import unquote

from corsheaders.defaults import default_headers
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR.parent / ".env")


def _env_bool(key: str, default: bool = False) -> bool:
    return os.getenv(key, str(default)).strip().lower() in {"1", "true", "yes", "on"}


def _env_list(key: str, default: str = "") -> list[str]:
    return [item.strip() for item in os.getenv(key, default).split(",") if item.strip()]


def _parse_database_url(database_url: str) -> dict[str, str | int]:
    database_url = database_url.strip().strip('"').strip("'")
    if not database_url or not database_url.startswith("postgresql://"):
        raise ValueError("DATABASE_URL must use the postgresql:// scheme.")

    without_scheme = database_url[len("postgresql://") :]
    credentials, host_section = without_scheme.rsplit("@", 1)
    username, password = credentials.split(":", 1)
    host_port, database_name = host_section.split("/", 1)

    if ":" in host_port:
        host, port = host_port.rsplit(":", 1)
    else:
        host, port = host_port, "5432"

    db_config: dict[str, str | int | dict[str, str]] = {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": unquote(database_name.split("?", 1)[0]),
        "USER": unquote(username),
        "PASSWORD": unquote(password),
        "HOST": host,
        "PORT": int(port),
        "OPTIONS": {
            "sslmode": os.getenv("DB_SSLMODE", "require"),
        },
    }

    try:
        hostaddr = socket.getaddrinfo(host, None, family=socket.AF_INET, type=socket.SOCK_STREAM)[0][4][0]
        db_config["OPTIONS"]["hostaddr"] = hostaddr
    except (socket.gaierror, IndexError):
        pass

    return db_config


SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "unsafe-dev-key")
DEBUG = _env_bool("DEBUG", default=True)
ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8002").rstrip("/")
SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "").strip()
SUPABASE_STORAGE_BUCKET = os.getenv("SUPABASE_STORAGE_BUCKET", "products").strip() or "products"
SUPABASE_PRODUCTS_BUCKET = os.getenv("SUPABASE_PRODUCTS_BUCKET", "products").strip() or "products"
SUPABASE_AVATARS_BUCKET = os.getenv("SUPABASE_AVATARS_BUCKET", "avatars").strip() or "avatars"

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "accounts",
    "network",
    "products",
    "orders",
    "commissions",
    "dashboard",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "core.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    }
]

WSGI_APPLICATION = "core.wsgi.application"

DATABASES = {"default": _parse_database_url(os.getenv("DATABASE_URL", ""))}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "pt-pt"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

def _is_supabase_configured() -> bool:
    key = SUPABASE_SERVICE_KEY.strip()
    placeholder_values = {"YOUR_SERVICE_ROLE_KEY", "YOUR_SUPABASE_SERVICE_KEY"}
    return (
        bool(SUPABASE_URL)
        and bool(key)
        and key not in placeholder_values
        and not key.startswith("sb_publishable_")
        and len(key) > 20
    )


SUPABASE_CONFIGURED = _is_supabase_configured()
USE_SUPABASE_STORAGE = SUPABASE_CONFIGURED

if USE_SUPABASE_STORAGE:
    DEFAULT_FILE_STORAGE = "core.storage_backend.SupabaseStorage"
    STORAGES = {
        "default": {
            "BACKEND": "core.storage_backend.SupabaseStorage",
        },
        "staticfiles": {
            "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
        },
    }
else:
    DEFAULT_FILE_STORAGE = "django.core.files.storage.FileSystemStorage"
    STORAGES = {
        "default": {
            "BACKEND": "django.core.files.storage.FileSystemStorage",
        },
        "staticfiles": {
            "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
        },
    }

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": False,
    "BLACKLIST_AFTER_ROTATION": True,
}

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:5182").split(",")
]
CORS_ALLOW_HEADERS = list(default_headers) + [
    "cache-control",
    "pragma",
    "expires",
]
CORS_ALLOW_ALL_ORIGINS = os.getenv("CORS_ALLOW_ALL_ORIGINS", "False") == "True"
CSRF_TRUSTED_ORIGINS = CORS_ALLOWED_ORIGINS
