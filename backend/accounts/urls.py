from django.urls import path

from .views import AuthLoginView, AuthRefreshView, LogoutView, MeView, ProfileUpdateView, RegisterView

urlpatterns = [
    path("login/", AuthLoginView.as_view(), name="auth-login"),
    path("refresh/", AuthRefreshView.as_view(), name="auth-refresh"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("profile/", ProfileUpdateView.as_view(), name="auth-profile"),
    path("register/", RegisterView.as_view(), name="auth-register"),
]
