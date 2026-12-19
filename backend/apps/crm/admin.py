from django.contrib import admin

from .models import Consultation, Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("contact_name", "company_name", "practice_area", "status", "owner", "created_at")
    list_filter = ("status", "source", "practice_area")
    search_fields = ("contact_name", "contact_email", "company_name")
    autocomplete_fields = ("organisation", "owner")


@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):
    list_display = ("subject", "organisation", "consultant", "scheduled_for", "status")
    list_filter = ("status", "consultant")
    search_fields = ("subject", "agenda")
    autocomplete_fields = ("organisation", "consultant", "requested_by", "lead")
