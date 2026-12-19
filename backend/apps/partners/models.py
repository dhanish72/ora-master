from django.db import models
from django.utils.text import slugify
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel


def partner_logo_path(instance, filename):
    """Keyed by uuid, so renaming a partner never orphans its logo."""
    return f"partners/{instance.uuid}/{filename}"


class PartnerType(models.TextChoices):
    COMMUNITY = "community", _("Community Partner")
    KNOWLEDGE = "knowledge", _("Knowledge Partner")
    OUTREACH = "outreach", _("Outreach Partner")
    SUPPORTING = "supporting", _("Supporting Partner")
    OTHER = "other", _("Other")


class Partner(TimeStampedModel):
    """An outside body ORA credits on flyers and event material.

    Deliberately separate from accounts.Organisation: a partner is a logo and
    a line of credit, not a client. It has no engagements, invoices or users,
    and nothing in the CRM should start pointing at one.
    """

    name = models.CharField(max_length=180, unique=True)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    partner_type = models.CharField(
        max_length=20, choices=PartnerType.choices, default=PartnerType.COMMUNITY
    )
    logo = models.ImageField(upload_to=partner_logo_path, blank=True)
    website = models.URLField(blank=True)
    blurb = models.CharField(
        max_length=255,
        blank=True,
        help_text="One line of credit, e.g. how the partnership is described on a flyer.",
    )
    display_order = models.PositiveSmallIntegerField(
        default=0, help_text="Lower numbers come first."
    )
    is_active = models.BooleanField(default=True)

    class Meta(TimeStampedModel.Meta):
        ordering = ("display_order", "name")

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:200]
        super().save(*args, **kwargs)
