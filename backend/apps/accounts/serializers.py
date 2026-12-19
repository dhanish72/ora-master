from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import ORA_ROLES, Organisation, OrganisationType, User, UserRole


class OrganisationSerializer(serializers.ModelSerializer):
    organisation_type_display = serializers.CharField(
        source="get_organisation_type_display", read_only=True
    )

    class Meta:
        model = Organisation
        fields = (
            "uuid", "name", "legal_name", "organisation_type", "organisation_type_display",
            "industry", "website", "city", "state", "country", "gstin", "is_active",
            "created_at",
        )
        read_only_fields = ("uuid", "created_at", "is_active")


class UserSerializer(serializers.ModelSerializer):
    organisation = OrganisationSerializer(read_only=True)
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    is_ora_staff = serializers.BooleanField(read_only=True)
    is_ora_manager = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = (
            "uuid", "email", "full_name", "job_title", "phone", "role", "role_display",
            "organisation", "is_primary_contact", "is_email_verified", "is_ora_staff",
            "is_ora_manager", "date_joined",
        )
        read_only_fields = (
            "uuid", "email", "role", "role_display", "organisation", "is_primary_contact",
            "is_email_verified", "is_ora_staff", "is_ora_manager", "date_joined",
        )


class RegistrationSerializer(serializers.Serializer):
    """Self-registration for a client organisation's primary contact."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    full_name = serializers.CharField(max_length=180)
    job_title = serializers.CharField(max_length=140, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=24, required=False, allow_blank=True)
    organisation_name = serializers.CharField(max_length=255)
    organisation_type = serializers.ChoiceField(
        choices=OrganisationType.choices, default=OrganisationType.OTHER
    )
    industry = serializers.CharField(max_length=120, required=False, allow_blank=True)
    city = serializers.CharField(max_length=120, required=False, allow_blank=True)

    def validate_email(self, value):
        value = value.lower().strip()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    @transaction.atomic
    def create(self, validated_data):
        organisation = Organisation.objects.create(
            name=validated_data["organisation_name"],
            organisation_type=validated_data.get("organisation_type", OrganisationType.OTHER),
            industry=validated_data.get("industry", ""),
            city=validated_data.get("city", ""),
        )
        return User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data["full_name"],
            job_title=validated_data.get("job_title", ""),
            phone=validated_data.get("phone", ""),
            role=UserRole.CLIENT,
            organisation=organisation,
            is_primary_contact=True,
        )


class ORATokenObtainPairSerializer(TokenObtainPairSerializer):
    """Adds role and organisation claims so the frontend can route on login."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["full_name"] = user.full_name
        token["organisation"] = str(user.organisation.uuid) if user.organisation_id else None
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, style={"input_type": "password"})
    new_password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate_new_password(self, value):
        validate_password(value, self.context["request"].user)
        return value

    def save(self, **kwargs):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        return user


class UserWriteSerializer(serializers.ModelSerializer):
    """Create and edit users from the ORA admin console.

    Only managers reach this. A password is required on create and optional
    afterwards; role and organisation are set explicitly rather than inferred.
    """

    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, style={"input_type": "password"}
    )
    organisation = serializers.SlugRelatedField(
        slug_field="uuid",
        queryset=Organisation.objects.all(),
        required=False,
        allow_null=True,
    )
    organisation_name = serializers.CharField(
        source="organisation.name", read_only=True, default=None
    )
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = (
            "uuid", "email", "full_name", "job_title", "phone", "role", "role_display",
            "organisation", "organisation_name", "is_primary_contact", "is_active",
            "is_email_verified", "password", "date_joined",
        )
        read_only_fields = ("uuid", "date_joined", "role_display", "organisation_name")

    def validate_email(self, value):
        value = value.lower().strip()
        qs = User.objects.filter(email=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate(self, attrs):
        role = attrs.get("role", getattr(self.instance, "role", UserRole.CLIENT))
        organisation = attrs.get(
            "organisation", getattr(self.instance, "organisation", None)
        )
        if role == UserRole.CLIENT and organisation is None:
            raise serializers.ValidationError(
                {"organisation": "A client user must belong to an organisation."}
            )
        if role in ORA_ROLES and organisation is not None:
            raise serializers.ValidationError(
                {"organisation": "ORA staff do not belong to a client organisation."}
            )
        if self.instance is None and not attrs.get("password"):
            raise serializers.ValidationError(
                {"password": "A password is required when creating a user."}
            )
        return attrs

    def validate_password(self, value):
        if value:
            validate_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.is_staff = user.role == UserRole.ADMIN
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", "")
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.is_staff = instance.role == UserRole.ADMIN
        instance.save()
        return instance
