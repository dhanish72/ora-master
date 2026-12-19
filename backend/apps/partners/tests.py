"""Partners: who may read a logo, and who may change one."""
import io

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image

from apps.common.testing import APITestBase
from apps.partners.models import Partner, PartnerType

LIST = "/api/marketing/partners/"


def make_logo(name="logo.png", size=(120, 60)):
    """A real PNG, because ImageField rejects anything Pillow cannot open."""
    buffer = io.BytesIO()
    Image.new("RGB", size, (20, 30, 60)).save(buffer, format="PNG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/png")


def make_partner(name="Abundance Connect", **kwargs):
    return Partner.objects.create(name=name, **kwargs)


# Uploads in these tests go to a throwaway store, never to Zata and never to
# the working copy's media directory.
@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class PartnerReadTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.active = make_partner("Abundance Connect")
        self.retired = make_partner("Former Partner", is_active=False)

    def test_anonymous_visitors_see_active_partners(self):
        self.logout()
        response = self.client.get(LIST)
        self.assertEqual(response.status_code, 200)
        names = [row["name"] for row in response.data["results"]]
        self.assertEqual(names, ["Abundance Connect"])

    def test_anonymous_visitors_do_not_see_a_retired_partner(self):
        self.logout()
        self.assertEqual(
            self.client.get(f"{LIST}{self.retired.slug}/").status_code, 404
        )

    def test_staff_see_retired_partners_too(self):
        self.auth(self.consultant)
        names = [row["name"] for row in self.client.get(LIST).data["results"]]
        self.assertIn("Former Partner", names)

    def test_the_default_type_is_community_partner(self):
        self.logout()
        row = self.client.get(f"{LIST}{self.active.slug}/").data
        self.assertEqual(row["partner_type"], PartnerType.COMMUNITY)
        self.assertEqual(row["partner_type_display"], "Community Partner")

    def test_partners_are_ordered_by_display_order(self):
        make_partner("Zeta Foundation", display_order=1)
        self.active.display_order = 5
        self.active.save()
        self.logout()
        names = [row["name"] for row in self.client.get(LIST).data["results"]]
        self.assertEqual(names, ["Zeta Foundation", "Abundance Connect"])

    def test_the_type_filter_narrows_the_list(self):
        make_partner("Knowledge Body", partner_type=PartnerType.KNOWLEDGE)
        self.logout()
        names = [
            row["name"]
            for row in self.client.get(LIST, {"partner_type": "knowledge"}).data["results"]
        ]
        self.assertEqual(names, ["Knowledge Body"])


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class PartnerWriteTests(APITestBase):
    def test_a_manager_creates_a_partner_with_a_logo(self):
        self.auth(self.manager)
        response = self.client.post(
            LIST,
            {
                "name": "Abundance Connect",
                "partner_type": PartnerType.COMMUNITY,
                "website": "https://abundanceconnect.example",
                "blurb": "Community partner for outreach events.",
                "logo": make_logo(),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 201, response.data)
        partner = Partner.objects.get(name="Abundance Connect")
        self.assertTrue(partner.logo)
        self.assertEqual(response.data["logo_filename"], "logo.png")

    def test_the_slug_is_derived_from_the_name(self):
        self.auth(self.manager)
        self.client.post(LIST, {"name": "Abundance Connect"}, format="multipart")
        self.assertEqual(
            Partner.objects.get(name="Abundance Connect").slug, "abundance-connect"
        )

    def test_the_slug_cannot_be_set_by_the_caller(self):
        self.auth(self.manager)
        self.client.post(
            LIST, {"name": "Abundance Connect", "slug": "something-else"}, format="multipart"
        )
        self.assertEqual(
            Partner.objects.get(name="Abundance Connect").slug, "abundance-connect"
        )

    def test_the_logo_is_stored_under_the_partner_uuid(self):
        self.auth(self.manager)
        self.client.post(
            LIST, {"name": "Abundance Connect", "logo": make_logo()}, format="multipart"
        )
        partner = Partner.objects.get(name="Abundance Connect")
        self.assertTrue(
            partner.logo.name.startswith(f"partners/{partner.uuid}/"), partner.logo.name
        )

    def test_a_file_that_is_not_an_image_is_refused(self):
        self.auth(self.manager)
        response = self.client.post(
            LIST,
            {
                "name": "Abundance Connect",
                "logo": SimpleUploadedFile("logo.png", b"not a png", content_type="image/png"),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("logo", response.data)

    def test_editing_without_a_logo_keeps_the_existing_one(self):
        self.auth(self.manager)
        created = self.client.post(
            LIST, {"name": "Abundance Connect", "logo": make_logo()}, format="multipart"
        ).data
        before = Partner.objects.get(slug=created["slug"]).logo.name
        self.client.patch(
            f"{LIST}{created['slug']}/", {"blurb": "Updated line."}, format="multipart"
        )
        partner = Partner.objects.get(slug=created["slug"])
        self.assertEqual(partner.logo.name, before)
        self.assertEqual(partner.blurb, "Updated line.")

    def test_a_consultant_cannot_create_a_partner(self):
        self.auth(self.consultant)
        response = self.client.post(LIST, {"name": "Abundance Connect"}, format="multipart")
        self.assertEqual(response.status_code, 403)

    def test_a_client_cannot_create_a_partner(self):
        self.auth(self.client_user)
        self.assertEqual(
            self.client.post(LIST, {"name": "Abundance Connect"}, format="multipart").status_code,
            403,
        )

    def test_an_anonymous_visitor_cannot_create_a_partner(self):
        self.logout()
        self.assertEqual(
            self.client.post(LIST, {"name": "Abundance Connect"}, format="multipart").status_code,
            401,
        )

    def test_a_manager_deletes_a_partner(self):
        self.auth(self.manager)
        partner = make_partner("Abundance Connect")
        self.assertEqual(self.client.delete(f"{LIST}{partner.slug}/").status_code, 204)
        self.assertFalse(Partner.objects.filter(pk=partner.pk).exists())

    def test_two_partners_cannot_share_a_name(self):
        self.auth(self.manager)
        make_partner("Abundance Connect")
        response = self.client.post(LIST, {"name": "Abundance Connect"}, format="multipart")
        self.assertEqual(response.status_code, 400)
        self.assertIn("name", response.data)
