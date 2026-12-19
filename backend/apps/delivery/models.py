from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel


def proposal_upload_path(instance, filename):
    return f"organisations/{instance.organisation.uuid}/proposals/{filename}"


def contract_upload_path(instance, filename):
    return f"organisations/{instance.organisation.uuid}/contracts/{filename}"


class ProposalStatus(models.TextChoices):
    DRAFT = "draft", _("Draft")
    SENT = "sent", _("Sent to Client")
    ACCEPTED = "accepted", _("Accepted")
    DECLINED = "declined", _("Declined")
    WITHDRAWN = "withdrawn", _("Withdrawn")
    EXPIRED = "expired", _("Expired")


class Proposal(TimeStampedModel):
    """Scoped deliverables and commercials — step 03. Drafts stay internal."""

    reference = models.CharField(max_length=32, unique=True, blank=True)
    organisation = models.ForeignKey(
        "accounts.Organisation", on_delete=models.CASCADE, related_name="proposals"
    )
    consultation = models.ForeignKey(
        "crm.Consultation",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="proposals",
    )
    service = models.ForeignKey(
        "catalog.Service", null=True, blank=True, on_delete=models.SET_NULL, related_name="proposals"
    )
    title = models.CharField(max_length=255)
    scope_summary = models.TextField()
    deliverables = models.JSONField(default=list, blank=True)
    engagement_model = models.CharField(max_length=20, blank=True)
    estimated_duration = models.CharField(max_length=120, blank=True)
    fee_amount = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(Decimal("0"))],
    )
    currency = models.CharField(max_length=3, default="INR")
    fee_notes = models.CharField(max_length=255, blank=True)
    document = models.FileField(upload_to=proposal_upload_path, blank=True)
    status = models.CharField(
        max_length=20, choices=ProposalStatus.choices, default=ProposalStatus.DRAFT
    )
    valid_until = models.DateField(null=True, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    client_response_note = models.TextField(blank=True)
    prepared_by = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="prepared_proposals",
    )

    class Meta(TimeStampedModel.Meta):
        indexes = [models.Index(fields=["status", "-created_at"])]

    def __str__(self):
        return f"{self.reference or 'PROP'} — {self.title}"

    @property
    def is_visible_to_client(self) -> bool:
        return self.status != ProposalStatus.DRAFT

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.reference:
            Proposal.objects.filter(pk=self.pk).update(
                reference=f"ORA-P-{timezone.now():%Y}-{self.pk:04d}"
            )
            self.refresh_from_db(fields=["reference"])


class ContractStatus(models.TextChoices):
    DRAFT = "draft", _("Draft")
    AWAITING_SIGNATURE = "awaiting_signature", _("Awaiting Signature")
    ACTIVE = "active", _("Active")
    COMPLETED = "completed", _("Completed")
    TERMINATED = "terminated", _("Terminated")


class Contract(TimeStampedModel):
    """Signed agreement. Clients upload and download countersigned copies here."""

    reference = models.CharField(max_length=32, unique=True, blank=True)
    organisation = models.ForeignKey(
        "accounts.Organisation", on_delete=models.CASCADE, related_name="contracts"
    )
    proposal = models.OneToOneField(
        Proposal, null=True, blank=True, on_delete=models.SET_NULL, related_name="contract"
    )
    title = models.CharField(max_length=255)
    status = models.CharField(
        max_length=24, choices=ContractStatus.choices, default=ContractStatus.DRAFT
    )
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    contract_value = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(Decimal("0"))],
    )
    currency = models.CharField(max_length=3, default="INR")
    unsigned_document = models.FileField(upload_to=contract_upload_path, blank=True)
    signed_document = models.FileField(upload_to=contract_upload_path, blank=True)
    signed_at = models.DateTimeField(null=True, blank=True)
    signed_by_name = models.CharField(max_length=180, blank=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.reference or 'CON'} — {self.title}"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.reference:
            Contract.objects.filter(pk=self.pk).update(
                reference=f"ORA-C-{timezone.now():%Y}-{self.pk:04d}"
            )
            self.refresh_from_db(fields=["reference"])


class EngagementStatus(models.TextChoices):
    NOT_STARTED = "not_started", _("Not Started")
    IN_PROGRESS = "in_progress", _("In Progress")
    ON_HOLD = "on_hold", _("On Hold")
    COMPLETED = "completed", _("Completed")
    CANCELLED = "cancelled", _("Cancelled")


