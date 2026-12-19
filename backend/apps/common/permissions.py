from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsORAStaff(BasePermission):
    """Any Omni Risk Advisory employee: consultant, manager or admin."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_ora_staff)


class IsORAManager(BasePermission):
    """Managers and admins only — service setup, pricing, publishing."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_ora_manager)


class IsORAStaffOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        return bool(user and user.is_authenticated and user.is_ora_staff)


class IsOrganisationMember(BasePermission):
    """Object-level guard: ORA staff see everything, clients see their own org."""

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if user.is_ora_staff:
            return True
        organisation_id = getattr(obj, "organisation_id", None)
        return organisation_id is not None and organisation_id == user.organisation_id
