from rest_framework import serializers

from apps.common.serializers import UUIDRelatedField

from .models import PracticeArea, Service, ServiceMilestone


class PracticeAreaSerializer(serializers.ModelSerializer):
    service_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = PracticeArea
        fields = (
            "uuid", "code", "name", "slug", "summary", "description",
            "display_order", "is_published", "service_count",
        )
        read_only_fields = ("uuid",)


class ServiceMilestoneSerializer(serializers.ModelSerializer):
    """Nested under a service when reading; ``service`` is set when writing.

    The field is optional so the same serializer can stay in use for the
    read-only nesting on ServiceSerializer, where the parent is implied.
    """

    service = UUIDRelatedField(queryset=Service.objects.all(), required=False)

    class Meta:
        model = ServiceMilestone
        fields = (
            "uuid", "service", "name", "description", "display_order",
            "typical_duration_days",
        )
        read_only_fields = ("uuid",)


class ServiceSerializer(serializers.ModelSerializer):
    practice_area = PracticeAreaSerializer(read_only=True)
    practice_area_uuid = UUIDRelatedField(
        queryset=PracticeArea.objects.all(), source="practice_area", write_only=True
    )
    milestones = ServiceMilestoneSerializer(many=True, read_only=True)
    engagement_model_display = serializers.CharField(
        source="get_engagement_model_display", read_only=True
    )

    class Meta:
        model = Service
        fields = (
            "uuid", "title", "slug", "summary", "description", "practice_area",
            "practice_area_uuid", "engagement_model", "engagement_model_display",
            "typical_timeline", "deliverables", "milestones", "is_published",
            "display_order",
        )
        read_only_fields = ("uuid", "slug")