class Engagement(TimeStampedModel):
    """Live project — step 04. Progress is derived from its milestones."""

    reference = models.CharField(max_length=32, unique=True, blank=True)
    organisation = models.ForeignKey(
        "accounts.Organisation", on_delete=models.CASCADE, related_name="engagements"
    )
    contract = models.ForeignKey(
        Contract, null=True, blank=True, on_delete=models.SET_NULL, related_name="engagements"
    )
    service = models.ForeignKey(
        "catalog.Service", null=True, blank=True, on_delete=models.SET_NULL,
        related_name="engagements",
    )
    title = models.CharField(max_length=255)
    summary = models.TextField(blank=True)
    status = models.CharField(
        max_length=20, choices=EngagementStatus.choices, default=EngagementStatus.NOT_STARTED
    )
    lead_consultant = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="led_engagements",
    )
    team = models.ManyToManyField(
        "accounts.User", blank=True, related_name="engagements"
    )
    start_date = models.DateField(null=True, blank=True)
    target_end_date = models.DateField(null=True, blank=True)
    actual_end_date = models.DateField(null=True, blank=True)

    class Meta(TimeStampedModel.Meta):
        indexes = [models.Index(fields=["status", "-created_at"])]

    def __str__(self):
        return f"{self.reference or 'ENG'} — {self.title}"

    @property
    def progress_percent(self) -> int:
        milestones = list(self.milestones.all())
        if not milestones:
            return 0
        done = sum(1 for m in milestones if m.status == MilestoneStatus.COMPLETED)
        return round(done * 100 / len(milestones))

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.reference:
            Engagement.objects.filter(pk=self.pk).update(
                reference=f"ORA-E-{timezone.now():%Y}-{self.pk:04d}"
            )
            self.refresh_from_db(fields=["reference"])


class MilestoneStatus(models.TextChoices):
    PENDING = "pending", _("Pending")
    IN_PROGRESS = "in_progress", _("In Progress")
    COMPLETED = "completed", _("Completed")
    BLOCKED = "blocked", _("Blocked")


class EngagementMilestone(TimeStampedModel):
    """A tracked step the client watches in real time on the portal."""

    engagement = models.ForeignKey(
        Engagement, on_delete=models.CASCADE, related_name="milestones"
    )
    name = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    status = models.CharField(
        max_length=20, choices=MilestoneStatus.choices, default=MilestoneStatus.PENDING
    )
    display_order = models.PositiveSmallIntegerField(default=0)
    due_date = models.DateField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    client_visible_note = models.TextField(blank=True)

    class Meta(TimeStampedModel.Meta):
        ordering = ("display_order", "id")

    def __str__(self):
        return f"{self.engagement.title} — {self.name}"


class PaymentStatus(models.TextChoices):
    DUE = "due", _("Due")
    PARTIALLY_PAID = "partially_paid", _("Partially Paid")
    PAID = "paid", _("Paid")
    OVERDUE = "overdue", _("Overdue")
    CANCELLED = "cancelled", _("Cancelled")


class Invoice(TimeStampedModel):
    """Fee milestone raised against a contract or engagement."""

    reference = models.CharField(max_length=32, unique=True, blank=True)
    organisation = models.ForeignKey(
        "accounts.Organisation", on_delete=models.CASCADE, related_name="invoices"
    )
    engagement = models.ForeignKey(
        Engagement, null=True, blank=True, on_delete=models.SET_NULL, related_name="invoices"
    )
    contract = models.ForeignKey(
        Contract, null=True, blank=True, on_delete=models.SET_NULL, related_name="invoices"
    )
    description = models.CharField(max_length=255)
    amount = models.DecimalField(
        max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal("0"))]
    )
    tax_amount = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0"),
        validators=[MinValueValidator(Decimal("0"))],
    )
    currency = models.CharField(max_length=3, default="INR")
    issue_date = models.DateField(default=timezone.localdate)
    due_date = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.DUE
    )
    amount_paid = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0"),
        validators=[MinValueValidator(Decimal("0"))],
    )
    paid_at = models.DateTimeField(null=True, blank=True)
    payment_reference = models.CharField(max_length=120, blank=True)
    notes = models.TextField(blank=True)

    class Meta(TimeStampedModel.Meta):
        indexes = [models.Index(fields=["status", "-issue_date"])]

    def __str__(self):
        return f"{self.reference or 'INV'} — {self.organisation.name}"

    @property
    def total_amount(self) -> Decimal:
        return self.amount + self.tax_amount

    @property
    def balance_due(self) -> Decimal:
        return self.total_amount - self.amount_paid

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.reference:
            Invoice.objects.filter(pk=self.pk).update(
                reference=f"ORA-I-{timezone.now():%Y}-{self.pk:04d}"
            )
            self.refresh_from_db(fields=["reference"])
