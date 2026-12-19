from rest_framework import serializers

from apps.accounts.models import ORA_ROLES, Organisation, User
from apps.catalog.models import Service
from apps.common.serializers import UUIDRelatedField
from apps.crm.models import Consultation

from .models import (
    Contract,
    Engagement,
    EngagementMilestone,
    Invoice,
    Proposal,
)


ORA_STAFF = User.objects.filter(role__in=ORA_ROLES, is_active=True)


class ProposalSerializer(serializers.ModelSerializer):
    organisation = UUIDRelatedField(queryset=Organisation.objects.all())
    consultation = UUIDRelatedField(
        queryset=Consultation.objects.all(), required=False, allow_null=True
    )
    service = UUIDRelatedField(
        queryset=Service.objects.all(), required=False, allow_null=True
    )
    prepared_by = UUIDRelatedField(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    organisation_name = serializers.CharField(source="organisation.name", read_only=True)
    service_title = serializers.CharField(source="service.title", read_only=True, default=None)
    prepared_by_name = serializers.CharField(
        source="prepared_by.full_name", read_only=True, default=None
    )

    class Meta:
        model = Proposal
        fields = (
            "uuid", "reference", "organisation", "organisation_name", "consultation",
            "service", "service_title", "title", "scope_summary", "deliverables",
            "engagement_model", "estimated_duration", "fee_amount", "currency",
            "fee_notes", "document", "status", "status_display", "valid_until",
            "sent_at", "responded_at", "client_response_note", "prepared_by",
            "prepared_by_name", "created_at", "updated_at",
        )
        read_only_fields = (
            "uuid", "reference", "sent_at", "responded_at", "created_at", "updated_at",
        )


class EngagementMilestoneSerializer(serializers.ModelSerializer):
    engagement = UUIDRelatedField(queryset=Engagement.objects.all())
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = EngagementMilestone
        fields = (
            "uuid", "engagement", "name", "description", "status", "status_display",
            "display_order", "due_date", "completed_at", "client_visible_note",
        )
        read_only_fields = ("uuid", "completed_at")


class ContractSerializer(serializers.ModelSerializer):
    organisation = UUIDRelatedField(queryset=Organisation.objects.all())
    proposal = UUIDRelatedField(
        queryset=Proposal.objects.all(), required=False, allow_null=True
    )
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    organisation_name = serializers.CharField(source="organisation.name", read_only=True)

    class Meta:
        model = Contract
        fields = (
            "uuid", "reference", "organisation", "organisation_name", "proposal", "title",
            "status", "status_display", "start_date", "end_date", "contract_value",
            "currency", "unsigned_document", "signed_document", "signed_at",
            "signed_by_name", "notes", "created_at", "updated_at",
        )
        read_only_fields = ("uuid", "reference", "created_at", "updated_at")


class ClientContractSerializer(ContractSerializer):
    """A client may attach their signed copy and nothing else.

    organisation and proposal are re-declared read_only because
    Meta.read_only_fields does not apply to explicitly declared fields —
    leaving them writable would let a client move a contract between
    organisations.
    """

    organisation = UUIDRelatedField(read_only=True)
    proposal = UUIDRelatedField(read_only=True)

    class Meta(ContractSerializer.Meta):
        fields = tuple(f for f in ContractSerializer.Meta.fields if f != "notes")
        read_only_fields = tuple(
            f for f in ContractSerializer.Meta.fields
            if f not in ("signed_document", "signed_by_name")
        )


class EngagementSerializer(serializers.ModelSerializer):
    organisation = UUIDRelatedField(queryset=Organisation.objects.all())
    contract = UUIDRelatedField(
        queryset=Contract.objects.all(), required=False, allow_null=True
    )
    service = UUIDRelatedField(
        queryset=Service.objects.all(), required=False, allow_null=True
    )
    lead_consultant = UUIDRelatedField(
        queryset=ORA_STAFF, required=False, allow_null=True
    )
    team = UUIDRelatedField(queryset=ORA_STAFF, many=True, required=False)
    milestones = EngagementMilestoneSerializer(many=True, read_only=True)
    progress_percent = serializers.IntegerField(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    organisation_name = serializers.CharField(source="organisation.name", read_only=True)
    lead_consultant_name = serializers.CharField(
        source="lead_consultant.full_name", read_only=True, default=None
    )

    class Meta:
        model = Engagement
        fields = (
            "uuid", "reference", "organisation", "organisation_name", "contract", "service",
            "title", "summary", "status", "status_display", "lead_consultant",
            "lead_consultant_name", "team", "start_date", "target_end_date",
            "actual_end_date", "progress_percent", "milestones", "created_at", "updated_at",
        )
        read_only_fields = ("uuid", "reference", "created_at", "updated_at")


class InvoiceSerializer(serializers.ModelSerializer):
    organisation = UUIDRelatedField(queryset=Organisation.objects.all())
    engagement = UUIDRelatedField(
        queryset=Engagement.objects.all(), required=False, allow_null=True
    )
    contract = UUIDRelatedField(
        queryset=Contract.objects.all(), required=False, allow_null=True
    )
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    organisation_name = serializers.CharField(source="organisation.name", read_only=True)
    total_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    balance_due = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Invoice
        fields = (
            "uuid", "reference", "organisation", "organisation_name", "engagement",
            "contract", "description", "amount", "tax_amount", "total_amount",
            "currency", "issue_date", "due_date", "status", "status_display",
            "amount_paid", "balance_due", "paid_at", "payment_reference", "notes",
            "created_at", "updated_at",
        )
        read_only_fields = ("uuid", "reference", "created_at", "updated_at")
