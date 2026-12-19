"""Accounts: registration, role properties, JWT claims and directory scoping."""
from apps.accounts.models import Organisation, User, UserRole
from apps.common.testing import APITestBase, PASSWORD, make_client_user


class UserModelTests(APITestBase):
    def test_email_is_normalised_to_lowercase(self):
        user = User.objects.create_user(
            email="  MixedCase@Example.COM ", password=PASSWORD, full_name="Case Test"
        )
        self.assertEqual(user.email, "mixedcase@example.com")

    def test_email_must_be_unique(self):
        with self.assertRaises(Exception):
            User.objects.create_user(
                email="client@acme.test", password=PASSWORD, full_name="Duplicate"
            )

    def test_role_properties(self):
        self.assertTrue(self.client_user.is_client)
        self.assertFalse(self.client_user.is_ora_staff)

        self.assertTrue(self.consultant.is_ora_staff)
        self.assertFalse(self.consultant.is_ora_manager)

        self.assertTrue(self.manager.is_ora_staff)
        self.assertTrue(self.manager.is_ora_manager)

    def test_superuser_is_an_ora_admin(self):
        admin = User.objects.create_superuser(
            email="root@ora.test", password=PASSWORD, full_name="Root"
        )
        self.assertEqual(admin.role, UserRole.ADMIN)
        self.assertTrue(admin.is_ora_manager)
        self.assertTrue(admin.is_staff)

    def test_a_user_requires_an_email(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(email="", password=PASSWORD, full_name="No Email")


class RegistrationTests(APITestBase):
    url = "/api/auth/register/"

    def payload(self, **overrides):
        data = {
            "email": "new@startup.test",
            "password": "AVeryGoodPassphrase!7",
            "full_name": "New Contact",
            "organisation_name": "Startup Pvt Ltd",
            "organisation_type": "sme",
            "city": "Pune",
        }
        data.update(overrides)
        return data

    def test_registration_creates_the_organisation_and_primary_contact(self):
        response = self.client.post(self.url, self.payload(), format="json")
        self.assertEqual(response.status_code, 201)

        user = User.objects.get(email="new@startup.test")
        self.assertEqual(user.role, UserRole.CLIENT)
        self.assertTrue(user.is_primary_contact)
        self.assertEqual(user.organisation.name, "Startup Pvt Ltd")
        self.assertEqual(user.organisation.city, "Pune")

    def test_registration_never_grants_staff_access(self):
        self.client.post(self.url, self.payload(), format="json")
        user = User.objects.get(email="new@startup.test")
        self.assertFalse(user.is_ora_staff)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_a_role_supplied_by_the_caller_is_ignored(self):
        self.client.post(self.url, self.payload(role="admin"), format="json")
        self.assertEqual(User.objects.get(email="new@startup.test").role, UserRole.CLIENT)

    def test_a_duplicate_email_is_rejected(self):
        response = self.client.post(
            self.url, self.payload(email="client@acme.test"), format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_a_weak_password_is_rejected(self):
        response = self.client.post(self.url, self.payload(password="short"), format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(email="new@startup.test").exists())

    def test_a_failed_registration_leaves_no_orphan_organisation(self):
        before = Organisation.objects.count()
        self.client.post(self.url, self.payload(password="123"), format="json")
        self.assertEqual(Organisation.objects.count(), before)


class AuthenticationTests(APITestBase):
    def test_login_returns_tokens_and_the_user(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "client@acme.test", "password": PASSWORD}, format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "client@acme.test")
        self.assertEqual(response.data["user"]["organisation"]["name"], "Acme Industries")

    def test_login_with_a_bad_password_fails(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "client@acme.test", "password": "wrong-password"}, format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_an_inactive_user_cannot_log_in(self):
        self.client_user.is_active = False
        self.client_user.save()
        response = self.client.post(
            "/api/auth/login/",
            {"email": "client@acme.test", "password": PASSWORD}, format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_me_requires_authentication(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_me_returns_the_caller(self):
        self.auth(self.client_user)
        data = self.client.get("/api/auth/me/").data
        self.assertEqual(data["email"], "client@acme.test")
        self.assertFalse(data["is_ora_staff"])

    def test_role_cannot_be_changed_through_the_profile_endpoint(self):
        self.auth(self.client_user)
        self.client.patch("/api/auth/me/", {"role": "admin"}, format="json")
        self.client_user.refresh_from_db()
        self.assertEqual(self.client_user.role, UserRole.CLIENT)


class PasswordChangeTests(APITestBase):
    url = "/api/auth/password/change/"

    def test_a_user_can_change_their_password(self):
        self.auth(self.client_user)
        response = self.client.post(
            self.url,
            {"current_password": PASSWORD, "new_password": "BrandNewPassphrase!8"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.client_user.refresh_from_db()
        self.assertTrue(self.client_user.check_password("BrandNewPassphrase!8"))

    def test_the_current_password_must_be_correct(self):
        self.auth(self.client_user)
        response = self.client.post(
            self.url,
            {"current_password": "wrong", "new_password": "BrandNewPassphrase!8"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.client_user.refresh_from_db()
        self.assertTrue(self.client_user.check_password(PASSWORD))

    def test_the_new_password_must_be_strong(self):
        self.auth(self.client_user)
        response = self.client.post(
            self.url, {"current_password": PASSWORD, "new_password": "12345"}, format="json"
        )
        self.assertEqual(response.status_code, 400)


class OrganisationScopingTests(APITestBase):
    def test_a_client_sees_only_their_own_organisation(self):
        self.auth(self.client_user)
        response = self.client.get("/api/auth/organisations/")
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["name"], "Acme Industries")

    def test_staff_see_every_organisation(self):
        self.auth(self.consultant)
        self.assertEqual(self.client.get("/api/auth/organisations/").data["count"], 2)

    def test_a_client_cannot_create_an_organisation(self):
        self.auth(self.client_user)
        response = self.client.post(
            "/api/auth/organisations/", {"name": "Shell Co"}, format="json"
        )
        self.assertEqual(response.status_code, 403)

    def test_the_user_directory_is_scoped_to_the_callers_organisation(self):
        make_client_user(self.org, "colleague@acme.test", full_name="Colleague")
        self.auth(self.client_user)
        emails = {u["email"] for u in self.client.get("/api/auth/users/").data["results"]}
        self.assertEqual(emails, {"client@acme.test", "colleague@acme.test"})
        self.assertNotIn("client@rival.test", emails)
        self.assertNotIn("consultant@ora.test", emails)
