from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve

from accounts.views import AdminUserCreateView
from . import admin_config


def health_check(_request):
    return JsonResponse({"status": "ok", "service": "portal-devotion-backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/products/", include("products.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/network/", include("network.urls")),
    path("api/admin/commissions/", include("commissions.admin_urls")),
    path("api/admin/users/create/", AdminUserCreateView.as_view(), name="admin-users-create"),
    path("api/admin/", include("network.admin_urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif not getattr(settings, "USE_SUPABASE_STORAGE", False):
    media_prefix = settings.MEDIA_URL.lstrip("/")
    urlpatterns += [
        re_path(
            rf"^{media_prefix}(?P<path>.*)$",
            serve,
            {"document_root": settings.MEDIA_ROOT},
        )
    ]
