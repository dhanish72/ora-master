from django.db.models import Count, Q, Sum
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Organisation
from apps.common.permissions import IsORAStaff
from apps.crm.models import Lead, LeadStatus
from apps.reports.models import Report, ReportStatus

from .models import (
    Contract,
    Engagement,
    EngagementMilestone,
    EngagementStatus,
    Invoice,
    MilestoneStatus,
    PaymentStatus,
    Proposal,
    ProposalStatus,
)
from .serializers import (
    ClientContractSerializer,
    ContractSerializer,
    EngagementMilestoneSerializer,
    EngagementSerializer,
    InvoiceSerializer,
    ProposalSerializer,
)


class OrganisationScopedViewSet(viewsets.ModelViewSet):
    """ORA staff see every organisation; a client sees only their own records."""

    permission_classes = [IsAuthenticated]
    lookup_field = "uuid"
    base_queryset = None

    def get_base_queryset(self):
        raise NotImplementedError

    def get_queryset(self):
        user = self.request.user
        qs = self.get_base_queryset()
        if user.is_ora_staff:
            return qs
        return self.filter_for_client(qs.filter(organisation_id=user.organisation_id))

    def filter_for_client(self, qs):
        return qs

    def perform_create(self, serializer):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Only ORA staff can create this record.")
        serializer.save()

    def perform_destroy(self, instance):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Only ORA staff can delete this record.")
        instance.delete()


class ProposalViewSet(OrganisationScopedViewSet):
    queryset = Proposal.objects.none()  # schema only; see get_queryset
    serializer_class = ProposalSerializer
    filterset_fields = ("status", "organisation", "service")
    search_fields = ("title", "reference", "scope_summary")
    ordering_fields = ("created_at", "sent_at", "status")

    def get_base_queryset(self):
        return Proposal.objects.select_related("organisation", "service", "prepared_by")

    def filter_for_client(self, qs):
        # Drafts are internal working documents.
        return qs.exclude(status=ProposalStatus.DRAFT)

    def perform_create(self, serializer):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Only ORA staff can create proposals.")
        serializer.save(prepared_by=self.request.user)

    def perform_update(self, serializer):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Use the accept or decline action instead.")
        serializer.save()

    @action(detail=True, methods=["post"], permission_classes=[IsORAStaff])
    def send(self, request, uuid=None):
        proposal = self.get_object()
        if proposal.status != ProposalStatus.DRAFT:
            raise ValidationError("Only a draft proposal can be sent.")
        proposal.status = ProposalStatus.SENT
        proposal.sent_at = timezone.now()
        proposal.save(update_fields=["status", "sent_at", "updated_at"])
        Lead.objects.filter(
            organisation_id=proposal.organisation_id, status__in=[LeadStatus.QUALIFIED, LeadStatus.CONSULTATION]
        ).update(status=LeadStatus.PROPOSAL)
        return Response(self.get_serializer(proposal).data)

    @action(detail=True, methods=["post"])
    def accept(self, request, uuid=None):
        return self._respond(request, ProposalStatus.ACCEPTED)

    @action(detail=True, methods=["post"])
    def decline(self, request, uuid=None):
        return self._respond(request, ProposalStatus.DECLINED)

    def _respond(self, request, new_status):
        proposal = self.get_object()
        if proposal.status != ProposalStatus.SENT:
            raise ValidationError("Only a proposal that has been sent can be answered.")
        proposal.status = new_status
        proposal.responded_at = timezone.now()
        proposal.client_response_note = request.data.get("note", "")
        proposal.save(
            update_fields=["status", "responded_at", "client_response_note", "updated_at"]
        )
        if new_status == ProposalStatus.ACCEPTED:
            Lead.objects.filter(
                organisation_id=proposal.organisation_id, status=LeadStatus.PROPOSAL
            ).update(status=LeadStatus.WON)
        return Response(self.get_serializer(proposal).data)


class ContractViewSet(OrganisationScopedViewSet):
    queryset = Contract.objects.none()  # schema only; see get_queryset
    filterset_fields = ("status", "organisation")
    search_fields = ("title", "reference")
    ordering_fields = ("created_at", "start_date", "status")

    def get_serializer_class(self):
        if self.request.user.is_authenticated and self.request.user.is_ora_staff:
            return ContractSerializer
        return ClientContractSerializer

    def get_base_queryset(self):
        return Contract.objects.select_related("organisation", "proposal")

    def filter_for_client(self, qs):
        return qs.exclude(status="draft")

    def perform_update(self, serializer):
        user = self.request.user
        if user.is_ora_staff:
            serializer.save()
            return
        # A client may only attach their signed copy.
        contract = self.get_object()
        if contract.status != "awaiting_signature":
            raise PermissionDenied("This contract is not awaiting your signature.")
        serializer.save(signed_at=timezone.now())


