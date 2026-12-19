from django.contrib import admin

from .models import Partner


@admin.register(Partner)
class PartnerAdmin(admin.ModelAdmin):
    list_display = ("name", "partner_type", "display_order", "is_active")
    list_filter = ("partner_type", "is_active")
    search_fields = ("name", "blurb")
    prepopulated_fields = {"slug": ("name",)}
