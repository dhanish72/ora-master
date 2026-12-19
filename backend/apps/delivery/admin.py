from django.contrib import admin

from .models import Contract, Engagement, EngagementMilestone, Invoice, Proposal


class EngagementMilestoneInline(admin.TabularInline):
    model = EngagementMilestone
    extra = 1
    fields = ("display_order", "name", "status", "due_date", "client_visible_note")


@admin.register(Proposal)
class ProposalAdmin(admin.ModelAdmin):
    list_display = ("reference", "title", "organisation", "status", "fee_amount", "sent_at")
    list_filter = ("status", "engagement_model")
    search_fields = ("reference", "title", "scope_summary")
    autocomplete_fields = ("organisation", "consultation", "service", "prepared_by")
    readonly_fields = ("reference", "sent_at", "responded_at")


@admin.register(Contract)
class ContractAdmin(admin.ModelAdmin):
    list_display = ("reference", "title", "organisation", "status", "contract_value", "start_date")
    list_filter = ("status",)
    search_fields = ("reference", "title")
    autocomplete_fields = ("organisation", "proposal")
    readonly_fields = ("reference",)


@admin.register(Engagement)
class EngagementAdmin(admin.ModelAdmin):
    list_display = ("reference", "title", "organisation", "status", "lead_consultant", "target_end_date")
    list_filter = ("status", "lead_consultant")
    search_fields = ("reference", "title", "summary")
    autocomplete_fields = ("organisation", "contract", "service", "lead_consultant", "team")
    readonly_fields = ("reference",)
    inlines = [EngagementMilestoneInline]


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ("reference", "organisation", "description", "amount", "status", "due_date")
    list_filter = ("status", "currency")
    search_fields = ("reference", "description")
    autocomplete_fields = ("organisation", "engagement", "contract")
    readonly_fields = ("reference",)
