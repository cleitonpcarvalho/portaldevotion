from decimal import Decimal

from django.utils import timezone

from orders.models import Order

from .models import CommissionEntry


def calculate_commissions(order: Order) -> list[CommissionEntry]:
    distribuidora = order.distribuidora
    ancestors = distribuidora.get_ancestors(max_depth=5)
    created_entries = []

    month_reference = order.confirmed_at.date() if order.confirmed_at else timezone.now().date()
    month_start = month_reference.replace(day=1)

    for depth, ancestor in enumerate(ancestors, start=1):
        if not ancestor.is_active_this_month:
            continue
        if not ancestor.rank:
            continue
        if ancestor.rank.commission_levels_unlocked < depth:
            continue

        rule = ancestor.rank.commission_rules.filter(network_level=depth, is_active=True).first()
        if not rule:
            continue

        if rule.commission_type == "percent":
            amount = (order.total_amount * rule.value) / Decimal("100")
        else:
            amount = rule.value

        amount = amount.quantize(Decimal("0.01"))

        entry = CommissionEntry.objects.create(
            beneficiary=ancestor,
            origin_distribuidora=distribuidora,
            order=order,
            network_level=depth,
            commission_type=rule.commission_type,
            commission_value=rule.value,
            amount_earned=amount,
            month=month_start,
        )
        created_entries.append(entry)

    return created_entries
