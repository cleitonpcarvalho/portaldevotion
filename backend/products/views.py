from rest_framework import permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsDistribuidoraOrAdmin

from .models import Product
from .serializers import ProductAdminSerializer, ProductCatalogSerializer, ProductDistribuidoraSerializer


class ProductListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminRole()]

    def get(self, request):
        products = Product.objects.filter(is_active=True).order_by("name")
        serializer = ProductCatalogSerializer(products, many=True, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ProductAdminSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ProductDistribuidoraListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsDistribuidoraOrAdmin]

    def get(self, request):
        if request.user.profile.role == "admin":
            products = Product.objects.all().order_by("name")
            serializer = ProductAdminSerializer(products, many=True, context={"request": request})
            return Response(serializer.data, status=status.HTTP_200_OK)

        products = Product.objects.filter(is_active=True).order_by("name")
        serializer = ProductDistribuidoraSerializer(products, many=True, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class ProductDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, product_id):
        return Product.objects.filter(pk=product_id).first()

    def put(self, request, product_id):
        product = self.get_object(product_id)
        if not product:
            return Response({"detail": "Produto não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        serializer = ProductAdminSerializer(product, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, product_id):
        product = self.get_object(product_id)
        if not product:
            return Response({"detail": "Produto não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        product.is_active = False
        product.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)
