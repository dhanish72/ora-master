from django.db import models
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel


class LeadStatus(models.TextChoices):
    NEW = "new", _("New")
    CONTACTED = "contacted", _("Contacted")
    QUALIFIED = "qualified", _("Qualified")
    CONSULTATION = "consultation", _("Consultation Scheduled")
    PROPOSAL = "proposal", _("Proposal Sent")
    WON = "won", _("Won")
    LOST = "lost", _("Lost")


class LeadSource(models.TextChoices):
    WEBSITE = "website", _("Website Enquiry")
    PORTAL = "portal", _("Client Portal Request")
    REFERRAL = "referral", _("Referral")
    OUTREACH = "outreach", _("Direct Outreach")
    OTHER = "other", _("Other")


class Lead(TimeStampedModel):
    """A website enquiry or portal request, before it becomes an engagement."""

    organisation = models.ForeignKey(
        "accounts.Organisation",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="leads",
        help_text="Set once the enquiry is matched to a registered client.",
    )
    contact_name = models.CharField(max_length=180)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=24, blank=True)
    company_name = models.CharField(max_length=255, blank=True)
    practice_area = models.ForeignKey(
        "catalog.PracticeArea",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="leads",
    )
    service = models.ForeignKey(
        "catalog.Service", null=True, blank=True, on_delete=models.SET_NULL, related_name="leads"
    )
    message = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=LeadStatus.choices, default=LeadStatus.NEW)
    source = models.CharField(max_length=20, choices=LeadSource.choices, default=LeadSource.WEBSITE)
    owner = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="owned_leads",
    )
    internal_notes = models.TextField(blank=True, help_text="Never exposed to clients.")

    class Meta(TimeStampedModel.Meta):
        indexes = [models.Index(fields=["status", "-created_at"])]

    def __str__(self):
        return f"{self.contact_name} — {self.company_name or 'Individual'}"


class ConsultationStatus(models.TextChoices):
    REQUESTED = "requested", _("Requested")
    SCHEDULED = "scheduled", _("Scheduled")
    COMPLETED = "completed", _("Completed")
    CANCELLED = "cancelled", _("Cancelled")


class Consultation(TimeStampedModel):
    """Executive consultation — step 02 of the engagement approach."""

    organisation = models.ForeignKey(
        "accounts.Organisation", on_delete=models.CASCADE, related_name="consultations"
    )
    lead = models.ForeignKey(
        Lead, null=True, blank=True, on_delete=models.SET_NULL, related_name="consultations"
    )
    requested_by = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="requested_consultations",
    )
    consultant = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="assigned_consultations",
    )
    subject = models.CharField(max_length=255)
    agenda = models.TextField(blank=True)
    scheduled_for = models.DateTimeField(null=True, blank=True)
    duration_minutes = models.PositiveSmallIntegerField(default=45)
    meeting_link = models.URLField(blank=True)
    status = models.CharField(
        max_length=20, choices=ConsultationStatus.choices, default=ConsultationStatus.REQUESTED
    )
    client_summary = models.TextField(
        blank=True, help_text="Outcome summary visible to the client."
    )
    internal_notes = models.TextField(blank=True, help_text="Never exposed to clients.")

    class Meta(TimeStampedModel.Meta):
        ordering = ("-scheduled_for", "-created_at")

    def __str__(self):
        return f"{self.subject} — {self.organisation.name}"
