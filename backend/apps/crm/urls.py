from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ConsultationViewSet, LeadViewSet, PublicEnquiryView

router = DefaultRouter()
router.register("leads", LeadViewSet, basename="lead")
router.register("consultations", ConsultationViewSet, basename="consultation")

urlpatterns = [
    path("enquiries/", PublicEnquiryView.as_view(), name="public-enquiry"),
    path("", include(router.urls)),
]
