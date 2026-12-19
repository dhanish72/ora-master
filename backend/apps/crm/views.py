from django.conf import settings
from django.core.mail import send_mail
from rest_framework import generics, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from apps.common.permissions import IsORAStaff

from .models import Consultation, ConsultationStatus, Lead, LeadSource
from .serializers import (
    ClientConsultationSerializer,
    ConsultationSerializer,
    LeadSerializer,
    PublicEnquirySerializer,
)


class EnquiryThrottle(AnonRateThrottle):
    rate = "10/hour"


class PublicEnquiryView(generics.CreateAPIView):
    """POST target for the website contact form. Write-only by design."""

    serializer_class = PublicEnquirySerializer
    permission_classes = [AllowAny]
    throttle_classes = [EnquiryThrottle]
    queryset = Lead.objects.none()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lead = serializer.save()
        self._notify(lead)
        return Response(
            {"detail": "Thank you. An ORA advisor will be in touch shortly."},
            status=status.HTTP_201_CREATED,
        )

    def _notify(self, lead):
        send_mail(
            subject=f"New website enquiry — {lead.company_name or lead.contact_name}",
            message=(
                f"Name: {lead.contact_name}\n"
                f"Email: {lead.contact_email}\n"
                f"Phone: {lead.contact_phone or '-'}\n"
                f"Company: {lead.company_name or '-'}\n"
                f"Practice area: {lead.practice_area or '-'}\n"
                f"Service: {lead.service or '-'}\n\n"
                f"{lead.message}"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[settings.ORA_NOTIFY_EMAIL],
            fail_silently=True,
        )


class LeadViewSet(viewsets.ModelViewSet):
    """Internal pipeline. Clients never reach this."""

    queryset = Lead.objects.none()  # schema only; see get_queryset
    serializer_class = LeadSerializer
    permission_classes = [IsORAStaff]
    lookup_field = "uuid"
    filterset_fields = ("status", "source", "owner", "practice_area")
    search_fields = ("contact_name", "contact_email", "company_name", "message")
    ordering_fields = ("created_at", "status")

    def get_queryset(self):
        return Lead.objects.select_related(
            "organisation", "practice_area", "service", "owner"
        )


class ConsultationViewSet(viewsets.ModelViewSet):
    """ORA staff schedule and annotate; clients request and read back."""

    queryset = Consultation.objects.none()  # schema only; see get_queryset
    permission_classes = [IsAuthenticated]
    lookup_field = "uuid"
    filterset_fields = ("status", "organisation", "consultant")
    search_fields = ("subject", "agenda")
    ordering_fields = ("scheduled_for", "created_at")

    def get_serializer_class(self):
        if self.request.user.is_authenticated and self.request.user.is_ora_staff:
            return ConsultationSerializer
        return ClientConsultationSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Consultation.objects.select_related("organisation", "consultant", "requested_by")
        if user.is_ora_staff:
            return qs
        return qs.filter(organisation_id=user.organisation_id)

    def perform_create(self, serializer):
        user = self.request.user
        if user.is_ora_staff:
            serializer.save(requested_by=user)
            return
        # A client may only request a consultation for their own organisation.
        serializer.save(
            requested_by=user,
            organisation_id=user.organisation_id,
            status=ConsultationStatus.REQUESTED,
        )

    def perform_update(self, serializer):
        user = self.request.user
        if user.is_ora_staff:
            serializer.save()
            return
        # Clients may only edit the subject and agenda of a request not yet scheduled.
        instance = self.get_object()
        if instance.status != ConsultationStatus.REQUESTED:
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied("This consultation has been scheduled and can no longer be edited.")
        serializer.save(organisation_id=user.organisation_id)
