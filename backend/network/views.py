from decimal import Decimal, InvalidOperation
import logging
import traceback

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db.models import Sum
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import UserProfile
from accounts.serializers import get_avatar_url
from accounts.permissions import IsAdminRole
from commissions.models import CommissionEntry
from orders.models import Order

from .models import CommissionRule, Rank, SystemConfig

User = get_user_model()
logger = logging.getLogger(__name__)


def _first_day_of_current_month():
    return timezone.now().date().replace(day=1)


def _get_config_int(key: str, default: int) -> int:
    config = SystemConfig.objects.filter(key=key).first()
    if not config:
        return default
    try:
        return int(config.value)
    except (TypeError, ValueError):
        return default


def _user_summary(profile: UserProfile, request=None):
    return {
        "id": profile.id,
        "username": profile.user.username,
        "rank": profile.rank.name if profile.rank else None,
        "is_active_this_month": profile.is_active_this_month,
        "personal_volume_this_month": profile.personal_volume_this_month,
        "avatar_url": get_avatar_url(profile, request=request),
    }


def _build_tree_node(profile: UserProfile, max_depth: int, current_depth: int = 0, request=None):
    if current_depth >= max_depth:
        return {"user": _user_summary(profile, request=request), "directs": []}

    directs = (
        profile.directs.select_related("user", "rank")
        .all()
        .order_by("created_at")
    )

    return {
        "user": _user_summary(profile, request=request),
        "directs": [
            _build_tree_node(direct_profile, max_depth=max_depth, current_depth=current_depth + 1, request=request)
            for direct_profile in directs
        ],
    }


def _progress_percentage(current_value, target_value) -> float:
    target = Decimal(target_value or 0)
    current = Decimal(current_value or 0)
    if target <= 0:
        return 100.0
    progress = (current / target) * Decimal("100")
    return float(min(progress, Decimal("100")))


def _parse_bool(value):
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    if value is None:
        return None
    normalized = str(value).strip().lower()
    if normalized in {"1", "true", "yes", "on", "sim"}:
        return True
    if normalized in {"0", "false", "no", "off", "nao", "não"}:
        return False
    return None


class MyTreeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = request.user.profile
        max_depth = _get_config_int("max_network_depth", 5)
        if profile.role == UserProfile.ROLE_ADMIN:
            root_profiles = (
                UserProfile.objects.select_related("user", "rank")
                .filter(sponsor__isnull=True)
                .order_by("created_at")
            )
            roots = [_build_tree_node(root, max_depth=max_depth, request=request) for root in root_profiles]
            return Response(
                {
                    "scope": "company",
                    "roots": roots,
                },
                status=status.HTTP_200_OK,
            )

        tree = _build_tree_node(profile, max_depth=max_depth, request=request)
        return Response(tree, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
@never_cache
def my_stats(request):
    try:
        profile = request.user.userprofile
    except Exception:
        profile = getattr(request.user, "profile", None)

    try:
        if not profile:
            return Response({"error": "Perfil de utilizador não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        now = timezone.now()
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        total_commissions = (
            CommissionEntry.objects.filter(
                beneficiary=profile,
                created_at__gte=month_start,
            )
            .aggregate(total=Sum("amount_earned"))
            .get("total")
            or Decimal("0.00")
        )

        current_rank_level = profile.rank.level if profile.rank else 0
        next_rank = Rank.objects.filter(level=current_rank_level + 1).first()

        personal_volume_value = float(profile.personal_volume_this_month or 0)
        group_volume_value = float(profile.group_volume_this_month or 0)
        qualified_directs_value = profile.qualified_directs_this_month or 0

        data = {
            "rank": {
                "name": profile.rank.name if profile.rank else "Sem escalão",
                "level": profile.rank.level if profile.rank else 0,
            },
            "personal_volume": personal_volume_value,
            "group_volume": group_volume_value,
            "qualified_directs": qualified_directs_value,
            "personal_volume_this_month": personal_volume_value,
            "group_volume_this_month": group_volume_value,
            "qualified_directs_this_month": qualified_directs_value,
            "is_active_this_month": profile.is_active_this_month,
            "total_commissions_this_month": float(total_commissions),
            "next_rank": {
                "name": next_rank.name,
                "level": next_rank.level,
                "min_personal_volume": float(next_rank.min_personal_volume),
                "min_qualified_directs": next_rank.min_qualified_directs,
                "min_group_volume": float(next_rank.min_group_volume),
            }
            if next_rank
            else None,
            "progress_to_next_rank": {
                "personal_volume_pct": min(
                    100,
                    int((personal_volume_value / float(next_rank.min_personal_volume)) * 100),
                )
                if next_rank and next_rank.min_personal_volume > 0
                else 100,
                "qualified_directs_pct": min(
                    100,
                    int((qualified_directs_value / next_rank.min_qualified_directs) * 100),
                )
                if next_rank and next_rank.min_qualified_directs > 0
                else 100,
                "group_volume_pct": min(
                    100,
                    int((group_volume_value / float(next_rank.min_group_volume)) * 100),
                )
                if next_rank and next_rank.min_group_volume > 0
                else 100,
            }
            if next_rank
            else None,
        }

        return Response(data, status=status.HTTP_200_OK)

    except Exception as exc:
        logger.error("my_stats error: %s\n%s", str(exc), traceback.format_exc())
        return Response({"error": str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MyStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @method_decorator(never_cache)
    def get(self, request):
        profile = (
            UserProfile.objects.select_related("rank")
            .only(
                "id",
                "rank__id",
                "rank__name",
                "rank__level",
                "personal_volume_this_month",
                "group_volume_this_month",
                "qualified_directs_this_month",
                "is_active_this_month",
            )
            .get(pk=request.user.profile.pk)
        )
        current_rank = profile.rank

        if current_rank:
            next_rank = Rank.objects.filter(level__gt=current_rank.level).order_by("level").first()
        else:
            next_rank = Rank.objects.order_by("level").first()

        month_start = _first_day_of_current_month()
        total_commissions_this_month = (
            CommissionEntry.objects.filter(beneficiary=profile, month=month_start)
            .aggregate(total=Sum("amount_earned"))
            .get("total")
            or Decimal("0.00")
        )

        response_payload = {
            "rank": {
                "name": current_rank.name,
                "level": current_rank.level,
            }
            if current_rank
            else None,
            "personal_volume_this_month": profile.personal_volume_this_month,
            "group_volume_this_month": profile.group_volume_this_month,
            "qualified_directs_this_month": profile.qualified_directs_this_month,
            "personal_volume": profile.personal_volume_this_month,
            "group_volume": profile.group_volume_this_month,
            "qualified_directs": profile.qualified_directs_this_month,
            "is_active_this_month": profile.is_active_this_month,
            "total_commissions_this_month": total_commissions_this_month,
            "next_rank": {
                "name": next_rank.name,
                "level": next_rank.level,
                "min_personal_volume": next_rank.min_personal_volume,
                "min_qualified_directs": next_rank.min_qualified_directs,
                "min_group_volume": next_rank.min_group_volume,
            }
            if next_rank
            else None,
            "progress_to_next_rank": {
                "personal_volume_pct": _progress_percentage(
                    profile.personal_volume_this_month,
                    next_rank.min_personal_volume if next_rank else 0,
                ),
                "qualified_directs_pct": _progress_percentage(
                    profile.qualified_directs_this_month,
                    next_rank.min_qualified_directs if next_rank else 0,
                ),
                "group_volume_pct": _progress_percentage(
                    profile.group_volume_this_month,
                    next_rank.min_group_volume if next_rank else 0,
                ),
            },
        }
        return Response(response_payload, status=status.HTTP_200_OK)


class MyCommissionsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = request.user.profile
        entries = (
            CommissionEntry.objects.filter(beneficiary=profile)
            .select_related("origin_distribuidora__user", "order")
            .order_by("-month", "-created_at")
        )

        grouped = {}
        for entry in entries:
            month_key = entry.month.isoformat()
            if month_key not in grouped:
                grouped[month_key] = {
                    "month": month_key,
                    "total": Decimal("0.00"),
                    "entries": [],
                }
            grouped[month_key]["total"] += entry.amount_earned
            grouped[month_key]["entries"].append(
                {
                    "id": entry.id,
                    "order_code": entry.order.order_code,
                    "origin_distribuidora": entry.origin_distribuidora.user.username,
                    "network_level": entry.network_level,
                    "commission_type": entry.commission_type,
                    "commission_value": entry.commission_value,
                    "amount_earned": entry.amount_earned,
                    "created_at": entry.created_at,
                }
            )

        ordered_months = sorted(grouped.keys(), reverse=True)
        response_data = [grouped[month] for month in ordered_months]
        return Response(response_data, status=status.HTTP_200_OK)


class AdminUsersListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        profiles = UserProfile.objects.select_related("user", "rank", "sponsor__user").order_by("-created_at")
        data = [
            {
                "id": profile.id,
                "username": profile.user.username,
                "email": profile.user.email,
                "role": profile.role,
                "rank": profile.rank.name if profile.rank else None,
                "sponsor": profile.sponsor.user.username if profile.sponsor else None,
                "referral_code": profile.referral_code,
                "is_active_this_month": profile.is_active_this_month,
                "account_is_active": profile.user.is_active,
                "personal_volume": profile.personal_volume_this_month,
                "group_volume": profile.group_volume_this_month,
                "avatar_url": get_avatar_url(profile, request=request),
                "created_at": profile.created_at,
            }
            for profile in profiles
        ]
        return Response(data, status=status.HTTP_200_OK)


class AdminUserDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get_object(self, user_profile_id):
        return UserProfile.objects.select_related("user", "rank", "sponsor__user").filter(pk=user_profile_id).first()

    def get(self, request, user_profile_id):
        profile = self.get_object(user_profile_id)
        if not profile:
            return Response({"detail": "Utilizador não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        data = {
            "id": profile.id,
            "username": profile.user.username,
            "email": profile.user.email,
            "role": profile.role,
            "rank": {
                "id": profile.rank.id,
                "name": profile.rank.name,
                "level": profile.rank.level,
            }
            if profile.rank
            else None,
            "sponsor": {
                "id": profile.sponsor.id,
                "username": profile.sponsor.user.username,
                "referral_code": profile.sponsor.referral_code,
            }
            if profile.sponsor
            else None,
            "referral_code": profile.referral_code,
            "is_active_this_month": profile.is_active_this_month,
            "account_is_active": profile.user.is_active,
            "personal_volume_this_month": profile.personal_volume_this_month,
            "group_volume_this_month": profile.group_volume_this_month,
            "total_points": profile.total_points,
            "qualified_directs_this_month": profile.qualified_directs_this_month,
            "phone": profile.phone,
            "country": profile.country,
            "avatar_url": get_avatar_url(profile, request=request),
            "created_at": profile.created_at,
        }
        return Response(data, status=status.HTTP_200_OK)

    def put(self, request, user_profile_id):
        profile = self.get_object(user_profile_id)
        if not profile:
            return Response({"detail": "Utilizador não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        allowed_roles = {choice[0] for choice in UserProfile.ROLE_CHOICES}
        role = request.data.get("role")
        rank_id = request.data.get("rank")
        is_active_this_month = request.data.get("is_active_this_month")
        account_is_active = request.data.get("account_is_active")
        personal_volume_this_month = request.data.get("personal_volume_this_month")
        email = request.data.get("email")
        phone = request.data.get("phone")
        country = request.data.get("country")

        profile_update_fields = []
        user_update_fields = []

        if role is not None:
            if role not in allowed_roles:
                return Response({"detail": "Role inválida."}, status=status.HTTP_400_BAD_REQUEST)
            profile.role = role
            profile_update_fields.append("role")

        if rank_id is not None:
            if rank_id in ("", None):
                profile.rank = None
            else:
                rank = Rank.objects.filter(pk=rank_id).first()
                if not rank:
                    return Response({"detail": "Rank inválido."}, status=status.HTTP_400_BAD_REQUEST)
                profile.rank = rank
            profile_update_fields.append("rank")

        if is_active_this_month is not None:
            parsed = _parse_bool(is_active_this_month)
            if parsed is None:
                return Response({"detail": "Estado de atividade inválido."}, status=status.HTTP_400_BAD_REQUEST)
            profile.is_active_this_month = parsed
            profile_update_fields.append("is_active_this_month")

        if account_is_active is not None:
            parsed = _parse_bool(account_is_active)
            if parsed is None:
                return Response({"detail": "Estado da conta inválido."}, status=status.HTTP_400_BAD_REQUEST)
            profile.user.is_active = parsed
            user_update_fields.append("is_active")

        if personal_volume_this_month is not None:
            try:
                profile.personal_volume_this_month = Decimal(str(personal_volume_this_month))
                profile_update_fields.append("personal_volume_this_month")
            except (InvalidOperation, TypeError):
                return Response({"detail": "Valor de volume pessoal inválido."}, status=status.HTTP_400_BAD_REQUEST)

        if email is not None:
            normalized_email = str(email).strip()
            try:
                validate_email(normalized_email)
            except ValidationError:
                return Response({"detail": "Email inválido."}, status=status.HTTP_400_BAD_REQUEST)

            if User.objects.exclude(pk=profile.user_id).filter(email=normalized_email).exists():
                return Response({"detail": "Email já está em uso."}, status=status.HTTP_400_BAD_REQUEST)
            profile.user.email = normalized_email
            user_update_fields.append("email")

        if phone is not None:
            profile.phone = str(phone).strip()
            profile_update_fields.append("phone")

        if country is not None:
            profile.country = str(country).strip()
            profile_update_fields.append("country")

        if user_update_fields:
            profile.user.save(update_fields=list(dict.fromkeys(user_update_fields)))
        if profile_update_fields:
            profile.save(update_fields=list(dict.fromkeys(profile_update_fields)))

        return self.get(request, user_profile_id)

    def delete(self, request, user_profile_id):
        profile = self.get_object(user_profile_id)
        if not profile:
            return Response({"detail": "Utilizador não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        profile.user.is_active = False
        profile.user.save(update_fields=["is_active"])
        return Response({"message": "Utilizadora desactivada com sucesso"}, status=status.HTTP_200_OK)


class AdminDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        month_start = _first_day_of_current_month()

        total_distribuidoras = UserProfile.objects.filter(role=UserProfile.ROLE_DISTRIBUIDORA).count()
        active_this_month = UserProfile.objects.filter(
            role=UserProfile.ROLE_DISTRIBUIDORA, is_active_this_month=True
        ).count()

        total_orders_this_month = Order.objects.filter(created_at__date__gte=month_start).count()
        total_revenue_this_month = (
            Order.objects.filter(status=Order.STATUS_CONFIRMED, confirmed_at__date__gte=month_start)
            .aggregate(total=Sum("total_amount"))
            .get("total")
            or Decimal("0.00")
        )
        total_commissions_this_month = (
            CommissionEntry.objects.filter(month=month_start).aggregate(total=Sum("amount_earned")).get("total")
            or Decimal("0.00")
        )
        pending_orders = Order.objects.filter(status=Order.STATUS_PENDING).count()

        top_profiles = (
            UserProfile.objects.filter(role=UserProfile.ROLE_DISTRIBUIDORA)
            .select_related("user", "rank")
            .order_by("-personal_volume_this_month", "-group_volume_this_month")[:10]
        )
        top_distribuidoras = [
            {
                "username": profile.user.username,
                "personal_volume": profile.personal_volume_this_month,
                "group_volume": profile.group_volume_this_month,
                "rank": profile.rank.name if profile.rank else None,
            }
            for profile in top_profiles
        ]

        return Response(
            {
                "total_distribuidoras": total_distribuidoras,
                "active_this_month": active_this_month,
                "total_orders_this_month": total_orders_this_month,
                "total_revenue_this_month": total_revenue_this_month,
                "total_commissions_this_month": total_commissions_this_month,
                "pending_orders": pending_orders,
                "top_distribuidoras": top_distribuidoras,
            },
            status=status.HTTP_200_OK,
        )


class AdminConfigListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        configs = SystemConfig.objects.order_by("key")
        data = [
            {
                "key": config.key,
                "value": config.value,
                "description": config.description,
                "updated_at": config.updated_at,
            }
            for config in configs
        ]
        return Response(data, status=status.HTTP_200_OK)


class AdminConfigDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def put(self, request, key):
        config = SystemConfig.objects.filter(key=key).first()
        if not config:
            return Response({"detail": "Configuração não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        if "value" not in request.data:
            return Response({"detail": "Campo 'value' é obrigatório."}, status=status.HTTP_400_BAD_REQUEST)

        config.value = str(request.data.get("value"))
        config.save(update_fields=["value", "updated_at"])
        return Response(
            {
                "key": config.key,
                "value": config.value,
                "description": config.description,
                "updated_at": config.updated_at,
            },
            status=status.HTTP_200_OK,
        )


class AdminRanksView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        ranks = Rank.objects.order_by("level")
        data = [
            {
                "id": rank.id,
                "name": rank.name,
                "level": rank.level,
                "min_personal_volume": rank.min_personal_volume,
                "min_qualified_directs": rank.min_qualified_directs,
                "min_group_volume": rank.min_group_volume,
                "commission_levels_unlocked": rank.commission_levels_unlocked,
            }
            for rank in ranks
        ]
        return Response(data, status=status.HTTP_200_OK)

    def post(self, request):
        required_fields = ["name", "level", "min_personal_volume", "min_qualified_directs", "min_group_volume", "commission_levels_unlocked"]
        for field in required_fields:
            if field not in request.data:
                return Response({"detail": f"Campo obrigatório: {field}"}, status=status.HTTP_400_BAD_REQUEST)

        rank = Rank.objects.create(
            name=request.data["name"],
            level=request.data["level"],
            min_personal_volume=request.data["min_personal_volume"],
            min_qualified_directs=request.data["min_qualified_directs"],
            min_group_volume=request.data["min_group_volume"],
            commission_levels_unlocked=request.data["commission_levels_unlocked"],
        )
        return Response({"id": rank.id}, status=status.HTTP_201_CREATED)


class AdminRankDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get_object(self, rank_id):
        return Rank.objects.filter(pk=rank_id).first()

    def put(self, request, rank_id):
        rank = self.get_object(rank_id)
        if not rank:
            return Response({"detail": "Rank não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        for field in ["name", "level", "min_personal_volume", "min_qualified_directs", "min_group_volume", "commission_levels_unlocked"]:
            if field in request.data:
                setattr(rank, field, request.data[field])
        rank.save()
        return Response({"detail": "Rank atualizado com sucesso."}, status=status.HTTP_200_OK)

    def delete(self, request, rank_id):
        rank = self.get_object(rank_id)
        if not rank:
            return Response({"detail": "Rank não encontrado."}, status=status.HTTP_404_NOT_FOUND)
        rank.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminCommissionRulesView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        rules = CommissionRule.objects.select_related("rank").order_by("rank__level", "network_level")
        data = [
            {
                "id": rule.id,
                "rank_id": rule.rank_id,
                "rank_name": rule.rank.name,
                "network_level": rule.network_level,
                "commission_type": rule.commission_type,
                "value": rule.value,
                "is_active": rule.is_active,
            }
            for rule in rules
        ]
        return Response(data, status=status.HTTP_200_OK)

    def post(self, request):
        required_fields = ["rank_id", "network_level", "commission_type", "value"]
        for field in required_fields:
            if field not in request.data:
                return Response({"detail": f"Campo obrigatório: {field}"}, status=status.HTTP_400_BAD_REQUEST)

        rank = Rank.objects.filter(pk=request.data["rank_id"]).first()
        if not rank:
            return Response({"detail": "Rank inválido."}, status=status.HTTP_400_BAD_REQUEST)

        rule = CommissionRule.objects.create(
            rank=rank,
            network_level=request.data["network_level"],
            commission_type=request.data["commission_type"],
            value=request.data["value"],
            is_active=request.data.get("is_active", True),
        )
        return Response({"id": rule.id}, status=status.HTTP_201_CREATED)


class AdminCommissionRuleDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get_object(self, rule_id):
        return CommissionRule.objects.select_related("rank").filter(pk=rule_id).first()

    def put(self, request, rule_id):
        rule = self.get_object(rule_id)
        if not rule:
            return Response({"detail": "Regra não encontrada."}, status=status.HTTP_404_NOT_FOUND)

        if "rank_id" in request.data:
            rank = Rank.objects.filter(pk=request.data["rank_id"]).first()
            if not rank:
                return Response({"detail": "Rank inválido."}, status=status.HTTP_400_BAD_REQUEST)
            rule.rank = rank

        for field in ["network_level", "commission_type", "value", "is_active"]:
            if field in request.data:
                setattr(rule, field, request.data[field])

        rule.save()
        return Response({"detail": "Regra atualizada com sucesso."}, status=status.HTTP_200_OK)

    def delete(self, request, rule_id):
        rule = self.get_object(rule_id)
        if not rule:
            return Response({"detail": "Regra não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        rule.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
