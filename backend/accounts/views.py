from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .serializers import (
    CustomTokenObtainPairSerializer,
    RegisterSerializer,
    UserProfileSerializer,
    build_user_payload,
)


class AuthLoginView(TokenObtainPairView):
    # TODO: add django-ratelimit in production
    permission_classes = [permissions.AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


class AuthRefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response(
                {"detail": "Refresh token é obrigatório."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response(
                {"detail": "Refresh token inválido."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({"detail": "Sessão terminada com sucesso."}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = request.user.profile
        serializer = UserProfileSerializer(profile, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()

        return Response(
            {
                "message": "Conta criada com sucesso",
                "user": build_user_payload(profile, request=request),
            },
            status=status.HTTP_201_CREATED,
        )


class ProfileUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def put(self, request):
        user = request.user
        profile = user.profile
        user_model = get_user_model()

        email = request.data.get("email")
        phone = request.data.get("phone")
        country = request.data.get("country")
        avatar = request.data.get("avatar")

        if email is not None:
            email = str(email).strip()
            try:
                validate_email(email)
            except ValidationError:
                return Response({"detail": "Email inválido."}, status=status.HTTP_400_BAD_REQUEST)

            if user_model.objects.exclude(pk=user.pk).filter(email=email).exists():
                return Response({"detail": "Email já está em uso."}, status=status.HTTP_400_BAD_REQUEST)

            user.email = email
            user.save(update_fields=["email"])

        profile_fields_to_update = []
        if phone is not None:
            profile.phone = str(phone).strip()
            profile_fields_to_update.append("phone")

        if country is not None:
            profile.country = str(country).strip()
            profile_fields_to_update.append("country")

        if avatar is not None and avatar != "":
            profile.avatar = avatar
            profile_fields_to_update.append("avatar")

        if profile_fields_to_update:
            profile.save(update_fields=profile_fields_to_update)

        serializer = UserProfileSerializer(profile, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)
