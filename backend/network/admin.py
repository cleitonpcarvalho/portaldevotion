from django.contrib import admin

from .models import CommissionRule, Rank, SystemConfig


@admin.register(Rank)
class RankAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "level",
        "min_personal_volume",
        "min_qualified_directs",
        "min_group_volume",
        "commission_levels_unlocked",
        "created_at",
    )
    ordering = ("level",)
    search_fields = ("name",)


@admin.register(CommissionRule)
class CommissionRuleAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "rank",
        "network_level",
        "commission_type",
        "value",
        "is_active",
    )
    list_filter = ("commission_type", "is_active", "network_level", "rank")
    search_fields = ("rank__name",)


@admin.register(SystemConfig)
class SystemConfigAdmin(admin.ModelAdmin):
    list_display = ("id", "key", "value", "description", "updated_at")
    search_fields = ("key", "description")
