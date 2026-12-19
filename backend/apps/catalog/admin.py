from django.contrib import admin

from .models import PracticeArea, Service, ServiceMilestone


class ServiceMilestoneInline(admin.TabularInline):
    model = ServiceMilestone
    extra = 1
    fields = ("display_order", "name", "description", "typical_duration_days")


@admin.register(PracticeArea)
class PracticeAreaAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "display_order", "is_published")
    list_editable = ("display_order", "is_published")
    search_fields = ("name", "summary")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("title", "practice_area", "engagement_model", "typical_timeline", "is_published")
    list_filter = ("practice_area", "engagement_model", "is_published")
    search_fields = ("title", "summary")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [ServiceMilestoneInline]
