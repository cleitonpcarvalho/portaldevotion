from django.urls import path

from .views import AdminCommissionsReportView

urlpatterns = [
    path("", AdminCommissionsReportView.as_view(), name="admin-commissions-report"),
]
