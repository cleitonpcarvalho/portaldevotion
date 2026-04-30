from rest_framework import permissions


class HasUserProfilePermission(permissions.BasePermission):
    def _has_profile(self, request):
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, "profile"))

    def has_permission(self, request, view):
        return self._has_profile(request)


class IsAdminRole(HasUserProfilePermission):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.profile.role == "admin"


class IsDistribuidoraOrAdmin(HasUserProfilePermission):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.profile.role in {"admin", "distribuidora"}
