"""The upload path: Zata configuration, and that a file survives a round trip."""
import shutil
import tempfile
from io import BytesIO, StringIO
from pathlib import Path

from django.core.files.storage import storages
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import SimpleTestCase, override_settings

from apps.common.storage import zata_client_config, zata_storage
from apps.common.testing import APITestBase, make_report
from apps.reports.models import Report, ReportStatus


def fake_config(**values):
    """Stand in for python-decouple's config, reading from `values`."""
    missing = object()

    def get(name, default=missing, cast=None):
        if name in values:
            return cast(values[name]) if cast else values[name]
        if default is missing:
            raise KeyError(name)
        return default

    return get


class ZataConfiguration(SimpleTestCase):
    """These assertions are about security, not style.

    A public bucket or a long-lived URL would let a client document leak to
    anyone who was ever sent a link, so the defaults are pinned here.
    """

    def setUp(self):
        self.options = zata_storage(
            fake_config(
                ZATA_BUCKET="ora-documents",
                ZATA_ACCESS_KEY_ID="key",
                ZATA_SECRET_ACCESS_KEY="secret",
            )
        )["OPTIONS"]

    def test_it_targets_zata_by_default(self):
        self.assertEqual(self.options["endpoint_url"], "https://idr01.zata.ai")
        self.assertEqual(self.options["bucket_name"], "ora-documents")

    def test_the_client_speaks_the_dialect_zata_accepts(self):
        config = self.options["client_config"]
        self.assertEqual(config.signature_version, "s3v4")
        self.assertEqual(config.s3["addressing_style"], "path")

    def test_uploads_are_not_sent_as_checksummed_chunks(self):
        """boto3's default breaks every PUT against Zata.

        From boto3 1.36 "when_supported" wraps an upload in an aws-chunked
        stream with a trailing checksum, which Zata answers with
        XAmzContentSHA256Mismatch while every other operation keeps working.
        Verified against a real bucket; the failure is silent until a file
        is actually uploaded, so it is pinned here.
        """
        self.assertEqual(
            self.options["client_config"].request_checksum_calculation,
            "when_required",
        )

    def test_the_two_config_homes_do_not_disagree(self):
        """django-storages ignores these once client_config is given.

        Leaving them in OPTIONS would read as if they were in force while
        the Config silently decided otherwise.
        """
        self.assertNotIn("addressing_style", self.options)
        self.assertNotIn("signature_version", self.options)

    def test_only_the_request_side_was_relaxed(self):
        """Unset means botocore's default, which still verifies downloads.

        The upload workaround should not quietly turn off response checking
        as well.
        """
        self.assertIsNone(zata_client_config().response_checksum_validation)

    def test_objects_are_not_made_public(self):
        self.assertIsNone(self.options["default_acl"])

    def test_downloads_are_signed_and_short_lived(self):
        self.assertTrue(self.options["querystring_auth"])
        self.assertLessEqual(self.options["querystring_expire"], 900)

    def test_an_upload_never_overwrites_an_existing_document(self):
        self.assertFalse(self.options["file_overwrite"])

    def test_the_endpoint_region_and_prefix_are_configurable(self):
        options = zata_storage(
            fake_config(
                ZATA_BUCKET="b",
                ZATA_ACCESS_KEY_ID="k",
                ZATA_SECRET_ACCESS_KEY="s",
                ZATA_ENDPOINT_URL="https://bom01.zata.ai",
                ZATA_REGION="bom01",
                ZATA_PREFIX="prod",
                ZATA_URL_EXPIRY_SECONDS="60",
            )
        )["OPTIONS"]
        self.assertEqual(options["endpoint_url"], "https://bom01.zata.ai")
        self.assertEqual(options["region_name"], "bom01")
        self.assertEqual(options["location"], "prod")
        self.assertEqual(options["querystring_expire"], 60)

    def test_credentials_are_required_rather_than_defaulted(self):
        """A missing key must fail loudly at boot, not upload anonymously."""
        with self.assertRaises(KeyError):
            zata_storage(fake_config(ZATA_BUCKET="b"))

    def test_the_test_suite_itself_uses_local_storage(self):
        """Tests must never reach for the network or a real bucket."""
        self.assertEqual(
            storages["default"].__class__.__module__.split(".")[0], "django"
        )


