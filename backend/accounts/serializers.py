from django.contrib.auth import get_user_model
from django.conf import settings
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import UserProfile

User = get_user_model()


def _build_absolute_file_url(file_field, request=None) -> str | None:
    if not file_field:
        return None

    try:
        raw_url = file_field.url
    except Exception:
        return None

    if not raw_url:
        return None

    if raw_url.startswith("http://") or raw_url.startswith("https://"):
        return raw_url

    normalized_path = raw_url if raw_url.startswith("/") else f"/{raw_url}"
    if request:
        return request.build_absolute_uri(normalized_path)

    backend_url = getattr(settings, "BACKEND_URL", "").rstrip("/")
    if backend_url:
        return f"{backend_url}{normalized_path}"

    return normalized_path


def get_avatar_url(profile: UserProfile, request=None) -> str | None:
    return _build_absolute_file_url(profile.avatar, request=request)


def build_user_payload(profile: UserProfile, request=None) -> dict:
    rank_name = profile.rank.name if profile.rank else None
    return {
        "id": profile.user_id,
        "username": profile.user.username,
        "email": profile.user.email,
        "role": profile.role,
        "rank": rank_name,
        "referral_code": profile.referral_code,
        "avatar_url": get_avatar_url(profile, request=request),
    }


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        profile = user.profile
        token["role"] = profile.role
        token["referral_code"] = profile.referral_code
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = build_user_payload(self.user.profile, request=self.context.get("request"))
        return data


class UserCoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email")


class UserProfileSerializer(serializers.ModelSerializer):
    user = UserCoreSerializer(read_only=True)
    rank = serializers.SerializerMethodField()
    sponsor = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = (
            "id",
            "user",
            "role",
            "sponsor",
            "referral_code",
            "rank",
            "is_active_this_month",
            "personal_volume_this_month",
            "group_volume_this_month",
            "total_points",
            "qualified_directs_this_month",
            "phone",
            "country",
            "avatar_url",
            "created_at",
        )

    def get_rank(self, obj: UserProfile):
        if not obj.rank:
            return None
        return {"id": obj.rank_id, "name": obj.rank.name, "level": obj.rank.level}

    def get_sponsor(self, obj: UserProfile):
        if not obj.sponsor:
            return None
        return {
            "id": obj.sponsor_id,
            "username": obj.sponsor.user.username,
            "referral_code": obj.sponsor.referral_code,
        }

    def get_avatar_url(self, obj: UserProfile):
        return get_avatar_url(obj, request=self.context.get("request"))


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    referral_code = serializers.CharField(required=False, allow_blank=True, allow_null=True, max_length=12)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Nome de utilizador já existe.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email já existe.")
        return value

    def validate_referral_code(self, value):
        if not value:
            return None
        value = value.strip()
        if not UserProfile.objects.filter(referral_code=value).exists():
            raise serializers.ValidationError("Código de convite inválido.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        referral_code = validated_data.pop("referral_code", None)
        sponsor = None
        if referral_code:
            sponsor = UserProfile.objects.get(referral_code=referral_code)

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )
        profile = UserProfile.objects.create(
            user=user,
            role=UserProfile.ROLE_DISTRIBUIDORA,
            sponsor=sponsor,
        )
        return profile
