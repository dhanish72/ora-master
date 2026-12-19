from rest_framework import generics, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from rest_framework.exceptions import ValidationError

from apps.common.permissions import IsORAManager, IsORAStaff

from .models import Organisation, User
from .serializers import (
    ORATokenObtainPairSerializer,
    OrganisationSerializer,
    PasswordChangeSerializer,
    RegistrationSerializer,
    UserSerializer,
    UserWriteSerializer,
)


class ORATokenObtainPairView(TokenObtainPairView):
    serializer_class = ORATokenObtainPairSerializer


class RegistrationView(generics.GenericAPIView):
    serializer_class = RegistrationSerializer
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class PasswordChangeView(generics.GenericAPIView):
    serializer_class = PasswordChangeSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Password updated."}, status=status.HTTP_200_OK)


class OrganisationViewSet(viewsets.ModelViewSet):
    """ORA staff manage every client org; a client sees only their own."""

    queryset = Organisation.objects.none()  # schema only; see get_queryset
    serializer_class = OrganisationSerializer
    lookup_field = "uuid"
    search_fields = ("name", "legal_name", "industry", "city")
    filterset_fields = ("organisation_type", "is_active")

    def get_permissions(self):
        if self.action in ("create", "destroy"):
            return [IsORAStaff()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = Organisation.objects.select_related("relationship_manager")
        if user.is_ora_staff:
            return qs
        return qs.filter(pk=user.organisation_id)


class TeamMemberViewSet(viewsets.ModelViewSet):
    """Colleagues inside the requesting user's organisation (clients), or the
    full directory (staff). Managers may also create and edit accounts."""

    queryset = User.objects.none()  # schema only; see get_queryset
    permission_classes = [IsAuthenticated]
    lookup_field = "uuid"
    search_fields = ("full_name", "email")
    filterset_fields = ("role", "is_active", "organisation")

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return UserWriteSerializer
        user = self.request.user
        if user.is_authenticated and user.is_ora_manager:
            return UserWriteSerializer
        return UserSerializer

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsORAManager()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = User.objects.select_related("organisation")
        if user.is_ora_staff:
            # Managers administer everyone, including deactivated accounts.
            return qs if user.is_ora_manager else qs.filter(is_active=True)
        return qs.filter(organisation_id=user.organisation_id, is_active=True)

    def perform_destroy(self, instance):
        """Deactivate rather than delete: users are referenced by audit trails."""
        if instance.pk == self.request.user.pk:
            raise ValidationError("You cannot deactivate your own account.")
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])