class ReportUploadRoundTrip(APITestBase):
    """Whatever the backend, the console's multipart upload has to work."""

    def test_a_manager_uploads_a_document_then_publishes(self):
        report = make_report(self.org, status=ReportStatus.DRAFT, title="Needs a file")
        self.auth(self.manager)

        document = BytesIO(b"%PDF-1.4 pretend report")
        document.name = "q1-risk-review.pdf"
        response = self.client.patch(
            f"/api/reports/reports/{report.uuid}/",
            {"document": document},
            format="multipart",
        )
        self.assertEqual(response.status_code, 200, response.data)

        report.refresh_from_db()
        self.assertTrue(report.document)
        self.assertIn("q1-risk-review", report.document.name)

        published = self.client.post(f"/api/reports/reports/{report.uuid}/publish/")
        self.assertEqual(published.status_code, 200, published.data)
        report.refresh_from_db()
        self.assertEqual(report.status, ReportStatus.PUBLISHED)

        # The serializer hands the console a URL it can link to directly.
        self.assertTrue(published.data["document"])
        report.document.delete(save=False)

    def test_publishing_without_a_document_is_refused(self):
        report = make_report(self.org, status=ReportStatus.DRAFT, title="Empty")
        self.auth(self.manager)
        response = self.client.post(f"/api/reports/reports/{report.uuid}/publish/")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Report.objects.get(pk=report.pk).status, ReportStatus.DRAFT)


@override_settings(STORAGES={
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
})
class UploadsDoNotTouchTheFilesystem(APITestBase):
    """Proves the upload path is storage-agnostic, as swapping in Zata needs."""

    def test_a_proposal_document_uploads_to_whatever_storage_is_configured(self):
        self.auth(self.manager)
        document = BytesIO(b"%PDF-1.4 pretend proposal")
        document.name = "proposal.pdf"
        response = self.client.post(
            "/api/delivery/proposals/",
            {
                "organisation": str(self.org.uuid),
                "title": "With a document",
                "scope_summary": "Scope.",
                "document": document,
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertIn("proposal", response.data["document"])


class MigrateUploadsCommand(APITestBase):
    """The one-off cutover from local disk to Zata."""

    def setUp(self):
        super().setUp()
        self.media = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.media, True)

        self.report = make_report(self.org, status=ReportStatus.DRAFT)
        self.key = f"organisations/{self.org.uuid}/reports/cutover.pdf"
        on_disk = self.media / self.key
        on_disk.parent.mkdir(parents=True, exist_ok=True)
        on_disk.write_bytes(b"%PDF-1.4 on disk")
        Report.objects.filter(pk=self.report.pk).update(document=self.key)

    def run_command(self, **kwargs):
        out = StringIO()
        call_command("migrate_uploads", media_root=str(self.media), stdout=out, stderr=StringIO(), **kwargs)
        return out.getvalue()

    def test_it_refuses_to_run_against_local_storage(self):
        """Without Zata configured the command would copy a file onto itself."""
        with self.assertRaises(CommandError):
            self.run_command()

    @override_settings(STORAGES={
        "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    })
    def test_it_copies_a_document_to_the_configured_storage(self):
        output = self.run_command()
        self.assertIn("copied 1", output)
        target = storages["default"]
        self.assertTrue(target.exists(self.key))
        with target.open(self.key) as handle:
            self.assertEqual(handle.read(), b"%PDF-1.4 on disk")

    @override_settings(STORAGES={
        "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    })
    def test_a_dry_run_writes_nothing(self):
        output = self.run_command(dry_run=True)
        self.assertIn("would copy 1", output)
        self.assertFalse(storages["default"].exists(self.key))

    @override_settings(STORAGES={
        "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    })
    def test_running_it_twice_does_not_duplicate(self):
        self.run_command()
        output = self.run_command()
        self.assertIn("already present 1", output)
        self.assertIn("copied 0", output)