class EngagementViewSet(OrganisationScopedViewSet):
    queryset = Engagement.objects.none()  # schema only; see get_queryset
    serializer_class = EngagementSerializer
    filterset_fields = ("status", "organisation", "lead_consultant")
    search_fields = ("title", "reference", "summary")
    ordering_fields = ("created_at", "start_date", "status")

    def get_base_queryset(self):
        return (
            Engagement.objects.select_related("organisation", "contract", "service", "lead_consultant")
            .prefetch_related("milestones", "team")
        )

    def perform_update(self, serializer):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Engagement details are maintained by ORA.")
        serializer.save()

    @action(detail=True, methods=["post"], permission_classes=[IsORAStaff])
    def seed_milestones(self, request, uuid=None):
        """Copy the service's template milestones onto this engagement."""
        engagement = self.get_object()
        if engagement.milestones.exists():
            raise ValidationError("This engagement already has milestones.")
        if not engagement.service_id:
            raise ValidationError("This engagement is not linked to a service.")
        EngagementMilestone.objects.bulk_create(
            EngagementMilestone(
                engagement=engagement,
                name=template.name,
                description=template.description,
                display_order=template.display_order,
            )
            for template in engagement.service.milestones.all()
        )
        engagement.refresh_from_db()
        return Response(self.get_serializer(engagement).data, status=status.HTTP_201_CREATED)


class EngagementMilestoneViewSet(viewsets.ModelViewSet):
    queryset = EngagementMilestone.objects.none()  # schema only; see get_queryset
    serializer_class = EngagementMilestoneSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "uuid"
    filterset_fields = ("status", "engagement")
    ordering_fields = ("display_order", "due_date")

    def get_queryset(self):
        user = self.request.user
        qs = EngagementMilestone.objects.select_related("engagement__organisation")
        if user.is_ora_staff:
            return qs
        return qs.filter(engagement__organisation_id=user.organisation_id)

    def _require_staff(self):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Milestones are updated by ORA.")

    def perform_create(self, serializer):
        self._require_staff()
        serializer.save()

    def perform_update(self, serializer):
        self._require_staff()
        completed = serializer.validated_data.get("status") == MilestoneStatus.COMPLETED
        serializer.save(completed_at=timezone.now() if completed else None)

    def perform_destroy(self, instance):
        self._require_staff()
        instance.delete()


class InvoiceViewSet(OrganisationScopedViewSet):
    queryset = Invoice.objects.none()  # schema only; see get_queryset
    serializer_class = InvoiceSerializer
    filterset_fields = ("status", "organisation", "engagement")
    search_fields = ("reference", "description")
    ordering_fields = ("issue_date", "due_date", "status")

    def get_base_queryset(self):
        return Invoice.objects.select_related("organisation", "engagement", "contract")

    def perform_update(self, serializer):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Invoices are maintained by ORA.")
        serializer.save()


class OperationsOverviewView(APIView):
    """Powers the live tiles on the internal operations console."""

    permission_classes = [IsORAStaff]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        revenue = Invoice.objects.filter(status=PaymentStatus.PAID).aggregate(
            total=Sum("amount_paid")
        )["total"] or 0
        outstanding = Invoice.objects.exclude(
            status__in=[PaymentStatus.PAID, PaymentStatus.CANCELLED]
        ).aggregate(total=Sum("amount"))["total"] or 0

        return Response(
            {
                "total_leads": Lead.objects.count(),
                "open_leads": Lead.objects.exclude(
                    status__in=[LeadStatus.WON, LeadStatus.LOST]
                ).count(),
                "client_organisations": Organisation.objects.filter(is_active=True).count(),
                "proposals_awaiting_response": Proposal.objects.filter(
                    status=ProposalStatus.SENT
                ).count(),
                "active_engagements": Engagement.objects.filter(
                    status=EngagementStatus.IN_PROGRESS
                ).count(),
                "published_reports": Report.objects.filter(
                    status=ReportStatus.PUBLISHED
                ).count(),
                "revenue_collected": revenue,
                "revenue_outstanding": outstanding,
                "leads_by_status": list(
                    Lead.objects.values("status").annotate(count=Count("id")).order_by("status")
                ),
                "engagements_by_status": list(
                    Engagement.objects.values("status")
                    .annotate(count=Count("id"))
                    .order_by("status")
                ),
            }
        )


class ClientDashboardView(APIView):
    """Powers the summary strip at the top of the client portal."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        user = request.user
        if user.is_ora_staff:
            raise PermissionDenied("Use the operations overview endpoint.")
        org_id = user.organisation_id
        engagements = Engagement.objects.filter(organisation_id=org_id).prefetch_related(
            "milestones"
        )
        return Response(
            {
                "organisation": user.organisation.name if user.organisation_id else None,
                "open_proposals": Proposal.objects.filter(
                    organisation_id=org_id, status=ProposalStatus.SENT
                ).count(),
                "active_contracts": Contract.objects.filter(
                    organisation_id=org_id, status="active"
                ).count(),
                "active_engagements": engagements.filter(
                    status=EngagementStatus.IN_PROGRESS
                ).count(),
                "available_reports": Report.objects.filter(
                    organisation_id=org_id, status=ReportStatus.PUBLISHED
                ).count(),
                "invoices_due": Invoice.objects.filter(
                    organisation_id=org_id,
                    status__in=[PaymentStatus.DUE, PaymentStatus.OVERDUE, PaymentStatus.PARTIALLY_PAID],
                ).count(),
                "engagement_progress": [
                    {
                        "uuid": str(e.uuid),
                        "reference": e.reference,
                        "title": e.title,
                        "status": e.status,
                        "progress_percent": e.progress_percent,
                    }
                    for e in engagements.filter(
                        status__in=[EngagementStatus.IN_PROGRESS, EngagementStatus.NOT_STARTED]
                    )
                ],
            }
        )
