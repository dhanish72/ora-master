"""CRM: the public enquiry form, the internal lead pipeline, and consultations."""
from django.core import mail
from django.test import override_settings

from apps.common.testing import APITestBase, make_practice_area, make_service
from apps.crm.models import Consultation, ConsultationStatus, Lead, LeadSource, LeadStatus


class PublicEnquiryTests(APITestBase):
    url = "/api/crm/enquiries/"

    def payload(self, **overrides):
        data = {
            "contact_name": "Priya Nair",
            "contact_email": "priya@example.test",
            "company_name": "Nair Logistics",
            "message": "We need an enterprise risk assessment.",
        }
        data.update(overrides)
        return data

    def test_anyone_can_submit_an_enquiry(self):
        self.logout()
        response = self.client.post(self.url, self.payload(), format="json")
        self.assertEqual(response.status_code, 201)

        lead = Lead.objects.get(contact_email="priya@example.test")
        self.assertEqual(lead.status, LeadStatus.NEW)
        self.assertEqual(lead.source, LeadSource.WEBSITE)

    def test_the_response_does_not_echo_the_record_back(self):
        self.logout()
        response = self.client.post(self.url, self.payload(), format="json")
        self.assertEqual(set(response.data.keys()), {"detail"})

    def test_name_email_and_message_are_required(self):
        self.logout()
        response = self.client.post(self.url, {"contact_name": "Only a name"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("contact_email", response.data)

    def test_a_malformed_email_is_rejected(self):
        self.logout()
        response = self.client.post(
            self.url, self.payload(contact_email="not-an-email"), format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_an_enquiry_may_reference_a_published_practice_area(self):
        area = make_practice_area()
        self.logout()
        response = self.client.post(
            self.url, self.payload(practice_area_slug=area.slug), format="json"
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Lead.objects.get().practice_area, area)

    def test_an_enquiry_cannot_reference_an_unpublished_service(self):
        area = make_practice_area()
        hidden = make_service(area, "Hidden", is_published=False)
        self.logout()
        response = self.client.post(
            self.url, self.payload(service_slug=hidden.slug), format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_the_caller_cannot_set_status_or_internal_notes(self):
        self.logout()
        self.client.post(
            self.url,
            self.payload(status=LeadStatus.WON, internal_notes="injected"),
            format="json",
        )
        lead = Lead.objects.get()
        self.assertEqual(lead.status, LeadStatus.NEW)
        self.assertEqual(lead.internal_notes, "")

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_an_enquiry_notifies_ora(self):
        self.logout()
        self.client.post(self.url, self.payload(), format="json")
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("Nair Logistics", mail.outbox[0].subject)

    def test_the_endpoint_is_write_only(self):
        self.logout()
        self.assertEqual(self.client.get(self.url).status_code, 405)


class LeadPipelineTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.lead = Lead.objects.create(
            contact_name="Priya Nair",
            contact_email="priya@example.test",
            company_name="Nair Logistics",
            internal_notes="Budget looks thin.",
        )

    def test_anonymous_cannot_read_leads(self):
        self.logout()
        self.assertEqual(self.client.get("/api/crm/leads/").status_code, 401)

    def test_a_client_cannot_read_leads(self):
        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/crm/leads/").status_code, 403)

    def test_a_client_cannot_read_a_single_lead(self):
        self.auth(self.client_user)
        self.assertEqual(
            self.client.get(f"/api/crm/leads/{self.lead.uuid}/").status_code, 403
        )

    def test_staff_can_read_and_advance_a_lead(self):
        self.auth(self.consultant)
        self.assertEqual(self.client.get("/api/crm/leads/").data["count"], 1)

        response = self.client.patch(
            f"/api/crm/leads/{self.lead.uuid}/",
            {"status": LeadStatus.QUALIFIED}, format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.lead.refresh_from_db()
        self.assertEqual(self.lead.status, LeadStatus.QUALIFIED)

    def test_staff_can_filter_by_status(self):
        Lead.objects.create(
            contact_name="Won Lead", contact_email="won@example.test", status=LeadStatus.WON
        )
        self.auth(self.consultant)
        response = self.client.get("/api/crm/leads/", {"status": LeadStatus.WON})
        self.assertEqual(response.data["count"], 1)


class ConsultationTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.mine = Consultation.objects.create(
            organisation=self.org, subject="Ours", internal_notes="Client seems unsure."
        )
        self.theirs = Consultation.objects.create(
            organisation=self.other_org, subject="Theirs"
        )

    def test_a_client_sees_only_their_own_consultations(self):
        self.auth(self.client_user)
        subjects = [c["subject"] for c in self.client.get("/api/crm/consultations/").data["results"]]
        self.assertEqual(subjects, ["Ours"])

    def test_a_client_never_receives_internal_notes(self):
        self.auth(self.client_user)
        data = self.client.get(f"/api/crm/consultations/{self.mine.uuid}/").data
        self.assertNotIn("internal_notes", data)

    def test_staff_do_receive_internal_notes(self):
        self.auth(self.consultant)
        data = self.client.get(f"/api/crm/consultations/{self.mine.uuid}/").data
        self.assertEqual(data["internal_notes"], "Client seems unsure.")

    def test_a_client_request_is_pinned_to_their_own_organisation(self):
        self.auth(self.client_user)
        response = self.client.post(
            "/api/crm/consultations/",
            {"organisation": str(self.other_org.uuid), "subject": "Injected", "agenda": "x"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        created = Consultation.objects.get(subject="Injected")
        self.assertEqual(created.organisation, self.org)
        self.assertEqual(created.status, ConsultationStatus.REQUESTED)
        self.assertEqual(created.requested_by, self.client_user)

    def test_a_client_cannot_edit_a_scheduled_consultation(self):
        self.mine.status = ConsultationStatus.SCHEDULED
        self.mine.save()
        self.auth(self.client_user)
        response = self.client.patch(
            f"/api/crm/consultations/{self.mine.uuid}/", {"subject": "Changed"}, format="json"
        )
        self.assertEqual(response.status_code, 403)
        self.mine.refresh_from_db()
        self.assertEqual(self.mine.subject, "Ours")

    def test_a_client_may_edit_a_request_not_yet_scheduled(self):
        self.auth(self.client_user)
        response = self.client.patch(
            f"/api/crm/consultations/{self.mine.uuid}/", {"subject": "Revised"}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.mine.refresh_from_db()
        self.assertEqual(self.mine.subject, "Revised")

    def test_a_client_cannot_reach_another_organisations_consultation(self):
        self.auth(self.client_user)
        self.assertEqual(
            self.client.get(f"/api/crm/consultations/{self.theirs.uuid}/").status_code, 404
        )
