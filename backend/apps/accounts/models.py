from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel


class OrganisationType(models.TextChoices):
    PARTNERSHIP = "partnership", _("Partnership Firm")
    LLP = "llp", _("LLP")
    SME = "sme", _("SME / MSME")
    CORPORATE = "corporate", _("Corporate")
    ASSOCIATION = "association", _("Association / Trust / NGO")
    GOVERNMENT = "government", _("Government / Semi-Government")
    BANK = "bank", _("Cooperative / Private / Public-sector Bank")
    OTHER = "other", _("Other")


class Organisation(TimeStampedModel):
    """A client company. Every portal record is scoped to one of these."""

    name = models.CharField(max_length=255)
    legal_name = models.CharField(max_length=255, blank=True)
    organisation_type = models.CharField(
        max_length=32, choices=OrganisationType.choices, default=OrganisationType.OTHER
    )
    industry = models.CharField(max_length=120, blank=True)
    website = models.URLField(blank=True)
    city = models.CharField(max_length=120, blank=True)
    state = models.CharField(max_length=120, blank=True)
    country = models.CharField(max_length=120, default="India")
    gstin = models.CharField("GSTIN", max_length=15, blank=True)
    is_active = models.BooleanField(default=True)
    relationship_manager = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="managed_organisations",
        limit_choices_to={"role__in": ["consultant", "manager", "admin"]},
    )
    notes = models.TextField(blank=True)

    class Meta(TimeStampedModel.Meta):
        ordering = ("name",)

    def __str__(self):
        return self.name


class UserRole(models.TextChoices):
    CLIENT = "client", _("Client User")
    CONSULTANT = "consultant", _("ORA Consultant")
    MANAGER = "manager", _("ORA Manager")
    ADMIN = "admin", _("ORA Administrator")


ORA_ROLES = {UserRole.CONSULTANT, UserRole.MANAGER, UserRole.ADMIN}
ORA_MANAGER_ROLES = {UserRole.MANAGER, UserRole.ADMIN}


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, **extra):
        if not email:
            raise ValueError("An email address is required.")
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("role", UserRole.CLIENT)
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("role", UserRole.ADMIN)
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("is_email_verified", True)
        if extra.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")
        return self._create_user(email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin, TimeStampedModel):
    """Email-keyed user. Clients belong to an Organisation; ORA staff do not."""

    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=180)
    job_title = models.CharField(max_length=140, blank=True)
    phone = models.CharField(max_length=24, blank=True)
    role = models.CharField(max_length=20, choices=UserRole.choices, default=UserRole.CLIENT)
    organisation = models.ForeignKey(
        Organisation, null=True, blank=True, on_delete=models.PROTECT, related_name="members"
    )
    is_primary_contact = models.BooleanField(
        default=False, help_text="Primary portal contact for the organisation."
    )
    is_email_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False, help_text="Django admin access.")
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta(TimeStampedModel.Meta):
        ordering = ("full_name",)

    def __str__(self):
        return f"{self.full_name} <{self.email}>"

    def save(self, *args, **kwargs):
        self.email = self.email.lower().strip()
        super().save(*args, **kwargs)

    @property
    def is_ora_staff(self) -> bool:
        return self.role in ORA_ROLES

    @property
    def is_ora_manager(self) -> bool:
        return self.role in ORA_MANAGER_ROLES

    @property
    def is_client(self) -> bool:
        return self.role == UserRole.CLIENT

    def get_full_name(self):
        return self.full_name

    def get_short_name(self):
        return self.full_name.split(" ")[0] if self.full_name else self.email
