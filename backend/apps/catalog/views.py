from django.db.models import Count, Q
from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from apps.common.permissions import IsORAManager

from .models import PracticeArea, Service, ServiceMilestone
from .serializers import PracticeAreaSerializer, ServiceMilestoneSerializer, ServiceSerializer


class PublishedScopedViewSet(viewsets.ModelViewSet):
    """Anonymous visitors see published records; ORA managers see and edit all."""

    lookup_field = "slug"

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsORAManager()]

    def _limit_to_published(self):
        user = self.request.user
        return not (user.is_authenticated and user.is_ora_staff)


class PracticeAreaViewSet(PublishedScopedViewSet):
    serializer_class = PracticeAreaSerializer
    search_fields = ("name", "summary")
    ordering_fields = ("display_order", "code", "name")

    def get_queryset(self):
        # annotate() drops Meta.ordering, so restate it: an unordered queryset
        # makes pagination non-deterministic.
        qs = PracticeArea.objects.annotate(
            service_count=Count("services", filter=Q(services__is_published=True))
        ).order_by("display_order", "code")
        if self._limit_to_published():
            qs = qs.filter(is_published=True)
        return qs


class ServiceViewSet(PublishedScopedViewSet):
    serializer_class = ServiceSerializer
    search_fields = ("title", "summary", "description")
    filterset_fields = ("practice_area__slug", "engagement_model")
    ordering_fields = ("display_order", "title", "created_at")

    def get_queryset(self):
        qs = Service.objects.select_related("practice_area").prefetch_related("milestones")
        if self._limit_to_published():
            qs = qs.filter(is_published=True, practice_area__is_published=True)
        return qs


class ServiceMilestoneViewSet(viewsets.ModelViewSet):
    """Template milestones — internal only."""

    serializer_class = ServiceMilestoneSerializer
    permission_classes = [IsORAManager]
    lookup_field = "uuid"
    filterset_fields = ("service__slug",)

    def get_queryset(self):
        return ServiceMilestone.objects.select_related("service")
