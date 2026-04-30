from pathlib import Path

import psycopg2
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Apply Supabase Row Level Security statements from supabase_rls_setup.sql."

    def handle(self, *args, **options):
        sql_path = Path(settings.BASE_DIR) / "supabase_rls_setup.sql"
        if not sql_path.exists():
            raise CommandError(f"SQL file not found: {sql_path}")

        db_config = settings.DATABASES.get("default", {})
        if db_config.get("ENGINE") != "django.db.backends.postgresql":
            raise CommandError("apply_rls requires a PostgreSQL database backend.")

        connect_kwargs = {
            "dbname": db_config.get("NAME"),
            "user": db_config.get("USER"),
            "password": db_config.get("PASSWORD"),
            "host": db_config.get("HOST"),
            "port": db_config.get("PORT"),
        }
        connect_kwargs.update(db_config.get("OPTIONS", {}))

        sql_script = sql_path.read_text(encoding="utf-8")

        try:
            with psycopg2.connect(**connect_kwargs) as connection:
                with connection.cursor() as cursor:
                    cursor.execute(sql_script)
        except psycopg2.Error as exc:
            raise CommandError(f"Failed to apply RLS SQL: {exc}") from exc

        self.stdout.write("RLS enabled and policies applied for all tables")
