import logging
import traceback

from rest_framework import permissions, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsAdminUser as IsPortalAdmin, IsDistribuidoraOrAdmin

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
    permission_classes = [permissions.IsAuthenticated, IsPortalAdmin]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return Product.objects.filter(pk=pk).first()

    def get(self, request, pk):
        product = self.get_object(pk)
        if not product:
            return Response({"detail": "Produto não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        serializer = ProductAdminSerializer(product, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        product = self.get_object(pk)
        if not product:
            return Response({"detail": "Produto não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        payload = _normalize_payload(request)
        serializer = ProductAdminSerializer(product, data=payload, partial=True, context={"request": request})
        if not serializer.is_valid():
            logger.warning(
                "Product update validation failed",
                extra={"product_id": pk, "errors": serializer.errors},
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


class ProductDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsPortalAdmin]

    def delete(self, request, pk):
        logger.info("Delete attempt by user: %s, is_authenticated: %s", request.user.username, request.user.is_authenticated)
        try:
            logger.info("User role: %s", request.user.userprofile.role)
        except Exception as exc:
            logger.error("Could not get user role: %s", exc)

        logger.info("DELETE product %s by %s", pk, request.user.username)
        try:
            product = Product.objects.get(pk=pk)

            if product.image:
                try:
                    from django.core.files.storage import default_storage

                    default_storage.delete(str(product.image))
                except Exception as img_err:
                    logger.warning("Image delete failed: %s", img_err)

            product.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        except Product.DoesNotExist:
            return Response({"error": "Produto não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as exc:
            logger.error("Product delete error: %s\n%s", exc, traceback.format_exc())
            return Response({"error": str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ProductDebugView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            user = request.user
            data = {
                "username": user.username,
                "is_authenticated": user.is_authenticated,
                "is_superuser": user.is_superuser,
                "is_staff": user.is_staff,
            }
            try:
                data["role"] = user.userprofile.role
                data["has_userprofile"] = True
            except Exception as exc:
                data["has_userprofile"] = False
                data["userprofile_error"] = str(exc)
                try:
                    data["role"] = user.profile.role
                except Exception:
                    pass
            return Response(data)
        except Exception as exc:
            return Response({"error": str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


def product_detail_or_delete(request, pk, *args, **kwargs):
    if request.method.upper() == "DELETE":
        return ProductDeleteView.as_view()(request, pk=pk, *args, **kwargs)
    return ProductDetailView.as_view()(request, pk=pk, *args, **kwargs)
