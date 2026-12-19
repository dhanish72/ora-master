"""Shared factories for the test suite."""
from decimal import Decimal

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import Organisation, User, UserRole
from apps.catalog.models import EngagementModel, PracticeArea, Service, ServiceMilestone
from apps.delivery.models import Engagement, EngagementMilestone, Proposal, ProposalStatus
from apps.reports.models import Report, ReportStatus

PASSWORD = "CorrectHorseBattery!9"


def make_organisation(name="Acme Industries", **kwargs):
    return Organisation.objects.create(name=name, **kwargs)


def make_client_user(organisation, email="client@acme.test", **kwargs):
    return User.objects.create_user(
        email=email,
        password=PASSWORD,
        full_name=kwargs.pop("full_name", "Client Contact"),
        role=UserRole.CLIENT,
        organisation=organisation,
        **kwargs,
    )


def make_staff_user(email="staff@ora.test", role=UserRole.CONSULTANT, **kwargs):
    return User.objects.create_user(
        email=email,
        password=PASSWORD,
        full_name=kwargs.pop("full_name", "ORA Staff"),
        role=role,
        **kwargs,
    )


def make_practice_area(code="01", name="Risk Analysis & Assessment", **kwargs):
    return PracticeArea.objects.create(
        code=code, name=name, summary=kwargs.pop("summary", "Identify risks"), **kwargs
    )


def make_service(practice_area, title="Enterprise Risk Assessment", **kwargs):
    service = Service.objects.create(
        practice_area=practice_area,
        title=title,
        summary=kwargs.pop("summary", "A thorough assessment."),
        engagement_model=kwargs.pop("engagement_model", EngagementModel.ONE_TIME),
        is_published=kwargs.pop("is_published", True),
        **kwargs,
    )
    return service


def make_service_milestones(service, names=("Discovery", "Mapping", "Report")):
    return ServiceMilestone.objects.bulk_create(
        ServiceMilestone(service=service, name=name, display_order=i)
        for i, name in enumerate(names)
    )


def make_proposal(organisation, status=ProposalStatus.SENT, **kwargs):
    return Proposal.objects.create(
        organisation=organisation,
        title=kwargs.pop("title", "Enterprise Risk Assessment"),
        scope_summary=kwargs.pop("scope_summary", "Full scope."),
        status=status,
        fee_amount=kwargs.pop("fee_amount", Decimal("100000")),
        sent_at=timezone.now() if status != ProposalStatus.DRAFT else None,
        **kwargs,
    )


def make_engagement(organisation, **kwargs):
    return Engagement.objects.create(
        organisation=organisation, title=kwargs.pop("title", "Risk Assessment"), **kwargs
    )


def make_milestone(engagement, name="Discovery", **kwargs):
    return EngagementMilestone.objects.create(engagement=engagement, name=name, **kwargs)


def make_report(organisation, status=ReportStatus.PUBLISHED, **kwargs):
    return Report.objects.create(
        organisation=organisation,
        title=kwargs.pop("title", "Risk Assessment Report"),
        status=status,
        published_at=timezone.now() if status == ReportStatus.PUBLISHED else None,
        **kwargs,
    )


class APITestBase(APITestCase):
    """Gives every test two unrelated client organisations plus ORA staff.

    The second organisation exists so that cross-tenant leakage shows up as a
    failing assertion rather than passing silently on an empty database.
    """

    def setUp(self):
        super().setUp()
        self.org = make_organisation("Acme Industries")
        self.other_org = make_organisation("Rival Holdings")

        self.client_user = make_client_user(self.org, "client@acme.test")
        self.other_client = make_client_user(self.other_org, "client@rival.test")
        self.consultant = make_staff_user("consultant@ora.test", UserRole.CONSULTANT)
        self.manager = make_staff_user("manager@ora.test", UserRole.MANAGER)

    def auth(self, user):
        """Authenticate subsequent requests as `user`."""
        self.client.force_authenticate(user=user)
        return user

    def logout(self):
        self.client.force_authenticate(user=None)
