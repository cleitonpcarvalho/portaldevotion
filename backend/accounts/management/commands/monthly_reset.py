from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db.models import Sum
from django.utils import timezone

from accounts.models import UserProfile
from commissions.models import CommissionEntry, MonthlyStatement


class Command(BaseCommand):
    help = "Guarda extrato mensal e reinicia métricas mensais das distribuidoras."

    def handle(self, *args, **options):
        month_start = timezone.now().date().replace(day=1)
        distribuidoras = UserProfile.objects.filter(role=UserProfile.ROLE_DISTRIBUIDORA).select_related("rank")

        processed_count = 0
        for profile in distribuidoras:
            total_commissions = (
                CommissionEntry.objects.filter(beneficiary=profile, month=month_start)
                .aggregate(total=Sum("amount_earned"))
                .get("total")
                or Decimal("0.00")
            )

            MonthlyStatement.objects.update_or_create(
                distribuidora=profile,
                month=month_start,
                defaults={
                    "total_personal_volume": profile.personal_volume_this_month,
                    "total_group_volume": profile.group_volume_this_month,
                    "qualified_directs": profile.qualified_directs_this_month,
                    "rank_achieved": profile.rank,
                    "total_commissions_earned": total_commissions,
                    "is_active": profile.is_active_this_month,
                },
            )

            profile.personal_volume_this_month = Decimal("0.00")
            profile.group_volume_this_month = Decimal("0.00")
            profile.qualified_directs_this_month = 0
            profile.is_active_this_month = False
            profile.save(
                update_fields=[
                    "personal_volume_this_month",
                    "group_volume_this_month",
                    "qualified_directs_this_month",
                    "is_active_this_month",
                ]
            )
            processed_count += 1

        self.stdout.write(f"Reset mensal concluído para {processed_count} distribuidoras")
