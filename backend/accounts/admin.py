from django.contrib import admin

from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "role",
        "sponsor",
        "rank",
        "referral_code",
        "is_active_this_month",
        "personal_volume_this_month",
        "group_volume_this_month",
        "total_points",
        "qualified_directs_this_month",
        "created_at",
    )
    list_filter = ("role", "is_active_this_month", "rank", "country")
    search_fields = ("user__username", "user__email", "referral_code", "phone", "country")
