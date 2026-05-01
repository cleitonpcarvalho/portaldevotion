from rest_framework import permissions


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


class IsAdminUser(HasUserProfilePermission):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        profile = self._get_profile(request)
        return bool(profile and getattr(profile, "role", None) == "admin")


class IsDistribuidoraOrAdmin(HasUserProfilePermission):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        profile = self._get_profile(request)
        role = getattr(profile, "role", None)
        return role in {"admin", "distribuidora"}
