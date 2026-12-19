"""Seed a demonstration client with a full engagement lifecycle.

For local development and walkthroughs only — never run this against production.
"""
from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Organisation, OrganisationType, User, UserRole
from apps.catalog.models import Service
from apps.crm.models import Consultation, ConsultationStatus, Lead, LeadSource, LeadStatus
from apps.delivery.models import (
    Contract,
    ContractStatus,
    Engagement,
    EngagementMilestone,
    EngagementStatus,
    Invoice,
    MilestoneStatus,
    PaymentStatus,
    Proposal,
    ProposalStatus,
)
from apps.reports.models import Report, ReportStatus, ReportType

DEMO_EMAIL = "client@demo.test"
DEMO_PASSWORD = "DemoClient!2026"


class Command(BaseCommand):
    help = "Seed one demo client organisation with a complete engagement lifecycle."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset", action="store_true", help="Delete the demo organisation first."
        )

    @transaction.atomic
    def handle(self, *args, **options):
        service = Service.objects.filter(
            title="Enterprise Risk Assessment"
        ).first()
        if service is None:
            raise CommandError("Run `manage.py seed_catalog --publish` first.")

        if options["reset"]:
            Organisation.objects.filter(name="Meridian Logistics Pvt Ltd").delete()

        org, _ = Organisation.objects.get_or_create(
            name="Meridian Logistics Pvt Ltd",
            defaults={
                "organisation_type": OrganisationType.CORPORATE,
                "industry": "Transport & Logistics",
                "city": "Pune",
                "state": "Maharashtra",
            },
        )

        consultant = User.objects.filter(role__in=[UserRole.MANAGER, UserRole.CONSULTANT]).first()

        user, created = User.objects.get_or_create(
            email=DEMO_EMAIL,
            defaults={
                "full_name": "Rohan Deshmukh",
                "job_title": "Chief Operating Officer",
                "role": UserRole.CLIENT,
                "organisation": org,
                "is_primary_contact": True,
                "is_email_verified": True,
            },
        )
        if created:
            user.set_password(DEMO_PASSWORD)
            user.save()

        Lead.objects.get_or_create(
            contact_email=DEMO_EMAIL,
            defaults={
                "contact_name": user.full_name,
                "company_name": org.name,
                "organisation": org,
                "practice_area": service.practice_area,
                "service": service,
                "message": "We need a group-wide risk assessment ahead of our board review.",
                "status": LeadStatus.WON,
                "source": LeadSource.WEBSITE,
                "owner": consultant,
            },
        )

        consultation, _ = Consultation.objects.get_or_create(
            organisation=org,
            subject="Operational risk scoping — Meridian Logistics",
            defaults={
                "agenda": "Review fleet, warehousing and compliance exposures.",
                "scheduled_for": timezone.now() - timedelta(days=21),
                "consultant": consultant,
                "requested_by": user,
                "status": ConsultationStatus.COMPLETED,
                "client_summary": "Agreed to scope an enterprise-wide risk assessment over six weeks.",
            },
        )

        proposal, _ = Proposal.objects.get_or_create(
            organisation=org,
            title="Enterprise Risk Assessment — Meridian Logistics",
            defaults={
                "consultation": consultation,
                "service": service,
                "scope_summary": (
                    "Comprehensive identification and evaluation of operational, supply-chain, "
                    "compliance and strategic risks across all four regional depots."
                ),
                "deliverables": [
                    "Stakeholder interview findings",
                    "Operational risk register",
                    "Mitigation roadmap",
                    "Executive report and board walkthrough",
                ],
                "engagement_model": service.engagement_model,
                "estimated_duration": "4-6 weeks",
                "fee_amount": Decimal("450000"),
                "fee_notes": "Exclusive of applicable taxes and travel.",
                "status": ProposalStatus.ACCEPTED,
                "sent_at": timezone.now() - timedelta(days=18),
                "responded_at": timezone.now() - timedelta(days=16),
                "prepared_by": consultant,
                "valid_until": (timezone.now() + timedelta(days=30)).date(),
            },
        )

        contract, _ = Contract.objects.get_or_create(
            organisation=org,
            title="Advisory Services Agreement — Enterprise Risk Assessment",
            defaults={
                "proposal": proposal,
                "status": ContractStatus.ACTIVE,
                "start_date": (timezone.now() - timedelta(days=14)).date(),
                "end_date": (timezone.now() + timedelta(days=28)).date(),
                "contract_value": Decimal("450000"),
                "signed_at": timezone.now() - timedelta(days=14),
                "signed_by_name": user.full_name,
            },
        )

        engagement, engagement_created = Engagement.objects.get_or_create(
            organisation=org,
            title="Enterprise Risk Assessment",
            defaults={
                "contract": contract,
                "service": service,
                "summary": "Group-wide risk assessment across four regional depots.",
                "status": EngagementStatus.IN_PROGRESS,
                "lead_consultant": consultant,
                "start_date": (timezone.now() - timedelta(days=14)).date(),
                "target_end_date": (timezone.now() + timedelta(days=28)).date(),
            },
        )

        if engagement_created or not engagement.milestones.exists():
            statuses = [
                MilestoneStatus.COMPLETED,
                MilestoneStatus.COMPLETED,
                MilestoneStatus.IN_PROGRESS,
                MilestoneStatus.PENDING,
            ]
            notes = [
                "Interviews completed across all four depots.",
                "Risk map reviewed with the operations team.",
                "Draft register circulating for comment.",
                "",
            ]
            for index, template in enumerate(service.milestones.all()):
                status = statuses[index] if index < len(statuses) else MilestoneStatus.PENDING
                EngagementMilestone.objects.create(
                    engagement=engagement,
                    name=template.name,
                    display_order=template.display_order,
                    status=status,
                    completed_at=timezone.now() if status == MilestoneStatus.COMPLETED else None,
                    client_visible_note=notes[index] if index < len(notes) else "",
                    due_date=(timezone.now() + timedelta(days=7 * (index + 1))).date(),
                )

        Invoice.objects.get_or_create(
            organisation=org,
            description="Enterprise Risk Assessment — mobilisation (50%)",
            defaults={
                "engagement": engagement,
                "contract": contract,
                "amount": Decimal("225000"),
                "tax_amount": Decimal("40500"),
                "status": PaymentStatus.PAID,
                "amount_paid": Decimal("265500"),
                "paid_at": timezone.now() - timedelta(days=10),
                "due_date": (timezone.now() - timedelta(days=7)).date(),
            },
        )
        Invoice.objects.get_or_create(
            organisation=org,
            description="Enterprise Risk Assessment — on report delivery (50%)",
            defaults={
                "engagement": engagement,
                "contract": contract,
                "amount": Decimal("225000"),
                "tax_amount": Decimal("40500"),
                "status": PaymentStatus.DUE,
                "due_date": (timezone.now() + timedelta(days=30)).date(),
            },
        )

        Report.objects.get_or_create(
            organisation=org,
            title="Interim Risk Mapping Summary",
            defaults={
                "engagement": engagement,
                "report_type": ReportType.RISK_REGISTER,
                "summary": "Interim view of operational and supply-chain exposures across depots.",
                "status": ReportStatus.DRAFT,
                "authored_by": consultant,
            },
        )

        self.stdout.write(self.style.SUCCESS("Demo data seeded."))
        self.stdout.write(f"  Client sign-in: {DEMO_EMAIL} / {DEMO_PASSWORD}")
        self.stdout.write(f"  Organisation:   {org.name}")
