from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ReportShareLinkViewSet, ReportViewSet, SharedReportView

router = DefaultRouter()
router.register("reports", ReportViewSet, basename="report")
router.register("share-links", ReportShareLinkViewSet, basename="share-link")

urlpatterns = [
    path("shared/<str:token>/", SharedReportView.as_view(), name="shared-report"),
    path("", include(router.urls)),
]
