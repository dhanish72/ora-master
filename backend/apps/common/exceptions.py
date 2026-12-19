"""Project-wide DRF exception handling."""
from django.db.models import ProtectedError, RestrictedError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler

# How many referencing records to name before summarising.
_SAMPLE = 3


def _describe(protected) -> str:
    objects = list(protected)
    names = ", ".join(str(obj) for obj in objects[:_SAMPLE])
    if len(objects) > _SAMPLE:
        names += f", and {len(objects) - _SAMPLE} more"
    return names


def ora_exception_handler(exc, context):
    """Turn a protected delete into a readable 409 instead of a 500.

    Organisation.members and Service.practice_area are PROTECT, so deleting a
    record another one depends on raises ProtectedError. Without this the
    admin console would show a blank server error where the useful answer is
    "something still points at this".
    """
    if isinstance(exc, (ProtectedError, RestrictedError)):
        return Response(
            {
                "detail": (
                    "This record is still referenced and cannot be deleted: "
                    f"{_describe(exc.protected_objects if isinstance(exc, ProtectedError) else exc.restricted_objects)}."
                    " Remove or reassign those records first."
                )
            },
            status=status.HTTP_409_CONFLICT,
        )

    return drf_exception_handler(exc, context)
