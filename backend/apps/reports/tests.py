"""Reports: publication gating and the token-gated share link."""
from datetime import timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone

from apps.common.testing import APITestBase, make_engagement, make_report
from apps.reports.models import Report, ReportShareLink, ReportStatus


def a_pdf(name="report.pdf"):
    return SimpleUploadedFile(name, b"%PDF-1.4 fake", content_type="application/pdf")


class ReportVisibilityTests(APITestBase):
    def test_client_sees_only_published_reports(self):
        make_report(self.org, status=ReportStatus.PUBLISHED, title="Final")
        make_report(self.org, status=ReportStatus.DRAFT, title="Draft")
        make_report(self.org, status=ReportStatus.IN_REVIEW, title="In review")

        self.auth(self.client_user)
        titles = [r["title"] for r in self.client.get("/api/reports/reports/").data["results"]]
        self.assertEqual(titles, ["Final"])

    def test_client_cannot_retrieve_a_draft_directly(self):
        draft = make_report(self.org, status=ReportStatus.DRAFT)
        self.auth(self.client_user)
        self.assertEqual(
            self.client.get(f"/api/reports/reports/{draft.uuid}/").status_code, 404
        )

    def test_client_cannot_see_another_organisations_published_report(self):
        theirs = make_report(self.other_org, title="Theirs")
        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/reports/reports/").data["count"], 0)
        self.assertEqual(
            self.client.get(f"/api/reports/reports/{theirs.uuid}/").status_code, 404
        )

    def test_staff_see_drafts(self):
        make_report(self.org, status=ReportStatus.DRAFT)
        self.auth(self.consultant)
        self.assertEqual(self.client.get("/api/reports/reports/").data["count"], 1)

    def test_client_cannot_create_or_delete_a_report(self):
        self.auth(self.client_user)
        created = self.client.post(
            "/api/reports/reports/",
            {"organisation": str(self.org.uuid), "title": "Mine"}, format="json",
        )
        self.assertEqual(created.status_code, 403)

        existing = make_report(self.org)
        self.assertEqual(
            self.client.delete(f"/api/reports/reports/{existing.uuid}/").status_code, 403
        )


class PublishTests(APITestBase):
    def test_publishing_requires_a_document(self):
        report = make_report(self.org, status=ReportStatus.DRAFT)
        self.auth(self.manager)
        response = self.client.post(f"/api/reports/reports/{report.uuid}/publish/")
        self.assertEqual(response.status_code, 400)
        report.refresh_from_db()
        self.assertEqual(report.status, ReportStatus.DRAFT)

    def test_publishing_sets_status_and_timestamp(self):
        report = make_report(self.org, status=ReportStatus.DRAFT, document=a_pdf())
        self.auth(self.manager)
        response = self.client.post(f"/api/reports/reports/{report.uuid}/publish/")
        self.assertEqual(response.status_code, 200)
        report.refresh_from_db()
        self.assertEqual(report.status, ReportStatus.PUBLISHED)
        self.assertIsNotNone(report.published_at)

    def test_publishing_twice_is_refused(self):
        report = make_report(self.org, status=ReportStatus.DRAFT, document=a_pdf())
        self.auth(self.manager)
        self.client.post(f"/api/reports/reports/{report.uuid}/publish/")
        again = self.client.post(f"/api/reports/reports/{report.uuid}/publish/")
        self.assertEqual(again.status_code, 400)

    def test_client_cannot_publish(self):
        report = make_report(self.org, status=ReportStatus.DRAFT, document=a_pdf())
        self.auth(self.client_user)
        self.assertEqual(
            self.client.post(f"/api/reports/reports/{report.uuid}/publish/").status_code, 403
        )

    def test_publishing_makes_it_visible_to_the_client(self):
        report = make_report(self.org, status=ReportStatus.DRAFT, document=a_pdf())
        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/reports/reports/").data["count"], 0)

        self.auth(self.manager)
        self.client.post(f"/api/reports/reports/{report.uuid}/publish/")

        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/reports/reports/").data["count"], 1)


