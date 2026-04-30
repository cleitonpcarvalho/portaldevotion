from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemDetailSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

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
        profile = obj.distribuidora
        return {
            "id": profile.id,
            "username": profile.user.username,
            "referral_code": profile.referral_code,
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
