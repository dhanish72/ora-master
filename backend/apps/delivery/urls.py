from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ClientDashboardView,
    ContractViewSet,
    EngagementMilestoneViewSet,
    EngagementViewSet,
    InvoiceViewSet,
    OperationsOverviewView,
    ProposalViewSet,
)

router = DefaultRouter()
router.register("proposals", ProposalViewSet, basename="proposal")
router.register("contracts", ContractViewSet, basename="contract")
router.register("engagements", EngagementViewSet, basename="engagement")
router.register("milestones", EngagementMilestoneViewSet, basename="milestone")
router.register("invoices", InvoiceViewSet, basename="invoice")

urlpatterns = [
    path("overview/", OperationsOverviewView.as_view(), name="operations-overview"),
    path("dashboard/", ClientDashboardView.as_view(), name="client-dashboard"),
    path("", include(router.urls)),
]
