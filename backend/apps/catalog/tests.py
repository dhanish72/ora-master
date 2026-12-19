"""Catalog: what the public may read, and who may publish."""
from apps.catalog.models import EngagementModel, Service
from apps.common.testing import (
    APITestBase,
    make_practice_area,
    make_service,
    make_service_milestones,
)


class PublicReadTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.area = make_practice_area("01", "Risk Analysis & Assessment")
        self.hidden_area = make_practice_area(
            "09", "Unannounced Capability", is_published=False
        )
        self.published = make_service(self.area, "Enterprise Risk Assessment")
        self.draft = make_service(self.area, "Secret Offering", is_published=False)

    def test_anonymous_visitors_see_published_services_only(self):
        self.logout()
        response = self.client.get("/api/catalog/services/")
        self.assertEqual(response.status_code, 200)
        titles = [s["title"] for s in response.data["results"]]
        self.assertEqual(titles, ["Enterprise Risk Assessment"])

    def test_anonymous_visitors_cannot_retrieve_a_draft_service(self):
        self.logout()
        self.assertEqual(
            self.client.get(f"/api/catalog/services/{self.draft.slug}/").status_code, 404
        )

    def test_anonymous_visitors_see_published_practice_areas_only(self):
        self.logout()
        names = [a["name"] for a in self.client.get("/api/catalog/practice-areas/").data["results"]]
        self.assertIn("Risk Analysis & Assessment", names)
        self.assertNotIn("Unannounced Capability", names)

    def test_a_signed_in_client_still_sees_only_published_services(self):
        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/catalog/services/").data["count"], 1)

    def test_staff_see_drafts_too(self):
        self.auth(self.consultant)
        self.assertEqual(self.client.get("/api/catalog/services/").data["count"], 2)

    def test_the_service_count_excludes_drafts(self):
        self.logout()
        area = next(
            a for a in self.client.get("/api/catalog/practice-areas/").data["results"]
            if a["code"] == "01"
        )
        self.assertEqual(area["service_count"], 1)

    def test_milestones_are_included(self):
        make_service_milestones(self.published, ("Discovery", "Mapping"))
        self.logout()
        service = self.client.get(f"/api/catalog/services/{self.published.slug}/").data
        self.assertEqual([m["name"] for m in service["milestones"]], ["Discovery", "Mapping"])


class FilterTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.area_a = make_practice_area("01", "Risk Analysis & Assessment")
        self.area_b = make_practice_area("02", "Risk Management & Mitigation")
        make_service(self.area_a, "Assessment", engagement_model=EngagementModel.ONE_TIME)
        make_service(self.area_b, "Retainership", engagement_model=EngagementModel.RETAINERSHIP)

    def test_filter_by_practice_area(self):
        self.logout()
        response = self.client.get(
            "/api/catalog/services/", {"practice_area__slug": self.area_a.slug}
        )
        self.assertEqual([s["title"] for s in response.data["results"]], ["Assessment"])

    def test_filter_by_engagement_model(self):
        self.logout()
        response = self.client.get(
            "/api/catalog/services/", {"engagement_model": EngagementModel.RETAINERSHIP}
        )
        self.assertEqual([s["title"] for s in response.data["results"]], ["Retainership"])

    def test_search(self):
        self.logout()
        response = self.client.get("/api/catalog/services/", {"search": "Retainer"})
        self.assertEqual(response.data["count"], 1)


class WritePermissionTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.area = make_practice_area()
        self.service = make_service(self.area, is_published=False)

    def payload(self):
        return {
            "title": "Injected Offering",
            "summary": "Should never be created",
            "practice_area_uuid": str(self.area.uuid),
        }

    def test_anonymous_cannot_create_a_service(self):
        self.logout()
        self.assertEqual(
            self.client.post("/api/catalog/services/", self.payload(), format="json").status_code,
            401,
        )

    def test_a_client_cannot_create_a_service(self):
        self.auth(self.client_user)
        self.assertEqual(
            self.client.post("/api/catalog/services/", self.payload(), format="json").status_code,
            403,
        )

    def test_a_consultant_cannot_publish(self):
        self.auth(self.consultant)
        response = self.client.patch(
            f"/api/catalog/services/{self.service.slug}/", {"is_published": True}, format="json"
        )
        self.assertEqual(response.status_code, 403)
        self.service.refresh_from_db()
        self.assertFalse(self.service.is_published)

    def test_a_manager_can_publish(self):
        self.auth(self.manager)
        response = self.client.patch(
            f"/api/catalog/services/{self.service.slug}/", {"is_published": True}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.service.refresh_from_db()
        self.assertTrue(self.service.is_published)

    def test_a_client_cannot_delete_a_service(self):
        self.auth(self.client_user)
        self.assertEqual(
            self.client.delete(f"/api/catalog/services/{self.service.slug}/").status_code, 403
        )
        self.assertTrue(Service.objects.filter(pk=self.service.pk).exists())


class SlugTests(APITestBase):
    def test_slugs_are_generated_from_the_title(self):
        area = make_practice_area()
        service = make_service(area, "Operational SOP & Governance Framework")
        self.assertEqual(service.slug, "operational-sop-governance-framework")

    def test_an_explicit_slug_is_kept(self):
        area = make_practice_area()
        service = make_service(area, "Custom", slug="my-chosen-slug")
        self.assertEqual(service.slug, "my-chosen-slug")
