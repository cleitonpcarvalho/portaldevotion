from django.urls import path

from .views import OrderCancelView, OrderConfirmView, OrderDetailView, OrderListCreateView

urlpatterns = [
    path("", OrderListCreateView.as_view(), name="orders-list-create"),
    path("<str:order_code>/", OrderDetailView.as_view(), name="orders-detail"),
    path("<str:order_code>/confirm/", OrderConfirmView.as_view(), name="orders-confirm"),
    path("<str:order_code>/cancel/", OrderCancelView.as_view(), name="orders-cancel"),
]
