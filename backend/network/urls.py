from django.urls import path

from .views import MyCommissionsView, MyTreeView, my_stats

urlpatterns = [
    path("my-tree/", MyTreeView.as_view(), name="network-my-tree"),
    path("my-stats/", my_stats, name="network-my-stats"),
    path("commissions/", MyCommissionsView.as_view(), name="network-my-commissions"),
]
