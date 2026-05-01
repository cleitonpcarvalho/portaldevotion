from decimal import Decimal

from django.conf import settings
from django.db import models

from core.storage_backend import SupabaseStorage


def _product_image_storage():
    if getattr(settings, "SUPABASE_CONFIGURED", False):
        return SupabaseStorage()
    return None


class Product(models.Model):
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to="products/", storage=_product_image_storage(), null=True, blank=True)
    price_admin = models.DecimalField(max_digits=12, decimal_places=2)
    price_catalog = models.DecimalField(max_digits=12, decimal_places=2)
    points = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
