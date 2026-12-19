from rest_framework import serializers

from .models import Partner


class PartnerSerializer(serializers.ModelSerializer):
    partner_type_display = serializers.CharField(
        source="get_partner_type_display", read_only=True
    )
    logo_filename = serializers.SerializerMethodField()

    class Meta:
        model = Partner
        fields = (
            "uuid", "name", "slug", "partner_type", "partner_type_display",
            "logo", "logo_filename", "website", "blurb", "display_order",
            "is_active", "created_at", "updated_at",
        )
        read_only_fields = ("uuid", "slug", "created_at", "updated_at")

    def get_logo_filename(self, obj) -> str:
        """The stored name, for the admin to show beside a replace control.

        ``logo`` itself serialises to a signed URL that expires, so it is no
        use as a label and changes on every read.
        """
        return obj.logo.name.rsplit("/", 1)[-1] if obj.logo else ""
