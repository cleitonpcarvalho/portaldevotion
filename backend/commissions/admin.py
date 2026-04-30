from django.contrib import admin

from .models import CommissionEntry, MonthlyStatement


@admin.register(CommissionEntry)
class CommissionEntryAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "beneficiary",
        "origin_distribuidora",
        "order",
        "network_level",
        "commission_type",
        "commission_value",
        "amount_earned",
        "month",
        "created_at",
    )
    list_filter = ("network_level", "commission_type", "month")
    search_fields = (
        "beneficiary__user__username",
        "origin_distribuidora__user__username",
        "order__order_code",
    )


@admin.register(MonthlyStatement)
class MonthlyStatementAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "distribuidora",
        "month",
        "total_personal_volume",
        "total_group_volume",
        "qualified_directs",
        "rank_achieved",
        "total_commissions_earned",
        "is_active",
        "created_at",
    )
    list_filter = ("month", "is_active", "rank_achieved")
    search_fields = ("distribuidora__user__username",)
