from django.urls import path

from .views import (
    AdminCommissionRuleDetailView,
    AdminCommissionRulesView,
    AdminConfigDetailView,
    AdminConfigListView,
    AdminDashboardView,
    AdminRankDetailView,
    AdminRanksView,
    AdminUserDetailView,
    AdminUsersListView,
)

urlpatterns = [
    path("users/", AdminUsersListView.as_view(), name="admin-users-list"),
    path("users/<int:user_profile_id>/", AdminUserDetailView.as_view(), name="admin-users-detail"),
    path("dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("config/", AdminConfigListView.as_view(), name="admin-config-list"),
    path("config/<str:key>/", AdminConfigDetailView.as_view(), name="admin-config-detail"),
    path("ranks/", AdminRanksView.as_view(), name="admin-ranks-list"),
    path("ranks/<int:rank_id>/", AdminRankDetailView.as_view(), name="admin-ranks-detail"),
    path("commission-rules/", AdminCommissionRulesView.as_view(), name="admin-commission-rules-list"),
    path("commission-rules/<int:rule_id>/", AdminCommissionRuleDetailView.as_view(), name="admin-commission-rules-detail"),
]
