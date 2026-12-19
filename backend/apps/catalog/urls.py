from rest_framework.routers import DefaultRouter

from .views import PracticeAreaViewSet, ServiceMilestoneViewSet, ServiceViewSet

router = DefaultRouter()
router.register("practice-areas", PracticeAreaViewSet, basename="practice-area")
router.register("services", ServiceViewSet, basename="service")
router.register("service-milestones", ServiceMilestoneViewSet, basename="service-milestone")

urlpatterns = router.urls
