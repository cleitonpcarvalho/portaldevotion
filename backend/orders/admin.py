from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "order_code",
        "distribuidora",
        "status",
        "total_amount",
        "total_points",
        "payment_reference",
        "created_at",
        "confirmed_at",
    )
    list_filter = ("status", "created_at", "confirmed_at")
    search_fields = ("order_code", "distribuidora__user__username", "payment_reference")
    inlines = (OrderItemInline,)


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "order",
        "product",
        "quantity",
        "unit_price",
        "unit_points",
        "subtotal",
    )
    search_fields = ("order__order_code", "product__name")
