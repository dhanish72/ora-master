from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

# /admin/ belongs to the React console, which nginx serves from the SPA
# bundle. Django admin stays mounted here as break-glass access for a
# migration or a corrupted record — day-to-day administration happens in the
# React console, which goes through the same API and permissions as the rest
# of the app.
urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/", include("config.api_urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

admin.site.site_header = "Omni Risk Advisory — break-glass administration"
admin.site.site_title = "ORA Operations"
admin.site.index_title = "Use the React admin console at /admin unless this is an emergency"





urlpatterns = [
    path("api/", include("core.urls")),
]