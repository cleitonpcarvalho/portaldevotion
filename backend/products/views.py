import logging
import traceback

from rest_framework import permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsDistribuidoraOrAdmin

from .models import Product
from .serializers import ProductAdminSerializer, ProductCatalogSerializer, ProductDistribuidoraSerializer

logger = logging.getLogger(__name__)


def _first_serializer_error(errors):
    for field, field_errors in errors.items():
        if isinstance(field_errors, (list, tuple)) and field_errors:
            return f"{field}: {field_errors[0]}"
        if isinstance(field_errors, dict):
            nested = _first_serializer_error(field_errors)
            if nested:
                return f"{field}: {nested}"
        if field_errors:
            return f"{field}: {field_errors}"
    return "Dados inválidos."


def _normalize_payload(request):
    payload = request.data.copy()

    points = payload.get("points")
    if points in (None, "", "null"):
        payload["points"] = payload.get("price_admin")

    if "image" in payload and not request.FILES.get("image"):
        payload.pop("image")

    return payload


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
        try:
            payload = _normalize_payload(request)

            if not request.FILES.get("image"):
                payload.pop("image", None)

            serializer = ProductAdminSerializer(data=payload, context={"request": request})
            if not serializer.is_valid():
                logger.warning("Product create validation failed", extra={"errors": serializer.errors})
                return Response(
                    {
                        "detail": _first_serializer_error(serializer.errors),
                        "errors": serializer.errors,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as exc:
            logger.error("Product creation error: %s", str(exc))
            logger.error(traceback.format_exc())
            return Response(
                {
                    "error": str(exc),
                    "detail": traceback.format_exc(),
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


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

        payload = _normalize_payload(request)
        serializer = ProductAdminSerializer(product, data=payload, partial=True, context={"request": request})
        if not serializer.is_valid():
            logger.warning(
                "Product update validation failed",
                extra={"product_id": product_id, "errors": serializer.errors},
            )
            return Response(
                {
                    "detail": _first_serializer_error(serializer.errors),
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, product_id):
        product = self.get_object(product_id)
        if not product:
            return Response({"detail": "Produto não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
