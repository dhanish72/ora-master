from django.db.models import F
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from apps.common.permissions import IsORAStaff

from .models import Report, ReportShareLink, ReportStatus
from .serializers import ReportSerializer, ReportShareLinkSerializer, SharedReportSerializer


class ReportViewSet(viewsets.ModelViewSet):
    queryset = Report.objects.none()  # schema only; see get_queryset
    serializer_class = ReportSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "uuid"
    filterset_fields = ("status", "report_type", "organisation", "engagement")
    search_fields = ("title", "reference", "summary")
    ordering_fields = ("created_at", "published_at", "title")

    def get_queryset(self):
        user = self.request.user
        qs = Report.objects.select_related("organisation", "engagement", "authored_by")
        if user.is_ora_staff:
            return qs
        # A client only ever sees published reports for their own organisation.
        return qs.filter(
            organisation_id=user.organisation_id, status=ReportStatus.PUBLISHED
        )

    def _require_staff(self):
        if not self.request.user.is_ora_staff:
            raise PermissionDenied("Reports are authored and published by ORA.")

    def perform_create(self, serializer):
        self._require_staff()
        serializer.save(authored_by=self.request.user)

    def perform_update(self, serializer):
        self._require_staff()
        serializer.save()

    def perform_destroy(self, instance):
        self._require_staff()
        instance.delete()

    @action(detail=True, methods=["post"], permission_classes=[IsORAStaff])
    def publish(self, request, uuid=None):
        report = self.get_object()
        if not report.document:
            raise ValidationError("Attach a document before publishing.")
        if report.status == ReportStatus.PUBLISHED:
            raise ValidationError("This report is already published.")
        report.publish(user=request.user)
        return Response(self.get_serializer(report).data)

    @action(detail=True, methods=["post"])
    def register_download(self, request, uuid=None):
        """Called by the portal after a successful download, for the audit count."""
        report = self.get_object()
        Report.objects.filter(pk=report.pk).update(download_count=F("download_count") + 1)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReportShareLinkViewSet(viewsets.ModelViewSet):
    """Clients create expiring links to share a report with their own board or auditors."""

    queryset = ReportShareLink.objects.none()  # schema only; see get_queryset
    serializer_class = ReportShareLinkSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "uuid"
    filterset_fields = ("report", "is_revoked")

    def get_queryset(self):
        user = self.request.user
        qs = ReportShareLink.objects.select_related("report__organisation")
        if user.is_ora_staff:
            return qs
        return qs.filter(report__organisation_id=user.organisation_id)

    def perform_create(self, serializer):
        user = self.request.user
        report = serializer.validated_data["report"]
        if not user.is_ora_staff and report.organisation_id != user.organisation_id:
            raise PermissionDenied("You cannot share a report belonging to another organisation.")
        if report.status != ReportStatus.PUBLISHED:
            raise ValidationError("Only a published report can be shared.")
        serializer.save(created_by=user)

    @action(detail=True, methods=["post"])
    def revoke(self, request, uuid=None):
        link = self.get_object()
        link.is_revoked = True
        link.save(update_fields=["is_revoked", "updated_at"])
        return Response(self.get_serializer(link).data)


class SharedReportThrottle(AnonRateThrottle):
    rate = "30/hour"


class SharedReportView(APIView):
    """Token-gated, unauthenticated read of a single shared report."""

    permission_classes = [AllowAny]
    throttle_classes = [SharedReportThrottle]

    @extend_schema(responses=SharedReportSerializer)
    def get(self, request, token):
        link = (
            ReportShareLink.objects.select_related("report__organisation")
            .filter(token=token)
            .first()
        )
        if link is None or not link.is_valid:
            raise NotFound("This link is invalid, expired or has been revoked.")
        link.register_view()
        serializer = SharedReportSerializer(link.report, context={"request": request})
        return Response(serializer.data)
