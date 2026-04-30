from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from accounts.models import UserProfile


class Command(BaseCommand):
    help = "Cria utilizador admin padrão e respetivo perfil."

    def handle(self, *args, **options):
        User = get_user_model()

        user, _ = User.objects.get_or_create(
            username="admin",
            defaults={
                "email": "admin@portaldevotion.local",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        user.is_staff = True
        user.is_superuser = True
        user.set_password("devotion2024")
        user.save(update_fields=["email", "is_staff", "is_superuser", "password"])

        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.role = UserProfile.ROLE_ADMIN
        profile.sponsor = None
        profile.save(update_fields=["role", "sponsor"])

        self.stdout.write("Admin criado com sucesso")
