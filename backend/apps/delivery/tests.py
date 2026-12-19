"""Delivery: tenant isolation, draft visibility and lifecycle transitions."""
from decimal import Decimal

from django.utils import timezone

from apps.common.testing import (
    APITestBase,
    make_engagement,
    make_milestone,
    make_proposal,
    make_service,
    make_practice_area,
    make_service_milestones,
)
from apps.delivery.models import (
    Contract,
    ContractStatus,
    Engagement,
    EngagementStatus,
    Invoice,
    MilestoneStatus,
    PaymentStatus,
    Proposal,
    ProposalStatus,
)


class TenantIsolationTests(APITestBase):
    """A client must never see another organisation's records."""

    def setUp(self):
        super().setUp()
        self.mine = make_proposal(self.org, title="Mine")
        self.theirs = make_proposal(self.other_org, title="Theirs")

    def test_client_list_excludes_other_organisations(self):
        self.auth(self.client_user)
        response = self.client.get("/api/delivery/proposals/")
        self.assertEqual(response.status_code, 200)
        titles = [row["title"] for row in response.data["results"]]
        self.assertEqual(titles, ["Mine"])

    def test_client_cannot_retrieve_other_organisation_record(self):
        self.auth(self.client_user)
        response = self.client.get(f"/api/delivery/proposals/{self.theirs.uuid}/")
        self.assertEqual(response.status_code, 404)

    def test_client_cannot_respond_to_other_organisation_proposal(self):
        self.auth(self.client_user)
        response = self.client.post(f"/api/delivery/proposals/{self.theirs.uuid}/accept/")
        self.assertEqual(response.status_code, 404)
        self.theirs.refresh_from_db()
        self.assertEqual(self.theirs.status, ProposalStatus.SENT)

    def test_staff_sees_every_organisation(self):
        self.auth(self.consultant)
        response = self.client.get("/api/delivery/proposals/")
        self.assertEqual(response.data["count"], 2)

    def test_anonymous_is_rejected(self):
        self.assertEqual(self.client.get("/api/delivery/proposals/").status_code, 401)


class DraftVisibilityTests(APITestBase):
    """Internal working documents must not leak to the client."""

    def test_client_cannot_see_draft_proposal(self):
        make_proposal(self.org, status=ProposalStatus.DRAFT, title="Draft")
        self.auth(self.client_user)
        response = self.client.get("/api/delivery/proposals/")
        self.assertEqual(response.data["count"], 0)

    def test_staff_can_see_draft_proposal(self):
        make_proposal(self.org, status=ProposalStatus.DRAFT, title="Draft")
        self.auth(self.consultant)
        self.assertEqual(self.client.get("/api/delivery/proposals/").data["count"], 1)

    def test_client_cannot_see_draft_contract(self):
        Contract.objects.create(
            organisation=self.org, title="Draft agreement", status=ContractStatus.DRAFT
        )
        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/delivery/contracts/").data["count"], 0)


