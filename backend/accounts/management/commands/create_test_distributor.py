from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from accounts.models import UserProfile
from network.models import Rank


class Command(BaseCommand):
    help = "Cria utilizadora distribuidora de teste."

    def handle(self, *args, **options):
        user_model = get_user_model()

        rank, _ = Rank.objects.get_or_create(
            level=1,
            defaults={
                "name": "Embaixadora",
                "min_personal_volume": "80.00",
                "min_qualified_directs": 0,
                "min_group_volume": "0.00",
                "commission_levels_unlocked": 1,
            },
        )

        user, _ = user_model.objects.get_or_create(
            username="distribuidora_teste",
            defaults={
                "email": "distribuidorteste@devotion.com",
            },
        )
        user.email = "distribuidorteste@devotion.com"
        user.set_password("12345678")
        user.save(update_fields=["email", "password"])

        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.role = UserProfile.ROLE_DISTRIBUIDORA
        profile.rank = rank
        profile.sponsor = None
        profile.save(update_fields=["role", "rank", "sponsor"])

        self.stdout.write(self.style.SUCCESS("Distribuidora de teste criada com sucesso"))
