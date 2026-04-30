import random
import string
from decimal import Decimal

from django.db import models


class Order(models.Model):
    STATUS_PENDING = "pendente"
    STATUS_CONFIRMED = "confirmado"
    STATUS_CANCELLED = "cancelado"
    STATUS_CHOICES = (
        (STATUS_PENDING, "Pendente"),
        (STATUS_CONFIRMED, "Confirmado"),
        (STATUS_CANCELLED, "Cancelado"),
    )

    distribuidora = models.ForeignKey("accounts.UserProfile", on_delete=models.CASCADE, related_name="orders")
    order_code = models.CharField(max_length=12, unique=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    total_points = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    payment_reference = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.order_code

    def _generate_order_code(self):
        while True:
            suffix = "".join(random.choices(string.ascii_uppercase, k=8))
            code = f"DEV-{suffix}"
            if not Order.objects.filter(order_code=code).exists():
                return code

    def save(self, *args, **kwargs):
        if not self.order_code:
            self.order_code = self._generate_order_code()
        super().save(*args, **kwargs)


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("products.Product", on_delete=models.PROTECT, related_name="order_items")
    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    unit_points = models.DecimalField(max_digits=12, decimal_places=2)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.order.order_code} - {self.product.name}"
