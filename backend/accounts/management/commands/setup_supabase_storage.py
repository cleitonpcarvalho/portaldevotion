from django.core.management.base import BaseCommand, CommandError
from django.db import connection

from core.supabase_client import supabase_client


class Command(BaseCommand):
    help = "Cria/configura o bucket Supabase Storage 'products' como público."

    def _ensure_bucket_via_sql(self, bucket_name: str):
        # Fallback para ambientes sem service key disponível.
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO storage.buckets (id, name, public)
                VALUES (%s, %s, TRUE)
                ON CONFLICT (id)
                DO UPDATE SET name = EXCLUDED.name, public = TRUE, updated_at = NOW();
                """,
                [bucket_name, bucket_name],
            )

    def handle(self, *args, **options):
        bucket_name = "products"
        if supabase_client is None:
            self.stdout.write(
                self.style.WARNING(
                    "SUPABASE_SERVICE_KEY ausente/inválida; a configurar bucket via SQL (fallback)."
                )
            )
            self._ensure_bucket_via_sql(bucket_name)
            self.stdout.write(self.style.SUCCESS("Bucket 'products' configurado como público (fallback SQL)."))
            return

        try:
            buckets = supabase_client.storage.list_buckets() or []
            bucket_names = {
                item.get("name") if isinstance(item, dict) else getattr(item, "name", None)
                for item in buckets
            }

            if bucket_name not in bucket_names:
                supabase_client.storage.create_bucket(bucket_name, {"public": True})
                self.stdout.write(self.style.SUCCESS("Bucket 'products' criado."))
            else:
                self.stdout.write("Bucket 'products' já existe.")

            supabase_client.storage.update_bucket(bucket_name, {"public": True})
            self.stdout.write(self.style.SUCCESS("Bucket 'products' configurado como público."))
        except Exception as exc:  # pragma: no cover - depends on external API
            self.stdout.write(
                self.style.WARNING(
                    f"API Supabase indisponível ({exc}); a usar fallback SQL para garantir bucket público."
                )
            )
            try:
                self._ensure_bucket_via_sql(bucket_name)
            except Exception as sql_exc:
                raise CommandError(f"Falha ao configurar Supabase Storage: {sql_exc}") from sql_exc
            self.stdout.write(self.style.SUCCESS("Bucket 'products' configurado como público (fallback SQL)."))
