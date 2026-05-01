from django.urls import path

from .views import ProductDetailView, ProductDistribuidoraListView, ProductListCreateView

urlpatterns = [
    path("", ProductListCreateView.as_view(), name="products-list-create"),
    path("distribuidora/", ProductDistribuidoraListView.as_view(), name="products-distribuidora"),
    path("<int:pk>/", ProductDetailView.as_view(), name="products-detail"),
]
