from django.urls import path

from .views import MyCommissionsView, MyStatsView, MyTreeView

urlpatterns = [
    path("my-tree/", MyTreeView.as_view(), name="network-my-tree"),
    path("my-stats/", MyStatsView.as_view(), name="network-my-stats"),
    path("commissions/", MyCommissionsView.as_view(), name="network-my-commissions"),
]
