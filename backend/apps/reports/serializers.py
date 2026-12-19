from rest_framework import serializers

from apps.accounts.models import Organisation
from apps.common.serializers import UUIDRelatedField
from apps.delivery.models import Engagement

from .models import Report, ReportShareLink


class ReportSerializer(serializers.ModelSerializer):
    organisation = UUIDRelatedField(queryset=Organisation.objects.all())
    engagement = UUIDRelatedField(
        queryset=Engagement.objects.all(), required=False, allow_null=True
    )
    authored_by = UUIDRelatedField(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    report_type_display = serializers.CharField(source="get_report_type_display", read_only=True)
    organisation_name = serializers.CharField(source="organisation.name", read_only=True)
    engagement_reference = serializers.CharField(
        source="engagement.reference", read_only=True, default=None
    )
    authored_by_name = serializers.CharField(
        source="authored_by.full_name", read_only=True, default=None
    )

    class Meta:
        model = Report
        fields = (
            "uuid", "reference", "organisation", "organisation_name", "engagement",
            "engagement_reference", "title", "report_type", "report_type_display",
            "summary", "document", "version", "status", "status_display",
            "published_at", "authored_by", "authored_by_name", "download_count",
            "created_at", "updated_at",
        )
        read_only_fields = (
            "uuid", "reference", "published_at", "download_count", "created_at", "updated_at",
        )


class ReportShareLinkSerializer(serializers.ModelSerializer):
    report = UUIDRelatedField(queryset=Report.objects.all())
    share_url = serializers.SerializerMethodField()
    is_valid = serializers.BooleanField(read_only=True)
    report_title = serializers.CharField(source="report.title", read_only=True)

    class Meta:
        model = ReportShareLink
        fields = (
            "uuid", "report", "report_title", "label", "token", "share_url", "expires_at",
            "max_views", "view_count", "is_revoked", "is_valid", "last_viewed_at",
            "created_at",
        )
        read_only_fields = (
            "uuid", "token", "share_url", "view_count", "is_valid", "last_viewed_at",
            "created_at",
        )

    def get_share_url(self, obj) -> str:
        request = self.context.get("request")
        path = f"/shared-report/{obj.token}"
        return request.build_absolute_uri(path) if request else path


class SharedReportSerializer(serializers.ModelSerializer):
    """What an outside recipient of a share link is allowed to see."""

    organisation_name = serializers.CharField(source="organisation.name", read_only=True)
    report_type_display = serializers.CharField(source="get_report_type_display", read_only=True)

    class Meta:
        model = Report
        fields = (
            "reference", "title", "report_type_display", "summary", "version",
            "published_at", "organisation_name", "document",
        )
        read_only_fields = fields
