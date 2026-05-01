from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemDetailSerializer(serializers.ModelSerializer):
    product_id = serializers.SerializerMethodField()
    product_name = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            "id",
            "product_id",
            "product_name",
            "quantity",
            "unit_price",
            "unit_points",
            "subtotal",
        )

    def get_product_id(self, obj: OrderItem):
        return getattr(obj, "product_id", None)

    def get_product_name(self, obj: OrderItem):
        try:
            product = getattr(obj, "product", None)
        except Exception:
            product = None
        if not product:
            return "Produto removido"
        return getattr(product, "name", "Produto removido")


class OrderSummarySerializer(serializers.ModelSerializer):
    distribuidora = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = (
            "id",
            "order_code",
            "status",
            "total_amount",
            "total_points",
            "created_at",
            "distribuidora",
        )

    def get_distribuidora(self, obj: Order):
        try:
            profile = getattr(obj, "distribuidora", None)
        except Exception:
            profile = None
        if not profile:
            return {
                "id": None,
                "username": "Distribuidora removida",
                "referral_code": None,
            }

        user = getattr(profile, "user", None)
        username = (
            getattr(user, "username", None)
            or getattr(profile, "referral_code", None)
            or f"Distribuidora {getattr(profile, 'id', '-')}"
        )
        return {
            "id": getattr(profile, "id", None),
            "username": username,
            "referral_code": getattr(profile, "referral_code", None),
        }


class OrderDetailSerializer(OrderSummarySerializer):
    items = OrderItemDetailSerializer(many=True, read_only=True)

    class Meta(OrderSummarySerializer.Meta):
        fields = OrderSummarySerializer.Meta.fields + (
            "confirmed_at",
            "payment_reference",
            "notes",
            "items",
        )


class OrderCreateItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    items = OrderCreateItemSerializer(many=True, allow_empty=False)
