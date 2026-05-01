from django.conf import settings
from rest_framework import serializers

from .models import Product


def _build_absolute_image_url(obj: Product, request) -> str | None:
    if not obj.image:
        return None

    name = str(obj.image)
    if name.startswith("http"):
        return name

    normalized_name = name.replace("\\", "/").lstrip("/")
    if normalized_name.startswith("products/"):
        normalized_name = normalized_name[len("products/") :]

    supabase_url = settings.SUPABASE_URL.rstrip("/")
    if supabase_url:
        return f"{supabase_url}/storage/v1/object/public/products/{normalized_name}"

    if request:
        return request.build_absolute_uri(f"/media/{normalized_name}")

    return None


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
    linked_orders_count = serializers.SerializerMethodField(read_only=True)
    can_delete = serializers.SerializerMethodField(read_only=True)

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
            "linked_orders_count",
            "can_delete",
            "created_at",
        )
        read_only_fields = ("id", "created_at", "image_url", "linked_orders_count", "can_delete")

    def get_image_url(self, obj: Product):
        request = self.context.get("request")
        return _build_absolute_image_url(obj, request)

    def get_linked_orders_count(self, obj: Product):
        annotated_count = getattr(obj, "linked_orders_count", None)
        if annotated_count is not None:
            return int(annotated_count)
        return int(obj.order_items.count())

    def get_can_delete(self, obj: Product):
        return self.get_linked_orders_count(obj) == 0
