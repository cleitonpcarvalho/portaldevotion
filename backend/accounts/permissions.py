import logging

from rest_framework import permissions
from rest_framework.permissions import BasePermission

logger = logging.getLogger(__name__)


class HasUserProfilePermission(permissions.BasePermission):
    @staticmethod
    def _normalize_role(role):
        if role is None:
            return None
        return str(role).strip().lower()

    def _get_profile(self, request):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return None

        try:
            profile = getattr(user, "profile", None)
            if profile:
                return profile
        except Exception:
            pass

        try:
            profile = getattr(user, "userprofile", None)
            if profile:
                return profile
        except Exception:
            pass

        return None

    def _get_role(self, request):
        profile = self._get_profile(request)
        if not profile:
            return None
        return self._normalize_role(getattr(profile, "role", None))

    def has_permission(self, request, view):
        return bool(self._get_profile(request))


class IsAdminRole(HasUserProfilePermission):
    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or user.is_staff:
            return True
        role = self._get_role(request)
        return role == "admin"


class IsAdminUser(BasePermission):
    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user:
            logger.warning("Permission denied: no user")
            return False
        if not user.is_authenticated:
            logger.warning("Permission denied: not authenticated")
            return False

        if user.is_superuser or user.is_staff:
            return True

        try:
            role = str(request.user.profile.role).strip().lower()
            logger.info("User %s has role: %s", request.user.username, role)
            return role == "admin"
        except Exception as exc:
            logger.error("Permission check error for %s: %s", request.user.username, exc)
            try:
                role = str(request.user.userprofile.role).strip().lower()
                logger.info("Fallback profile role for %s: %s", request.user.username, role)
                return role == "admin"
            except Exception:
                return False


class IsDistribuidoraOrAdmin(HasUserProfilePermission):
    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        role = self._get_role(request)
        return role in {"admin", "distribuidora"}
