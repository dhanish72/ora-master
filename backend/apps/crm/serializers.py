from rest_framework import serializers

from apps.accounts.models import ORA_ROLES, Organisation, User
from apps.catalog.models import PracticeArea, Service
from apps.common.serializers import UUIDRelatedField

from .models import Consultation, Lead, LeadSource


class PublicEnquirySerializer(serializers.ModelSerializer):
    """Unauthenticated website contact form. Deliberately narrow."""

    practice_area_slug = serializers.SlugRelatedField(
        slug_field="slug",
        queryset=PracticeArea.objects.filter(is_published=True),
        source="practice_area",
        required=False,
        allow_null=True,
    )
    service_slug = serializers.SlugRelatedField(
        slug_field="slug",
        queryset=Service.objects.filter(is_published=True),
        source="service",
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Lead
        fields = (
            "contact_name", "contact_email", "contact_phone", "company_name",
            "message", "practice_area_slug", "service_slug",
        )

    def create(self, validated_data):
        validated_data["source"] = LeadSource.WEBSITE
        return super().create(validated_data)


ORA_STAFF = User.objects.filter(role__in=ORA_ROLES, is_active=True)


class LeadSerializer(serializers.ModelSerializer):
    """Internal view — includes owner and private notes."""

    organisation = UUIDRelatedField(
        queryset=Organisation.objects.all(), required=False, allow_null=True
    )
    practice_area = UUIDRelatedField(
        queryset=PracticeArea.objects.all(), required=False, allow_null=True
    )
    service = UUIDRelatedField(
        queryset=Service.objects.all(), required=False, allow_null=True
    )
    owner = UUIDRelatedField(queryset=ORA_STAFF, required=False, allow_null=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    source_display = serializers.CharField(source="get_source_display", read_only=True)
    practice_area_name = serializers.CharField(
        source="practice_area.name", read_only=True, default=None
    )
    service_title = serializers.CharField(source="service.title", read_only=True, default=None)
    owner_name = serializers.CharField(source="owner.full_name", read_only=True, default=None)
    organisation_name = serializers.CharField(
        source="organisation.name", read_only=True, default=None
    )

    class Meta:
        model = Lead
        fields = (
            "uuid", "contact_name", "contact_email", "contact_phone", "company_name",
            "organisation", "organisation_name", "practice_area", "practice_area_name",
            "service", "service_title", "message", "status", "status_display", "source",
            "source_display", "owner", "owner_name", "internal_notes",
            "created_at", "updated_at",
        )
        read_only_fields = ("uuid", "created_at", "updated_at")


class ConsultationSerializer(serializers.ModelSerializer):
    organisation = UUIDRelatedField(queryset=Organisation.objects.all())
    lead = UUIDRelatedField(queryset=Lead.objects.all(), required=False, allow_null=True)
    consultant = UUIDRelatedField(queryset=ORA_STAFF, required=False, allow_null=True)
    requested_by = UUIDRelatedField(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    consultant_name = serializers.CharField(
        source="consultant.full_name", read_only=True, default=None
    )
    organisation_name = serializers.CharField(source="organisation.name", read_only=True)

    class Meta:
        model = Consultation
        fields = (
            "uuid", "organisation", "organisation_name", "lead", "requested_by",
            "consultant", "consultant_name", "subject", "agenda", "scheduled_for",
            "duration_minutes", "meeting_link", "status", "status_display",
            "client_summary", "internal_notes", "created_at", "updated_at",
        )
        read_only_fields = ("uuid", "requested_by", "created_at", "updated_at")


class ClientConsultationSerializer(ConsultationSerializer):
    """Same record with the internal notes stripped out.

    The relations are re-declared read_only because Meta.read_only_fields is
    ignored for a field the serializer declares explicitly: without these a
    client could point their own consultation at another organisation's lead
    or assign themselves a consultant.
    """

    organisation = UUIDRelatedField(read_only=True)
    lead = UUIDRelatedField(read_only=True)
    consultant = UUIDRelatedField(read_only=True)

    class Meta(ConsultationSerializer.Meta):
        fields = tuple(f for f in ConsultationSerializer.Meta.fields if f != "internal_notes")
        read_only_fields = (
            "uuid", "organisation", "organisation_name", "lead", "requested_by",
            "consultant", "consultant_name", "scheduled_for", "meeting_link", "status",
            "status_display", "client_summary", "created_at", "updated_at",
        )
