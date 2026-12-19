from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.forms import AdminPasswordChangeForm, UserChangeForm, UserCreationForm

from .models import Organisation, User


@admin.register(Organisation)
class OrganisationAdmin(admin.ModelAdmin):
    list_display = ("name", "organisation_type", "industry", "city", "relationship_manager", "is_active")
    list_filter = ("organisation_type", "is_active", "state")
    search_fields = ("name", "legal_name", "industry", "gstin")
    autocomplete_fields = ("relationship_manager",)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    add_form = UserCreationForm
    form = UserChangeForm
    change_password_form = AdminPasswordChangeForm
    model = User
    ordering = ("full_name",)
    list_display = ("full_name", "email", "role", "organisation", "is_active", "is_staff")
    list_filter = ("role", "is_active", "is_staff", "is_email_verified")
    search_fields = ("full_name", "email")
    autocomplete_fields = ("organisation",)
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Profile", {"fields": ("full_name", "job_title", "phone")}),
        ("Role & organisation", {
            "fields": ("role", "organisation", "is_primary_contact", "is_email_verified")
        }),
        ("Permissions", {
            "fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")
        }),
        ("Dates", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "full_name", "role", "organisation", "password1", "password2"),
        }),
    )
