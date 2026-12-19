from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView, TokenVerifyView

from .views import (
    CurrentUserView,
    ORATokenObtainPairView,
    OrganisationViewSet,
    PasswordChangeView,
    RegistrationView,
    TeamMemberViewSet,
)

router = DefaultRouter()
router.register("organisations", OrganisationViewSet, basename="organisation")
router.register("users", TeamMemberViewSet, basename="user")

urlpatterns = [
    path("register/", RegistrationView.as_view(), name="register"),
    path("login/", ORATokenObtainPairView.as_view(), name="login"),
    path("refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("verify/", TokenVerifyView.as_view(), name="token-verify"),
    path("me/", CurrentUserView.as_view(), name="current-user"),
    path("password/change/", PasswordChangeView.as_view(), name="password-change"),
    path("", include(router.urls)),
]
