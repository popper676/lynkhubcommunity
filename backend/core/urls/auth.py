from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from ..views_auth import (
    CustomTokenObtainPairView, RegisterView, CurrentUserView,
    UserSkillBadgesView, SwitchToCreatorView, VerifyCreatorSubscriptionView,
)

urlpatterns = [
    path('register/', RegisterView.as_view()),
    path('login/', CustomTokenObtainPairView.as_view()),
    path('token/refresh/', TokenRefreshView.as_view()),
    path('me/', CurrentUserView.as_view()),
    path('switch-to-creator/', SwitchToCreatorView.as_view()),
    path('verify-creator-subscription/', VerifyCreatorSubscriptionView.as_view()),
    path('users/<int:user_id>/skill-badges/', UserSkillBadgesView.as_view()),
]
