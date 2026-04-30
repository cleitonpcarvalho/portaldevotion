from django.core.management.commands.runserver import Command as RunserverCommand


class Command(RunserverCommand):
    help = "Run development server without migration connectivity checks."

    def check_migrations(self):
        return
