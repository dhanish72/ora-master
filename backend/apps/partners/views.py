from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from apps.common.permissions import IsORAManager

from .models import Partner
from .serializers import PartnerSerializer


class PartnerViewSet(viewsets.ModelViewSet):
    """Anonymous visitors see active partners; ORA managers manage them.

    Reading is open because a partner logo is a public brand asset — the
    point of storing one is to put it on a flyer or a page.
    """

    serializer_class = PartnerSerializer
    lookup_field = "slug"
    filterset_fields = ("partner_type", "is_active")
    search_fields = ("name", "blurb")
    ordering_fields = ("display_order", "name", "created_at")

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsORAManager()]

    def get_queryset(self):
        qs = Partner.objects.all()
        user = self.request.user
        if not (user.is_authenticated and user.is_ora_staff):
            qs = qs.filter(is_active=True)
        return qs