class ShareLinkCreationTests(APITestBase):
    def test_client_can_share_their_own_published_report(self):
        report = make_report(self.org)
        self.auth(self.client_user)
        response = self.client.post(
            "/api/reports/share-links/", {"report": str(report.uuid)}, format="json"
        )
        self.assertEqual(response.status_code, 201)
        self.assertIn("share_url", response.data)
        self.assertTrue(response.data["token"])

    def test_an_unpublished_report_cannot_be_shared(self):
        report = make_report(self.org, status=ReportStatus.DRAFT)
        self.auth(self.consultant)
        response = self.client.post(
            "/api/reports/share-links/", {"report": str(report.uuid)}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_client_cannot_share_another_organisations_report(self):
        theirs = make_report(self.other_org)
        self.auth(self.client_user)
        response = self.client.post(
            "/api/reports/share-links/", {"report": str(theirs.uuid)}, format="json"
        )
        # The report is outside the caller's tenant, so it is not a valid choice.
        self.assertIn(response.status_code, (400, 403))
        self.assertFalse(ReportShareLink.objects.filter(report=theirs).exists())

    def test_client_cannot_list_another_organisations_share_links(self):
        theirs = make_report(self.other_org)
        ReportShareLink.objects.create(report=theirs, label="Theirs")
        self.auth(self.client_user)
        self.assertEqual(self.client.get("/api/reports/share-links/").data["count"], 0)

    def test_tokens_are_unique_and_unguessable(self):
        report = make_report(self.org)
        a = ReportShareLink.objects.create(report=report)
        b = ReportShareLink.objects.create(report=report)
        self.assertNotEqual(a.token, b.token)
        self.assertGreaterEqual(len(a.token), 32)


class SharedReportAccessTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.report = make_report(self.org, document=a_pdf())
        self.link = ReportShareLink.objects.create(report=self.report)

    def url(self, token=None):
        return f"/api/reports/shared/{token or self.link.token}/"

    def test_a_valid_link_works_without_authentication(self):
        self.logout()
        response = self.client.get(self.url())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["title"], self.report.title)

    def test_an_unknown_token_is_not_found(self):
        self.logout()
        self.assertEqual(self.client.get(self.url("nonsense")).status_code, 404)

    def test_a_revoked_link_stops_working(self):
        self.link.is_revoked = True
        self.link.save()
        self.logout()
        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_an_expired_link_stops_working(self):
        self.link.expires_at = timezone.now() - timedelta(minutes=1)
        self.link.save()
        self.logout()
        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_a_link_stops_at_its_view_limit(self):
        self.link.max_views = 1
        self.link.save()
        self.logout()
        self.assertEqual(self.client.get(self.url()).status_code, 200)
        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_views_are_counted(self):
        self.logout()
        self.client.get(self.url())
        self.link.refresh_from_db()
        self.assertEqual(self.link.view_count, 1)
        self.assertIsNotNone(self.link.last_viewed_at)

    def test_the_shared_payload_withholds_internal_fields(self):
        self.logout()
        data = self.client.get(self.url()).data
        for leaked in ("status", "download_count", "authored_by", "engagement", "uuid"):
            self.assertNotIn(leaked, data)

    def test_revoke_action_invalidates_the_link(self):
        self.auth(self.client_user)
        response = self.client.post(f"/api/reports/share-links/{self.link.uuid}/revoke/")
        self.assertEqual(response.status_code, 200)
        self.logout()
        self.assertEqual(self.client.get(self.url()).status_code, 404)


class DownloadCountTests(APITestBase):
    def test_registering_a_download_increments_the_counter(self):
        report = make_report(self.org, document=a_pdf())
        self.auth(self.client_user)
        response = self.client.post(f"/api/reports/reports/{report.uuid}/register_download/")
        self.assertEqual(response.status_code, 204)
        report.refresh_from_db()
        self.assertEqual(report.download_count, 1)
