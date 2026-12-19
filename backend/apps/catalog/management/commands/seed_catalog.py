"""Load ORA's six practice areas and the advisory services from the company profile."""
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.catalog.models import EngagementModel, PracticeArea, Service, ServiceMilestone

PRACTICE_AREAS = [
    {
        "code": "01",
        "name": "Risk Analysis & Assessment",
        "summary": "Identify potential business and operational risks",
        "description": (
            "Identification of potential business and operational risks; structured risk "
            "analysis and assessment; industry-specific assessment formats."
        ),
    },
    {
        "code": "02",
        "name": "Risk Management & Mitigation",
        "summary": "Develop solutions to reduce identified risks",
        "description": (
            "Risk management and mitigation planning; recommendation of appropriate risk "
            "solutions; preparation of risk management reports."
        ),
    },
    {
        "code": "03",
        "name": "Business & Strategic Advisory",
        "summary": "Provide customised business consulting",
        "description": (
            "Independent, unbiased strategic advisory; customised solutions per client; "
            "corporate presentations and business proposals."
        ),
    },
    {
        "code": "04",
        "name": "Product Design & Innovation",
        "summary": "Develop customised products and solutions",
        "description": (
            "Product design and innovation; development of new, customised advisory content; "
            "standardised reporting formats and deliverables."
        ),
    },
    {
        "code": "05",
        "name": "Templates, Frameworks & SOPs",
        "summary": "Develop operational frameworks and procedures",
        "description": (
            "Templates for advisory and consulting services; Standard Operating Procedures and "
            "operating models; standardised proposals and presentations."
        ),
    },
    {
        "code": "06",
        "name": "Consulting Engagements",
        "summary": "Provide one-time or retainership-based consulting",
        "description": (
            "Retainership-based consulting, one-time assignments, or any other mutually "
            "acceptable commercial model."
        ),
    },
]

SERVICES = [
    {
        "practice_area": "01",
        "title": "Enterprise Risk Assessment",
        "summary": (
            "Comprehensive identification and evaluation of operational, supply-chain, "
            "compliance, and strategic risks across your organisation."
        ),
        "engagement_model": EngagementModel.ONE_TIME,
        "typical_timeline": "4-6 weeks",
        "milestones": [
            "Discovery & Stakeholder Interviews",
            "Operational Risk Mapping",
            "Draft Risk Register & Review",
            "Executive Report & Board Walkthrough",
        ],
    },
    {
        "practice_area": "02",
        "title": "Continuous Risk & Compliance Retainership",
        "summary": (
            "Ongoing advisory retainership for continuous risk monitoring, quarterly control "
            "reviews, and mitigation execution."
        ),
        "engagement_model": EngagementModel.RETAINERSHIP,
        "typical_timeline": "12 months (quarterly cycles)",
        "milestones": [
            "Baseline Risk & Control Audit",
            "Quarterly Mitigation Review",
            "Annual Board Risk Summary",
        ],
    },
    {
        "practice_area": "05",
        "title": "Operational SOP & Governance Framework",
        "summary": (
            "Custom-built Standard Operating Procedures, internal control matrices, and "
            "governance playbooks tailored to your workflows."
        ),
        "engagement_model": EngagementModel.CUSTOM,
        "typical_timeline": "3-5 weeks",
        "milestones": [
            "Process Walkthrough",
            "SOP & Framework Drafting",
            "Team Handover & Sign-off",
        ],
    },
]


class Command(BaseCommand):
    help = "Seed the practice areas and advisory services shown on the public site."

    def add_arguments(self, parser):
        parser.add_argument(
            "--publish",
            action="store_true",
            help="Mark the seeded services as published so they appear publicly.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        publish = options["publish"]
        areas = {}
        for order, data in enumerate(PRACTICE_AREAS):
            area, created = PracticeArea.objects.update_or_create(
                code=data["code"],
                defaults={
                    "name": data["name"],
                    "summary": data["summary"],
                    "description": data["description"],
                    "display_order": order,
                    "is_published": True,
                },
            )
            areas[data["code"]] = area
            self.stdout.write(
                f"{'Created' if created else 'Updated'} practice area {area.code} — {area.name}"
            )

        for order, data in enumerate(SERVICES):
            service, created = Service.objects.update_or_create(
                title=data["title"],
                defaults={
                    "practice_area": areas[data["practice_area"]],
                    "summary": data["summary"],
                    "engagement_model": data["engagement_model"],
                    "typical_timeline": data["typical_timeline"],
                    "display_order": order,
                    "is_published": publish,
                },
            )
            service.milestones.all().delete()
            ServiceMilestone.objects.bulk_create(
                ServiceMilestone(service=service, name=name, display_order=i)
                for i, name in enumerate(data["milestones"])
            )
            self.stdout.write(
                f"{'Created' if created else 'Updated'} service — {service.title}"
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(PRACTICE_AREAS)} practice areas and {len(SERVICES)} services"
                f"{' (published)' if publish else ' (unpublished — pass --publish to show them)'}."
            )
        )
