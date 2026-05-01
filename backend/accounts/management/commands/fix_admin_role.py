from django.contrib.auth.models import User
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    def handle(self, *args, **options):
        try:
            user = User.objects.get(username="admin")
            try:
                profile = user.userprofile
            except Exception:
                profile = getattr(user, "profile", None)
                if profile is None:
                    raise Exception("UserProfile não encontrado para o utilizador admin")

            self.stdout.write(f"Admin user found: {user.username}")
            self.stdout.write(f"Current role: {profile.role}")
            self.stdout.write(f"is_superuser: {user.is_superuser}")
            self.stdout.write(f"is_staff: {user.is_staff}")

            if profile.role != "admin":
                profile.role = "admin"
                profile.save()
                self.stdout.write("Fixed: role set to admin")

            if not user.is_superuser:
                user.is_superuser = True
                user.is_staff = True
                user.save()
                self.stdout.write("Fixed: is_superuser and is_staff set to True")

            self.stdout.write("Admin user is correctly configured")
        except User.DoesNotExist:
            self.stdout.write("ERROR: admin user not found")
        except Exception as exc:
            self.stdout.write(f"ERROR: {exc}")
