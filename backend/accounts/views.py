from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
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
from .models import UserProfile
from .permissions import IsAdminRole
from network.models import Rank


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


class AdminUserCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    @transaction.atomic
    def post(self, request):
        user_model = get_user_model()

        username = str(request.data.get("username", "")).strip()
        email = str(request.data.get("email", "")).strip()
        password = str(request.data.get("password", ""))
        role = str(request.data.get("role", UserProfile.ROLE_DISTRIBUIDORA)).strip() or UserProfile.ROLE_DISTRIBUIDORA
        sponsor_referral_code = request.data.get("sponsor_referral_code")
        rank_id = request.data.get("rank")

        if not username:
            return Response({"detail": "Nome de utilizador é obrigatório."}, status=status.HTTP_400_BAD_REQUEST)
        if not email:
            return Response({"detail": "Email é obrigatório."}, status=status.HTTP_400_BAD_REQUEST)
        if not password:
            return Response({"detail": "Palavra-passe é obrigatória."}, status=status.HTTP_400_BAD_REQUEST)
        if len(password) < 8:
            return Response({"detail": "Palavra-passe deve ter pelo menos 8 caracteres."}, status=status.HTTP_400_BAD_REQUEST)

        allowed_roles = {choice[0] for choice in UserProfile.ROLE_CHOICES}
        if role not in allowed_roles:
            return Response({"detail": "Role inválida."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            validate_email(email)
        except ValidationError:
            return Response({"detail": "Email inválido."}, status=status.HTTP_400_BAD_REQUEST)

        if user_model.objects.filter(username=username).exists():
            return Response({"detail": "Nome de utilizador já existe."}, status=status.HTTP_400_BAD_REQUEST)
        if user_model.objects.filter(email=email).exists():
            return Response({"detail": "Email já está em uso."}, status=status.HTTP_400_BAD_REQUEST)

        sponsor = None
        if sponsor_referral_code:
            sponsor_code = str(sponsor_referral_code).strip()
            if sponsor_code:
                sponsor = UserProfile.objects.filter(referral_code=sponsor_code).first()
                if not sponsor:
                    return Response({"detail": "Código da patrocinadora inválido."}, status=status.HTTP_400_BAD_REQUEST)

        rank = None
        if rank_id not in (None, "", "null"):
            rank = Rank.objects.filter(pk=rank_id).first()
            if not rank:
                return Response({"detail": "Escalão inválido."}, status=status.HTTP_400_BAD_REQUEST)

        user = user_model.objects.create_user(
            username=username,
            email=email,
            password=password,
            is_active=True,
        )

        profile = UserProfile.objects.create(
            user=user,
            role=role,
            sponsor=sponsor,
            rank=rank,
        )

        serializer = UserProfileSerializer(profile, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)
