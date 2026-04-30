from decimal import Decimal

from django.db import models


class CommissionEntry(models.Model):
    beneficiary = models.ForeignKey(
        "accounts.UserProfile",
        on_delete=models.CASCADE,
        related_name="commissions_earned",
    )
    origin_distribuidora = models.ForeignKey(
        "accounts.UserProfile",
        on_delete=models.CASCADE,
        related_name="commissions_generated",
    )
    order = models.ForeignKey("orders.Order", on_delete=models.CASCADE, related_name="commission_entries")
    network_level = models.IntegerField()
    commission_type = models.CharField(max_length=20)
    commission_value = models.DecimalField(max_digits=12, decimal_places=2)
    amount_earned = models.DecimalField(max_digits=12, decimal_places=2)
    month = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.beneficiary} - {self.amount_earned} ({self.month})"


class MonthlyStatement(models.Model):
    distribuidora = models.ForeignKey("accounts.UserProfile", on_delete=models.CASCADE, related_name="monthly_statements")
    month = models.DateField()
    total_personal_volume = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    total_group_volume = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    qualified_directs = models.IntegerField(default=0)
    rank_achieved = models.ForeignKey("network.Rank", null=True, on_delete=models.SET_NULL, related_name="monthly_statements")
    total_commissions_earned = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    is_active = models.BooleanField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-month", "-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["distribuidora", "month"], name="unique_monthly_statement_per_distribuidora")
        ]

    def __str__(self):
        return f"{self.distribuidora} - {self.month}"
