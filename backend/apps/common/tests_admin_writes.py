"""Write paths the React admin console depends on.

The admin console replaces Django admin entirely, so every record ORA staff
used to create through /admin/ must be creatable over the API — and must stay
closed to clients. These tests cover both halves, plus the uuid-keyed
relations the console sends instead of primary keys.
"""
from apps.accounts.models import User, UserRole
from apps.catalog.models import PracticeArea, Service, ServiceMilestone
from apps.common.testing import (
    APITestBase,
    PASSWORD,
    make_engagement,
    make_practice_area,
    make_proposal,
    make_service,
)
from apps.crm.models import Consultation
from apps.delivery.models import Contract, ContractStatus, Engagement, Invoice, Proposal
from apps.reports.models import Report


class RelationsAreAddressedByUUID(APITestBase):
    """A payload carrying a primary key must be rejected, not silently accepted.

    If an integer were still accepted the console would work by accident and
    primary keys would leak back into the API surface.
    """

    def test_a_primary_key_is_not_accepted_for_organisation(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/delivery/proposals/",
            {"organisation": self.org.pk, "title": "By pk", "scope_summary": "x"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("organisation", response.data)
        self.assertFalse(Proposal.objects.filter(title="By pk").exists())

    def test_a_uuid_creates_the_record(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/delivery/proposals/",
            {
                "organisation": str(self.org.uuid),
                "title": "By uuid",
                "scope_summary": "Full scope.",
                "deliverables": ["Risk register", "Board pack"],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        proposal = Proposal.objects.get(title="By uuid")
        self.assertEqual(proposal.organisation, self.org)
        self.assertEqual(proposal.prepared_by, self.manager)
        self.assertEqual(proposal.deliverables, ["Risk register", "Board pack"])
        # The response echoes uuids, never pks.
        self.assertEqual(str(response.data["organisation"]), str(self.org.uuid))

    def test_a_uuid_from_another_table_does_not_resolve(self):
        """A valid uuid of the wrong type must not be looked up by accident."""
        self.auth(self.manager)
        response = self.client.post(
            "/api/delivery/proposals/",
            {
                "organisation": str(self.client_user.uuid),
                "title": "Wrong table",
                "scope_summary": "x",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)


class CatalogWritesFromTheConsole(APITestBase):
    def setUp(self):
        super().setUp()
        self.area = make_practice_area()

    def test_a_manager_creates_a_practice_area(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/catalog/practice-areas/",
            {"code": "07", "name": "Crisis Response", "summary": "Stand up a war room."},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(PracticeArea.objects.filter(code="07").exists())

    def test_a_manager_creates_a_service_against_a_practice_area_uuid(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/catalog/services/",
            {
                "title": "Fire Safety Audit",
                "summary": "Walk the site.",
                "practice_area_uuid": str(self.area.uuid),
                "engagement_model": "one_time",
                "deliverables": ["Findings log"],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        service = Service.objects.get(title="Fire Safety Audit")
        self.assertEqual(service.practice_area, self.area)
        # The slug is derived, not supplied.
        self.assertEqual(service.slug, "fire-safety-audit")

    def test_a_manager_adds_a_template_milestone_to_a_service(self):
        service = make_service(self.area)
        self.auth(self.manager)
        response = self.client.post(
            "/api/catalog/service-milestones/",
            {
                "service": str(service.uuid),
                "name": "Site walkthrough",
                "display_order": 1,
                "typical_duration_days": 5,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(ServiceMilestone.objects.get(name="Site walkthrough").service, service)

    def test_a_consultant_cannot_change_the_catalogue(self):
        """Catalogue copy is public-facing, so it stays with managers."""
        self.auth(self.consultant)
        response = self.client.post(
            "/api/catalog/practice-areas/",
            {"code": "08", "name": "Unauthorised", "summary": "x"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.assertFalse(PracticeArea.objects.filter(code="08").exists())


class DeliveryWritesFromTheConsole(APITestBase):
    def test_staff_create_a_contract_an_engagement_and_an_invoice(self):
        self.auth(self.manager)

        contract = self.client.post(
            "/api/delivery/contracts/",
            {
                "organisation": str(self.org.uuid),
                "title": "Retainer 2027",
                "status": ContractStatus.DRAFT,
                "contract_value": "450000.00",
            },
            format="json",
        )
        self.assertEqual(contract.status_code, 201, contract.data)

        engagement = self.client.post(
            "/api/delivery/engagements/",
            {
                "organisation": str(self.org.uuid),
                "contract": contract.data["uuid"],
                "title": "Retained advisory",
                "summary": "Ongoing risk advisory.",
                "lead_consultant": str(self.consultant.uuid),
                "team": [str(self.consultant.uuid)],
            },
            format="json",
        )
        self.assertEqual(engagement.status_code, 201, engagement.data)
        created = Engagement.objects.get(title="Retained advisory")
        self.assertEqual(created.lead_consultant, self.consultant)
        self.assertEqual(list(created.team.all()), [self.consultant])
        self.assertEqual(created.contract, Contract.objects.get(title="Retainer 2027"))

        invoice = self.client.post(
            "/api/delivery/invoices/",
            {
                "organisation": str(self.org.uuid),
                "engagement": engagement.data["uuid"],
                "description": "Quarter one fee",
                "amount": "112500.00",
                "tax_amount": "20250.00",
                "issue_date": "2027-01-05",
                "due_date": "2027-01-20",
            },
            format="json",
        )
        self.assertEqual(invoice.status_code, 201, invoice.data)
        self.assertEqual(Invoice.objects.get(description="Quarter one fee").organisation, self.org)

    def test_a_client_cannot_be_named_lead_consultant(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/delivery/engagements/",
            {
                "organisation": str(self.org.uuid),
                "title": "Mis-staffed",
                "lead_consultant": str(self.client_user.uuid),
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("lead_consultant", response.data)

    def test_staff_add_a_milestone_to_an_engagement(self):
        engagement = make_engagement(self.org)
        self.auth(self.consultant)
        response = self.client.post(
            "/api/delivery/milestones/",
            {
                "engagement": str(engagement.uuid),
                "name": "Fieldwork",
                "display_order": 2,
                "due_date": "2027-02-01",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(engagement.milestones.count(), 1)


class ClientsCannotWriteThroughDeclaredRelations(APITestBase):
    """Guards the subclasses that narrow a staff serializer for clients.

    DRF ignores Meta.read_only_fields for a field the serializer declares, so
    these two subclasses re-declare their relations as read-only. Without that
    a client could move a record to another organisation.
    """

    def test_a_client_cannot_move_their_contract_to_another_organisation(self):
        contract = Contract.objects.create(
            organisation=self.org, title="Ours", status="awaiting_signature"
        )
        self.auth(self.client_user)
        response = self.client.patch(
            f"/api/delivery/contracts/{contract.uuid}/",
            {"organisation": str(self.other_org.uuid), "signed_by_name": "A Director"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        contract.refresh_from_db()
        self.assertEqual(contract.organisation, self.org)
        self.assertEqual(contract.signed_by_name, "A Director")

    def test_a_client_cannot_assign_themselves_a_consultant(self):
        consultation = Consultation.objects.create(
            organisation=self.org, subject="Ours", status="requested"
        )
        self.auth(self.client_user)
        response = self.client.patch(
            f"/api/crm/consultations/{consultation.uuid}/",
            {"consultant": str(self.manager.uuid), "subject": "Renamed"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        consultation.refresh_from_db()
        self.assertIsNone(consultation.consultant)
        self.assertEqual(consultation.subject, "Renamed")


class ReportWritesFromTheConsole(APITestBase):
    def test_staff_create_a_draft_report(self):
        engagement = make_engagement(self.org)
        self.auth(self.consultant)
        response = self.client.post(
            "/api/reports/reports/",
            {
                "organisation": str(self.org.uuid),
                "engagement": str(engagement.uuid),
                "title": "Q1 Risk Review",
                "report_type": "risk_assessment",
                "summary": "Findings for the quarter.",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        report = Report.objects.get(title="Q1 Risk Review")
        self.assertEqual(report.authored_by, self.consultant)
        self.assertEqual(report.engagement, engagement)
        self.assertEqual(report.status, "draft")


class ConsultationAndLeadWrites(APITestBase):
    def test_staff_schedule_a_consultation_for_a_client(self):
        self.auth(self.consultant)
        response = self.client.post(
            "/api/crm/consultations/",
            {
                "organisation": str(self.org.uuid),
                "consultant": str(self.consultant.uuid),
                "subject": "Scoping call",
                "agenda": "Walk through the risk register.",
                "scheduled_for": "2027-01-15T10:00:00Z",
                "duration_minutes": 45,
                "status": "scheduled",
                "internal_notes": "Budget unclear.",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        consultation = Consultation.objects.get(subject="Scoping call")
        self.assertEqual(consultation.consultant, self.consultant)
        self.assertEqual(consultation.status, "scheduled")
        self.assertEqual(consultation.requested_by, self.consultant)

    def test_staff_create_a_lead_and_assign_an_owner(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/crm/leads/",
            {
                "contact_name": "R Mehta",
                "contact_email": "r.mehta@example.test",
                "company_name": "Mehta Textiles",
                "organisation": str(self.org.uuid),
                "owner": str(self.consultant.uuid),
                "message": "Needs a fire safety audit.",
                "source": "referral",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["owner_name"], self.consultant.full_name)


class UserAdministration(APITestBase):
    """The console's Users screen; previously only Django admin could do this."""

    def test_a_manager_creates_a_client_contact(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/auth/users/",
            {
                "email": "New.Contact@acme.test",
                "full_name": "New Contact",
                "job_title": "Risk Head",
                "role": UserRole.CLIENT,
                "organisation": str(self.org.uuid),
                "password": PASSWORD,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        created = User.objects.get(full_name="New Contact")
        self.assertEqual(created.organisation, self.org)
        self.assertTrue(created.check_password(PASSWORD))
        self.assertFalse(created.is_staff)
        self.assertNotIn("password", response.data)

    def test_a_client_account_must_have_an_organisation(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/auth/users/",
            {
                "email": "orphan@acme.test",
                "full_name": "Orphan",
                "role": UserRole.CLIENT,
                "password": PASSWORD,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(email="orphan@acme.test").exists())

    def test_an_ora_account_must_not_have_an_organisation(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/auth/users/",
            {
                "email": "staffer@ora.test",
                "full_name": "Staffer",
                "role": UserRole.CONSULTANT,
                "organisation": str(self.org.uuid),
                "password": PASSWORD,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_a_duplicate_email_is_rejected(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/auth/users/",
            {
                "email": self.client_user.email.upper(),
                "full_name": "Impostor",
                "role": UserRole.CLIENT,
                "organisation": str(self.org.uuid),
                "password": PASSWORD,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_a_weak_password_is_rejected(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/auth/users/",
            {
                "email": "weak@acme.test",
                "full_name": "Weak",
                "role": UserRole.CLIENT,
                "organisation": str(self.org.uuid),
                "password": "password",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_editing_without_a_password_leaves_the_password_alone(self):
        self.auth(self.manager)
        response = self.client.patch(
            f"/api/auth/users/{self.client_user.uuid}/",
            {"job_title": "Chief Risk Officer"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.client_user.refresh_from_db()
        self.assertEqual(self.client_user.job_title, "Chief Risk Officer")
        self.assertTrue(self.client_user.check_password(PASSWORD))

    def test_a_manager_resets_a_password(self):
        self.auth(self.manager)
        response = self.client.patch(
            f"/api/auth/users/{self.client_user.uuid}/",
            {"password": "ReplacedPhrase!2027"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.client_user.refresh_from_db()
        self.assertTrue(self.client_user.check_password("ReplacedPhrase!2027"))

    def test_deleting_deactivates_rather_than_destroys(self):
        """Users are referenced by audit trails, so the row has to survive."""
        self.auth(self.manager)
        response = self.client.delete(f"/api/auth/users/{self.client_user.uuid}/")
        self.assertEqual(response.status_code, 204)
        self.client_user.refresh_from_db()
        self.assertFalse(self.client_user.is_active)

    def test_a_manager_cannot_deactivate_themselves(self):
        self.auth(self.manager)
        response = self.client.delete(f"/api/auth/users/{self.manager.uuid}/")
        self.assertEqual(response.status_code, 400)
        self.manager.refresh_from_db()
        self.assertTrue(self.manager.is_active)

    def test_a_consultant_cannot_create_accounts(self):
        self.auth(self.consultant)
        response = self.client.post(
            "/api/auth/users/",
            {
                "email": "escalation@ora.test",
                "full_name": "Escalation",
                "role": UserRole.MANAGER,
                "password": PASSWORD,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.assertFalse(User.objects.filter(email="escalation@ora.test").exists())

    def test_a_client_cannot_create_accounts(self):
        self.auth(self.client_user)
        response = self.client.post(
            "/api/auth/users/",
            {
                "email": "selfserve@acme.test",
                "full_name": "Self Serve",
                "role": UserRole.CLIENT,
                "organisation": str(self.org.uuid),
                "password": PASSWORD,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_a_manager_sees_deactivated_accounts(self):
        self.client_user.is_active = False
        self.client_user.save(update_fields=["is_active"])
        self.auth(self.manager)
        emails = {row["email"] for row in self.client.get("/api/auth/users/").data["results"]}
        self.assertIn(self.client_user.email, emails)

    def test_a_client_does_not_see_other_organisations(self):
        self.auth(self.client_user)
        emails = {row["email"] for row in self.client.get("/api/auth/users/").data["results"]}
        self.assertIn(self.client_user.email, emails)
        self.assertNotIn(self.other_client.email, emails)
        self.assertNotIn(self.manager.email, emails)


class OrganisationAdministration(APITestBase):
    def test_a_manager_creates_an_organisation(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/auth/organisations/",
            {
                "name": "Sunrise Pharma",
                "legal_name": "Sunrise Pharma Pvt Ltd",
                "organisation_type": "corporate",
                "industry": "Pharmaceuticals",
                "city": "Pune",
                "state": "Maharashtra",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)

    def test_a_client_cannot_create_an_organisation(self):
        self.auth(self.client_user)
        response = self.client.post(
            "/api/auth/organisations/", {"name": "Shell Co"}, format="json"
        )
        self.assertEqual(response.status_code, 403)


class ProposalEditing(APITestBase):
    def test_staff_edit_the_deliverables_list(self):
        proposal = make_proposal(self.org, status="draft")
        self.auth(self.manager)
        response = self.client.patch(
            f"/api/delivery/proposals/{proposal.uuid}/",
            {"deliverables": ["Register", "Heat map", "Board memo"]},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        proposal.refresh_from_db()
        self.assertEqual(proposal.deliverables, ["Register", "Heat map", "Board memo"])

    def test_the_reference_is_assigned_by_the_server(self):
        self.auth(self.manager)
        response = self.client.post(
            "/api/delivery/proposals/",
            {
                "organisation": str(self.org.uuid),
                "title": "Reference check",
                "scope_summary": "x",
                "reference": "PRP-HACKED",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotEqual(response.data["reference"], "PRP-HACKED")


class ProtectedDeletesAnswerClearly(APITestBase):
    """PROTECT must read as "something still points at this", not a 500.

    Organisation.members and Service.practice_area are PROTECT, so these two
    deletes fail at the database. The console needs the reason, not a blank
    server error.
    """

    def test_an_organisation_with_members_cannot_be_deleted(self):
        self.auth(self.manager)
        response = self.client.delete(f"/api/auth/organisations/{self.org.uuid}/")
        self.assertEqual(response.status_code, 409)
        self.assertIn("still referenced", response.data["detail"])
        self.assertIn(self.client_user.email, response.data["detail"])
        self.assertTrue(type(self.org).objects.filter(pk=self.org.pk).exists())

    def test_a_practice_area_with_services_cannot_be_deleted(self):
        area = make_practice_area()
        make_service(area)
        self.auth(self.manager)
        response = self.client.delete(f"/api/catalog/practice-areas/{area.slug}/")
        self.assertEqual(response.status_code, 409)
        self.assertIn("still referenced", response.data["detail"])
        self.assertTrue(PracticeArea.objects.filter(pk=area.pk).exists())

    def test_an_empty_practice_area_is_deletable(self):
        area = make_practice_area(code="09", name="Nothing attached")
        self.auth(self.manager)
        response = self.client.delete(f"/api/catalog/practice-areas/{area.slug}/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(PracticeArea.objects.filter(pk=area.pk).exists())
