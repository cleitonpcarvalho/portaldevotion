import uuid
from decimal import Decimal

from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    ROLE_ADMIN = "admin"
    ROLE_DISTRIBUIDORA = "distribuidora"
    ROLE_CHOICES = (
        (ROLE_ADMIN, "Admin"),
        (ROLE_DISTRIBUIDORA, "Distribuidora"),
    )

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_DISTRIBUIDORA)
    sponsor = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="directs")
    referral_code = models.CharField(max_length=12, unique=True, blank=True)
    rank = models.ForeignKey("network.Rank", null=True, blank=True, on_delete=models.SET_NULL, related_name="profiles")
    is_active_this_month = models.BooleanField(default=False)
    personal_volume_this_month = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    group_volume_this_month = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    total_points = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    qualified_directs_this_month = models.IntegerField(default=0)
    phone = models.CharField(max_length=50, blank=True)
    country = models.CharField(max_length=100, blank=True)
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.user.get_username()

    def _generate_referral_code(self):
        while True:
            code = uuid.uuid4().hex[:10].upper()
            if not UserProfile.objects.filter(referral_code=code).exists():
                return code

    def save(self, *args, **kwargs):
        if not self.referral_code:
            self.referral_code = self._generate_referral_code()
        super().save(*args, **kwargs)

    def get_ancestors(self, max_depth=5):
        ancestors = []
        current = self.sponsor
        seen_ids = set()

        while current and len(ancestors) < max_depth:
            if current.pk in seen_ids:
                break
            ancestors.append(current)
            seen_ids.add(current.pk)
            current = current.sponsor

        return ancestors
