from django.urls import include, path

urlpatterns = [
    path("auth/", include("apps.accounts.urls")),
    path("catalog/", include("apps.catalog.urls")),
    path("crm/", include("apps.crm.urls")),
    path("delivery/", include("apps.delivery.urls")),
    path("reports/", include("apps.reports.urls")),
    path("marketing/", include("apps.partners.urls")),
]
