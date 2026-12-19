from django.contrib import admin

from .models import Report, ReportShareLink


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("reference", "title", "organisation", "report_type", "version", "status", "published_at")
    list_filter = ("status", "report_type")
    search_fields = ("reference", "title", "summary")
    autocomplete_fields = ("organisation", "engagement", "authored_by")
    readonly_fields = ("reference", "published_at", "download_count")


@admin.register(ReportShareLink)
class ReportShareLinkAdmin(admin.ModelAdmin):
    list_display = ("report", "label", "expires_at", "view_count", "max_views", "is_revoked")
    list_filter = ("is_revoked",)
    search_fields = ("label", "report__title")
    readonly_fields = ("token", "view_count", "last_viewed_at")
