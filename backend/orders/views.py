from decimal import Decimal, InvalidOperation
import logging
import traceback

from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsDistribuidoraOrAdmin
from commissions.calculator import calculate_commissions
from commissions.models import CommissionEntry
from network.models import SystemConfig
from products.models import Product

from .models import Order, OrderItem
from .serializers import OrderCreateSerializer, OrderDetailSerializer, OrderSummarySerializer

logger = logging.getLogger(__name__)


def _get_payment_iban():
    config, _ = SystemConfig.objects.get_or_create(
        key="payment_iban",
        defaults={
            "value": "ES00 0000 0000 0000 0000 0000",
            "description": "IBAN para pagamento de encomendas por transferência bancária.",
        },
    )
    return config.value


def _to_money_decimal(value) -> Decimal:
    return Decimal(value or 0).quantize(Decimal("0.01"))


def _get_decimal_system_config(key: str, default: str) -> Decimal:
    config = SystemConfig.objects.filter(key=key).first()
    if not config:
        return Decimal(default)

    try:
        return Decimal(str(config.value))
    except (InvalidOperation, TypeError):
        return Decimal(default)


def _get_int_system_config(key: str, default: int) -> int:
    config = SystemConfig.objects.filter(key=key).first()
    if not config:
        return default

    try:
        return int(config.value)
    except (TypeError, ValueError):
        return default


class OrderListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsDistribuidoraOrAdmin]

    def get(self, request):
        try:
            queryset = (
                Order.objects.select_related("distribuidora", "distribuidora__user", "distribuidora__rank")
                .prefetch_related("items", "items__product")
                .order_by("-created_at")
            )
            if request.user.profile.role != "admin":
                queryset = queryset.filter(distribuidora=request.user.profile)

            serializer = OrderSummarySerializer(queryset, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as exc:
            logger.error("Order list error: %s", str(exc))
            logger.error(traceback.format_exc())
            return Response(
                {
                    "detail": "Não foi possível carregar encomendas.",
                    "error": str(exc),
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    @transaction.atomic
    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        items_data = serializer.validated_data["items"]
        product_ids = [item["product_id"] for item in items_data]
        products_map = {
            product.id: product
            for product in Product.objects.filter(id__in=product_ids, is_active=True)
        }

        missing_products = [pid for pid in product_ids if pid not in products_map]
        if missing_products:
            return Response(
                {"detail": f"Produtos inválidos ou inativos: {missing_products}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = Order.objects.create(
            distribuidora=request.user.profile,
            status=Order.STATUS_PENDING,
            total_amount=Decimal("0.00"),
            total_points=Decimal("0.00"),
        )

        total_amount = Decimal("0.00")
        total_points = Decimal("0.00")
        created_items = []

        for item in items_data:
            product = products_map[item["product_id"]]
            quantity = item["quantity"]
            unit_price = product.price_admin
            unit_points = product.points
            subtotal = (unit_price * quantity).quantize(Decimal("0.01"))

            order_item = OrderItem.objects.create(
                order=order,
                product=product,
                quantity=quantity,
                unit_price=unit_price,
                unit_points=unit_points,
                subtotal=subtotal,
            )
            created_items.append(order_item)

            total_amount += subtotal
            total_points += (unit_points * quantity)

        order.total_amount = total_amount.quantize(Decimal("0.01"))
        order.total_points = total_points.quantize(Decimal("0.01"))
        order.payment_reference = order.order_code
        order.save(update_fields=["total_amount", "total_points", "payment_reference"])

        payment_iban = _get_payment_iban()

        response_payload = {
            "order_code": order.order_code,
            "total_amount": order.total_amount,
            "items": [
                {
                    "product_id": item.product_id,
                    "product_name": item.product.name,
                    "quantity": item.quantity,
                    "unit_price": item.unit_price,
                    "unit_points": item.unit_points,
                    "subtotal": item.subtotal,
                }
                for item in created_items
            ],
            "payment_instructions": {
                "iban": payment_iban,
                "reference": order.order_code,
                "message": "Efectue a transferência bancária para o IBAN indicado e use o código como referência de pagamento.",
            },
        }
        return Response(response_payload, status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsDistribuidoraOrAdmin]

    def get(self, request, order_code):
        order = (
            Order.objects.select_related("distribuidora__user")
            .prefetch_related("items__product")
            .filter(order_code=order_code)
            .first()
        )
        if not order:
            return Response({"detail": "Encomenda não encontrada."}, status=status.HTTP_404_NOT_FOUND)

        if request.user.profile.role != "admin" and order.distribuidora_id != request.user.profile.id:
            return Response({"detail": "Sem permissão para aceder a esta encomenda."}, status=status.HTTP_403_FORBIDDEN)

        serializer = OrderDetailSerializer(order)
        return Response(serializer.data, status=status.HTTP_200_OK)


class OrderConfirmView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    @transaction.atomic
    def post(self, request, order_code):
        order = (
            Order.objects.select_related("distribuidora", "distribuidora__rank", "distribuidora__sponsor")
            .filter(order_code=order_code)
            .first()
        )
        if not order:
            return Response({"detail": "Encomenda não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        if order.status == Order.STATUS_CANCELLED:
            return Response({"detail": "Não é possível confirmar uma encomenda cancelada."}, status=status.HTTP_400_BAD_REQUEST)
        if order.status == Order.STATUS_CONFIRMED:
            return Response({"detail": "Encomenda já confirmada."}, status=status.HTTP_400_BAD_REQUEST)

        order.status = Order.STATUS_CONFIRMED
        order.confirmed_at = timezone.now()
        order.save(update_fields=["status", "confirmed_at"])

        distribuidora = order.distribuidora
        min_activation_value = _get_decimal_system_config("min_personal_volume_activation", "80")
        max_network_depth = _get_int_system_config("max_network_depth", 5)

        distribuidora.personal_volume_this_month = (
            distribuidora.personal_volume_this_month + order.total_points
        ).quantize(Decimal("0.01"))
        distribuidora.total_points = (distribuidora.total_points + order.total_points).quantize(Decimal("0.01"))
        if distribuidora.personal_volume_this_month >= min_activation_value:
            distribuidora.is_active_this_month = True

        distribuidora.save(update_fields=["personal_volume_this_month", "total_points", "is_active_this_month"])

        sponsor = distribuidora.sponsor
        if sponsor:
            active_directs_count = sponsor.directs.filter(is_active_this_month=True).count()
            sponsor_update_fields = []

            if sponsor.qualified_directs_this_month != active_directs_count:
                sponsor.qualified_directs_this_month = active_directs_count
                sponsor_update_fields.append("qualified_directs_this_month")

            if sponsor.personal_volume_this_month >= min_activation_value and not sponsor.is_active_this_month:
                sponsor.is_active_this_month = True
                sponsor_update_fields.append("is_active_this_month")

            if sponsor_update_fields:
                sponsor.save(update_fields=sponsor_update_fields)

        ancestors = distribuidora.get_ancestors(max_depth=max_network_depth)
        for ancestor in ancestors:
            ancestor.group_volume_this_month = (
                ancestor.group_volume_this_month + order.total_points
            ).quantize(Decimal("0.01"))
            ancestor_update_fields = ["group_volume_this_month"]

            if ancestor.personal_volume_this_month >= min_activation_value and not ancestor.is_active_this_month:
                ancestor.is_active_this_month = True
                ancestor_update_fields.append("is_active_this_month")

            ancestor.save(update_fields=ancestor_update_fields)

        calculate_commissions(order)
        commission_entries = list(
            CommissionEntry.objects.filter(order=order)
            .select_related("beneficiary__user")
            .order_by("network_level", "created_at")
        )

        total_commissions_distributed = _to_money_decimal(
            sum((entry.amount_earned for entry in commission_entries), start=Decimal("0.00"))
        )
        total_order_value = _to_money_decimal(order.total_amount)
        company_revenue = _to_money_decimal(total_order_value - total_commissions_distributed)

        return Response(
            {
                "message": "Encomenda confirmada",
                "order_code": order.order_code,
                "financial_summary": {
                    "total_order_value": total_order_value,
                    "total_commissions_distributed": total_commissions_distributed,
                    "company_revenue": company_revenue,
                    "commissions_breakdown": [
                        {
                            "distribuidora": entry.beneficiary.user.username,
                            "network_level": entry.network_level,
                            "amount": _to_money_decimal(entry.amount_earned),
                        }
                        for entry in commission_entries
                    ],
                },
            },
            status=status.HTTP_200_OK,
        )


class OrderCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def post(self, request, order_code):
        order = Order.objects.filter(order_code=order_code).first()
        if not order:
            return Response({"detail": "Encomenda não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        if order.status == Order.STATUS_CONFIRMED:
            return Response({"detail": "Não é possível cancelar uma encomenda já confirmada."}, status=status.HTTP_400_BAD_REQUEST)

        order.status = Order.STATUS_CANCELLED
        order.save(update_fields=["status"])
        return Response({"message": "Encomenda cancelada com sucesso"}, status=status.HTTP_200_OK)