class ProposalLifecycleTests(APITestBase):
    def test_staff_sends_draft_and_client_accepts(self):
        proposal = make_proposal(self.org, status=ProposalStatus.DRAFT)

        self.auth(self.consultant)
        sent = self.client.post(f"/api/delivery/proposals/{proposal.uuid}/send/")
        self.assertEqual(sent.status_code, 200)
        proposal.refresh_from_db()
        self.assertEqual(proposal.status, ProposalStatus.SENT)
        self.assertIsNotNone(proposal.sent_at)

        self.auth(self.client_user)
        accepted = self.client.post(
            f"/api/delivery/proposals/{proposal.uuid}/accept/", {"note": "Go ahead"}, format="json"
        )
        self.assertEqual(accepted.status_code, 200)
        proposal.refresh_from_db()
        self.assertEqual(proposal.status, ProposalStatus.ACCEPTED)
        self.assertEqual(proposal.client_response_note, "Go ahead")
        self.assertIsNotNone(proposal.responded_at)

    def test_client_cannot_send_a_proposal_to_themselves(self):
        proposal = make_proposal(self.org, status=ProposalStatus.DRAFT)
        self.auth(self.client_user)
        # The send action is staff-only, so the role check rejects it outright.
        response = self.client.post(f"/api/delivery/proposals/{proposal.uuid}/send/")
        self.assertEqual(response.status_code, 403)
        proposal.refresh_from_db()
        self.assertEqual(proposal.status, ProposalStatus.DRAFT)
        self.assertIsNone(proposal.sent_at)

    def test_a_draft_cannot_be_accepted(self):
        proposal = make_proposal(self.org, status=ProposalStatus.DRAFT)
        self.auth(self.consultant)
        self.assertEqual(
            self.client.post(f"/api/delivery/proposals/{proposal.uuid}/accept/").status_code, 400
        )

    def test_an_answered_proposal_cannot_be_answered_again(self):
        proposal = make_proposal(self.org, status=ProposalStatus.ACCEPTED)
        self.auth(self.client_user)
        self.assertEqual(
            self.client.post(f"/api/delivery/proposals/{proposal.uuid}/decline/").status_code, 400
        )

    def test_client_cannot_create_a_proposal(self):
        self.auth(self.client_user)
        response = self.client.post(
            "/api/delivery/proposals/",
            {"organisation": str(self.org.uuid), "title": "Self-serve", "scope_summary": "x"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)


class MilestoneTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.engagement = make_engagement(self.org, status=EngagementStatus.IN_PROGRESS)
        self.m1 = make_milestone(self.engagement, "Discovery", display_order=0)
        self.m2 = make_milestone(self.engagement, "Mapping", display_order=1)

    def test_progress_is_derived_from_completed_milestones(self):
        self.assertEqual(self.engagement.progress_percent, 0)
        self.m1.status = MilestoneStatus.COMPLETED
        self.m1.save()
        self.assertEqual(Engagement.objects.get(pk=self.engagement.pk).progress_percent, 50)

    def test_progress_is_zero_without_milestones(self):
        empty = make_engagement(self.org, title="No milestones")
        self.assertEqual(empty.progress_percent, 0)

    def test_staff_update_moves_the_client_dashboard(self):
        self.auth(self.client_user)
        before = self.client.get("/api/delivery/dashboard/").data
        self.assertEqual(before["engagement_progress"][0]["progress_percent"], 0)

        self.auth(self.consultant)
        patched = self.client.patch(
            f"/api/delivery/milestones/{self.m1.uuid}/",
            {"status": MilestoneStatus.COMPLETED},
            format="json",
        )
        self.assertEqual(patched.status_code, 200)

        self.auth(self.client_user)
        after = self.client.get("/api/delivery/dashboard/").data
        self.assertEqual(after["engagement_progress"][0]["progress_percent"], 50)

    def test_client_cannot_update_a_milestone(self):
        self.auth(self.client_user)
        response = self.client.patch(
            f"/api/delivery/milestones/{self.m1.uuid}/",
            {"status": MilestoneStatus.COMPLETED},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.m1.refresh_from_db()
        self.assertEqual(self.m1.status, MilestoneStatus.PENDING)

    def test_client_cannot_see_another_organisations_milestones(self):
        other = make_engagement(self.other_org, title="Theirs")
        make_milestone(other, "Secret")
        self.auth(self.client_user)
        names = [m["name"] for m in self.client.get("/api/delivery/milestones/").data["results"]]
        self.assertNotIn("Secret", names)

    def test_completing_sets_completed_at_and_reverting_clears_it(self):
        self.auth(self.consultant)
        self.client.patch(
            f"/api/delivery/milestones/{self.m1.uuid}/",
            {"status": MilestoneStatus.COMPLETED}, format="json",
        )
        self.m1.refresh_from_db()
        self.assertIsNotNone(self.m1.completed_at)

        self.client.patch(
            f"/api/delivery/milestones/{self.m1.uuid}/",
            {"status": MilestoneStatus.IN_PROGRESS}, format="json",
        )
        self.m1.refresh_from_db()
        self.assertIsNone(self.m1.completed_at)


class SeedMilestonesTests(APITestBase):
    def test_staff_seeds_milestones_from_the_service_template(self):
        area = make_practice_area()
        service = make_service(area)
        make_service_milestones(service, ("Discovery", "Mapping", "Report"))
        engagement = make_engagement(self.org, service=service)

        self.auth(self.consultant)
        response = self.client.post(f"/api/delivery/engagements/{engagement.uuid}/seed_milestones/")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(engagement.milestones.count(), 3)

    def test_seeding_twice_is_refused(self):
        area = make_practice_area()
        service = make_service(area)
        make_service_milestones(service, ("Discovery",))
        engagement = make_engagement(self.org, service=service)

        self.auth(self.consultant)
        self.client.post(f"/api/delivery/engagements/{engagement.uuid}/seed_milestones/")
        again = self.client.post(f"/api/delivery/engagements/{engagement.uuid}/seed_milestones/")
        self.assertEqual(again.status_code, 400)
        self.assertEqual(engagement.milestones.count(), 1)

    def test_client_cannot_seed_milestones(self):
        engagement = make_engagement(self.org)
        self.auth(self.client_user)
        self.assertEqual(
            self.client.post(
                f"/api/delivery/engagements/{engagement.uuid}/seed_milestones/"
            ).status_code,
            403,
        )


class InvoiceTests(APITestBase):
    def test_totals_and_balance(self):
        invoice = Invoice.objects.create(
            organisation=self.org,
            description="Mobilisation",
            amount=Decimal("100000"),
            tax_amount=Decimal("18000"),
            amount_paid=Decimal("50000"),
        )
        self.assertEqual(invoice.total_amount, Decimal("118000"))
        self.assertEqual(invoice.balance_due, Decimal("68000"))

    def test_client_cannot_edit_an_invoice(self):
        invoice = Invoice.objects.create(
            organisation=self.org, description="Fee", amount=Decimal("1000")
        )
        self.auth(self.client_user)
        response = self.client.patch(
            f"/api/delivery/invoices/{invoice.uuid}/",
            {"status": PaymentStatus.PAID}, format="json",
        )
        self.assertEqual(response.status_code, 403)


class DashboardTests(APITestBase):
    def test_staff_only_overview(self):
        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/delivery/overview/").status_code, 403)
        self.auth(self.consultant)
        self.assertEqual(self.client.get("/api/delivery/overview/").status_code, 200)

    def test_staff_are_redirected_away_from_the_client_dashboard(self):
        self.auth(self.consultant)
        self.assertEqual(self.client.get("/api/delivery/dashboard/").status_code, 403)

    def test_dashboard_counts_only_the_callers_organisation(self):
        make_proposal(self.org)
        make_proposal(self.other_org)
        self.auth(self.client_user)
        data = self.client.get("/api/delivery/dashboard/").data
        self.assertEqual(data["organisation"], "Acme Industries")
        self.assertEqual(data["open_proposals"], 1)

    def test_overview_revenue_counts_paid_invoices_only(self):
        Invoice.objects.create(
            organisation=self.org, description="Paid", amount=Decimal("1000"),
            amount_paid=Decimal("1000"), status=PaymentStatus.PAID,
        )
        Invoice.objects.create(
            organisation=self.org, description="Due", amount=Decimal("500"),
            status=PaymentStatus.DUE,
        )
        self.auth(self.manager)
        data = self.client.get("/api/delivery/overview/").data
        self.assertEqual(Decimal(str(data["revenue_collected"])), Decimal("1000"))
        self.assertEqual(Decimal(str(data["revenue_outstanding"])), Decimal("500"))


class ReferenceTests(APITestBase):
    def test_references_are_generated_and_unique(self):
        year = timezone.now().year
        a = make_proposal(self.org)
        b = make_proposal(self.org, title="Second")
        self.assertTrue(a.reference.startswith(f"ORA-P-{year}-"))
        self.assertNotEqual(a.reference, b.reference)
