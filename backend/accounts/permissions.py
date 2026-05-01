import logging

from rest_framework import permissions
from rest_framework.permissions import BasePermission

logger = logging.getLogger(__name__)


class HasUserProfilePermission(permissions.BasePermission):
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

    def has_permission(self, request, view):
        return bool(self._get_profile(request))


class IsAdminRole(HasUserProfilePermission):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        profile = self._get_profile(request)
        return bool(profile and getattr(profile, "role", None) == "admin")


class IsAdminUser(BasePermission):
    def has_permission(self, request, view):
        if not request.user:
            logger.warning("Permission denied: no user")
            return False
        if not request.user.is_authenticated:
            logger.warning("Permission denied: not authenticated")
            return False

        if request.user.is_superuser:
            return True

        try:
            role = request.user.userprofile.role
            logger.info("User %s has role: %s", request.user.username, role)
            return role == "admin"
        except Exception as exc:
            logger.error("Permission check error for %s: %s", request.user.username, exc)
            try:
                role = request.user.profile.role
                logger.info("Fallback profile role for %s: %s", request.user.username, role)
                return role == "admin"
            except Exception:
                return bool(request.user.is_staff)


class IsDistribuidoraOrAdmin(HasUserProfilePermission):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        profile = self._get_profile(request)
        role = getattr(profile, "role", None)
        return role in {"admin", "distribuidora"}
