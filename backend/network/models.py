from django.db import models


class Rank(models.Model):
    name = models.CharField(max_length=100, unique=True)
    level = models.IntegerField(unique=True)
    min_personal_volume = models.DecimalField(max_digits=12, decimal_places=2)
    min_qualified_directs = models.IntegerField(default=0)
    min_group_volume = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    commission_levels_unlocked = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["level"]

    def __str__(self):
        return f"{self.name} (Nível {self.level})"


class CommissionRule(models.Model):
    COMMISSION_TYPE_PERCENT = "percent"
    COMMISSION_TYPE_FIXED = "fixed"
    COMMISSION_TYPE_CHOICES = (
        (COMMISSION_TYPE_PERCENT, "Percentagem"),
        (COMMISSION_TYPE_FIXED, "Valor Fixo"),
    )

    rank = models.ForeignKey(Rank, on_delete=models.CASCADE, related_name="commission_rules")
    network_level = models.IntegerField()
    commission_type = models.CharField(max_length=20, choices=COMMISSION_TYPE_CHOICES)
    value = models.DecimalField(max_digits=12, decimal_places=2)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["rank__level", "network_level"]
        constraints = [
            models.UniqueConstraint(
                fields=["rank", "network_level", "commission_type"],
                name="unique_commission_rule_per_rank_level_type",
            )
        ]

    def __str__(self):
        return f"{self.rank.name} - Nível {self.network_level} ({self.commission_type})"


class SystemConfig(models.Model):
    key = models.CharField(max_length=100, unique=True)
    value = models.TextField()
    description = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return self.key
