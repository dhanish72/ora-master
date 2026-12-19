"""Create an ORA staff account (consultant, manager or administrator)."""
import getpass

from django.core.management.base import BaseCommand, CommandError

from apps.accounts.models import User, UserRole


class Command(BaseCommand):
    help = "Create an ORA staff user with a consultant, manager or admin role."

    def add_arguments(self, parser):
        parser.add_argument("email")
        parser.add_argument("--name", required=True, help="Full name.")
        parser.add_argument(
            "--role",
            default=UserRole.CONSULTANT,
            choices=[UserRole.CONSULTANT, UserRole.MANAGER, UserRole.ADMIN],
        )
        parser.add_argument("--password", help="Omit to be prompted.")
        parser.add_argument(
            "--admin-access",
            action="store_true",
            help="Also grant Django admin access (is_staff).",
        )

    def handle(self, *args, **options):
        email = options["email"].lower().strip()
        if User.objects.filter(email=email).exists():
            raise CommandError(f"A user with {email} already exists.")

        password = options["password"] or getpass.getpass("Password: ")
        if not password:
            raise CommandError("A password is required.")

        user = User.objects.create_user(
            email=email,
            password=password,
            full_name=options["name"],
            role=options["role"],
            is_email_verified=True,
            is_staff=options["admin_access"] or options["role"] == UserRole.ADMIN,
        )
        self.stdout.write(
            self.style.SUCCESS(f"Created {user.full_name} <{user.email}> as {user.get_role_display()}.")
        )
