from datetime import date
from decimal import Decimal

from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole
from orders.models import Order

from .models import CommissionEntry


def _first_day_of_month(reference_date: date) -> date:
    return reference_date.replace(day=1)


def _next_month_first_day(month_start: date) -> date:
    if month_start.month == 12:
        return date(month_start.year + 1, 1, 1)
    return date(month_start.year, month_start.month + 1, 1)


def _parse_month_query(value: str | None) -> date:
    if not value:
        return _first_day_of_month(timezone.now().date())

    try:
        year_str, month_str = value.split("-", 1)
        year = int(year_str)
        month = int(month_str)
        if month < 1 or month > 12:
            raise ValueError
        return date(year, month, 1)
    except Exception as exc:
        raise ValueError("Parâmetro month inválido. Use formato YYYY-MM.") from exc


def _money(value: Decimal | None) -> Decimal:
    return Decimal(value or 0).quantize(Decimal("0.01"))


class AdminCommissionsReportView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        try:
            month_start = _parse_month_query(request.query_params.get("month"))
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        month_end = _next_month_first_day(month_start)

        entries_qs = (
            CommissionEntry.objects.filter(month=month_start)
            .select_related("beneficiary__user", "beneficiary__rank")
            .values(
                "beneficiary_id",
                "beneficiary__user__username",
                "beneficiary__rank__name",
                "network_level",
            )
            .annotate(
                total_earned=Sum("amount_earned"),
                order_count=Count("order_id", distinct=True),
            )
            .order_by("-total_earned", "beneficiary__user__username", "network_level")
        )

        total_distributed = _money(
            CommissionEntry.objects.filter(month=month_start).aggregate(total=Sum("amount_earned")).get("total")
        )
        total_billed = _money(
            Order.objects.filter(
                status=Order.STATUS_CONFIRMED,
                confirmed_at__date__gte=month_start,
                confirmed_at__date__lt=month_end,
            ).aggregate(total=Sum("total_amount")).get("total")
        )
        company_revenue = _money(total_billed - total_distributed)

        entries = [
            {
                "distribuidora": item["beneficiary__user__username"],
                "rank": item["beneficiary__rank__name"],
                "network_level": item["network_level"],
                "total_earned": _money(item["total_earned"]),
                "order_count": item["order_count"],
            }
            for item in entries_qs
        ]

        return Response(
            {
                "month": month_start.isoformat(),
                "total_distributed": total_distributed,
                "company_revenue": company_revenue,
                "entries": entries,
            },
            status=status.HTTP_200_OK,
        )
