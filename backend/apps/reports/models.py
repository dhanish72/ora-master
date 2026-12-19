import secrets

from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel


def report_upload_path(instance, filename):
    return f"organisations/{instance.organisation.uuid}/reports/{filename}"


class ReportStatus(models.TextChoices):
    DRAFT = "draft", _("Draft")
    IN_REVIEW = "in_review", _("In Review")
    PUBLISHED = "published", _("Published to Client")
    ARCHIVED = "archived", _("Archived")


class ReportType(models.TextChoices):
    RISK_ASSESSMENT = "risk_assessment", _("Risk Assessment Report")
    RISK_REGISTER = "risk_register", _("Risk Register")
    MITIGATION_PLAN = "mitigation_plan", _("Mitigation Plan")
    SOP = "sop", _("SOP / Framework Document")
    EXECUTIVE_SUMMARY = "executive_summary", _("Executive Summary")
    BOARD_SUMMARY = "board_summary", _("Board Risk Summary")
    OTHER = "other", _("Other")


class Report(TimeStampedModel):
    """A deliverable document — step 05. Clients only ever see published ones."""

    reference = models.CharField(max_length=32, unique=True, blank=True)
    organisation = models.ForeignKey(
        "accounts.Organisation", on_delete=models.CASCADE, related_name="reports"
    )
    engagement = models.ForeignKey(
        "delivery.Engagement",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reports",
    )
    title = models.CharField(max_length=255)
    report_type = models.CharField(
        max_length=32, choices=ReportType.choices, default=ReportType.OTHER
    )
    summary = models.TextField(blank=True)
    document = models.FileField(upload_to=report_upload_path, blank=True)
    version = models.PositiveSmallIntegerField(default=1)
    status = models.CharField(
        max_length=20, choices=ReportStatus.choices, default=ReportStatus.DRAFT
    )
    published_at = models.DateTimeField(null=True, blank=True)
    authored_by = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="authored_reports",
    )
    download_count = models.PositiveIntegerField(default=0)

    class Meta(TimeStampedModel.Meta):
        indexes = [models.Index(fields=["status", "-created_at"])]

    def __str__(self):
        return f"{self.title} v{self.version}"

    @property
    def is_visible_to_client(self) -> bool:
        return self.status == ReportStatus.PUBLISHED

    def publish(self, *, user=None):
        self.status = ReportStatus.PUBLISHED
        self.published_at = timezone.now()
        if user is not None and self.authored_by_id is None:
            self.authored_by = user
        self.save(update_fields=["status", "published_at", "authored_by", "updated_at"])

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.reference:
            Report.objects.filter(pk=self.pk).update(
                reference=f"ORA-R-{timezone.now():%Y}-{self.pk:04d}"
            )
            self.refresh_from_db(fields=["reference"])


class ReportShareLink(TimeStampedModel):
    """Expiring, revocable link so a client can share a report outside the portal."""

    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="share_links")
    token = models.CharField(max_length=64, unique=True, db_index=True, blank=True)
    label = models.CharField(max_length=180, blank=True, help_text="Who this link is for.")
    created_by = models.ForeignKey(
        "accounts.User", null=True, blank=True, on_delete=models.SET_NULL,
        related_name="created_share_links",
    )
    expires_at = models.DateTimeField(null=True, blank=True)
    max_views = models.PositiveSmallIntegerField(null=True, blank=True)
    view_count = models.PositiveIntegerField(default=0)
    is_revoked = models.BooleanField(default=False)
    last_viewed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Share link for {self.report.title}"

    @property
    def is_valid(self) -> bool:
        if self.is_revoked:
            return False
        if self.expires_at and self.expires_at <= timezone.now():
            return False
        if self.max_views is not None and self.view_count >= self.max_views:
            return False
        return True

    def register_view(self):
        self.view_count += 1
        self.last_viewed_at = timezone.now()
        self.save(update_fields=["view_count", "last_viewed_at", "updated_at"])

    def save(self, *args, **kwargs):
        if not self.token:
            self.token = secrets.token_urlsafe(32)
        super().save(*args, **kwargs)
