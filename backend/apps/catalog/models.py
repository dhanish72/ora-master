from django.db import models
from django.utils.text import slugify
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel


class PracticeArea(TimeStampedModel):
    """One of the six capabilities from the ORA scope of work."""

    code = models.CharField(max_length=8, unique=True, help_text="Display number, e.g. 01")
    name = models.CharField(max_length=140, unique=True)
    slug = models.SlugField(max_length=160, unique=True, blank=True)
    summary = models.CharField(max_length=255, help_text="One line shown on the capability card.")
    description = models.TextField(blank=True)
    display_order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta(TimeStampedModel.Meta):
        ordering = ("display_order", "code")

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:160]
        super().save(*args, **kwargs)


class EngagementModel(models.TextChoices):
    RETAINERSHIP = "retainership", _("Retainership")
    ONE_TIME = "one_time", _("One-Time Assignment")
    CUSTOM = "custom", _("Custom Engagement")


class Service(TimeStampedModel):
    """A published advisory offering. Commercial terms stay off the public site."""

    practice_area = models.ForeignKey(
        PracticeArea, on_delete=models.PROTECT, related_name="services"
    )
    title = models.CharField(max_length=180)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    summary = models.TextField(help_text="Shown on the public services card.")
    description = models.TextField(blank=True)
    engagement_model = models.CharField(
        max_length=20, choices=EngagementModel.choices, default=EngagementModel.CUSTOM
    )
    typical_timeline = models.CharField(
        max_length=120, blank=True, help_text="e.g. 4-6 weeks, 12 months (quarterly cycles)"
    )
    deliverables = models.JSONField(default=list, blank=True)
    is_published = models.BooleanField(default=False)
    display_order = models.PositiveSmallIntegerField(default=0)

    class Meta(TimeStampedModel.Meta):
        ordering = ("display_order", "title")

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)[:200]
        super().save(*args, **kwargs)


class ServiceMilestone(TimeStampedModel):
    """Template milestone — copied onto an Engagement when work is won."""

    service = models.ForeignKey(Service, on_delete=models.CASCADE, related_name="milestones")
    name = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    display_order = models.PositiveSmallIntegerField(default=0)
    typical_duration_days = models.PositiveSmallIntegerField(null=True, blank=True)

    class Meta(TimeStampedModel.Meta):
        ordering = ("display_order", "id")

    def __str__(self):
        return f"{self.service.title} — {self.name}"
