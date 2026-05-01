from django.urls import path

from .views import ProductDistribuidoraListView, ProductListCreateView, product_detail_or_delete

urlpatterns = [
    path("", ProductListCreateView.as_view(), name="products-list-create"),
    path("distribuidora/", ProductDistribuidoraListView.as_view(), name="products-distribuidora"),
    path("<int:pk>/", product_detail_or_delete, name="products-detail"),
]
