from django.conf import settings
from rest_framework import serializers

from .models import Product


def _build_absolute_image_url(obj: Product, request) -> str | None:
    if not obj.image:
        return None

    raw_url = obj.image.url or ""
    if raw_url.startswith("http://") or raw_url.startswith("https://"):
        return raw_url

    normalized_path = raw_url if raw_url.startswith("/") else f"/{raw_url}"

    if request:
        return request.build_absolute_uri(normalized_path)

    backend_url = getattr(settings, "BACKEND_URL", "").rstrip("/")
    if backend_url:
        return f"{backend_url}{normalized_path}"

    return normalized_path


class ProductBaseSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ("id", "name", "description", "image_url")

    def get_image_url(self, obj: Product):
        request = self.context.get("request")
        return _build_absolute_image_url(obj, request)


class ProductCatalogSerializer(ProductBaseSerializer):
    class Meta(ProductBaseSerializer.Meta):
        fields = ProductBaseSerializer.Meta.fields + ("price_catalog",)


class ProductDistribuidoraSerializer(ProductBaseSerializer):
    class Meta(ProductBaseSerializer.Meta):
        fields = ProductBaseSerializer.Meta.fields + ("price_admin", "price_catalog", "points")


class ProductAdminSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Product
        fields = (
            "id",
            "name",
            "description",
            "image",
            "image_url",
            "price_admin",
            "price_catalog",
            "points",
            "is_active",
            "created_at",
        )
        read_only_fields = ("id", "created_at", "image_url")

    def get_image_url(self, obj: Product):
        request = self.context.get("request")
        return _build_absolute_image_url(obj, request)
