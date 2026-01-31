"""
Auth views: register, login (JWT), current user, skill badges.
"""
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model

from .models import UserSkillBadge, CreatorProfile
from .serializers import UserSerializer, UserRegisterSerializer, SkillBadgeSerializer

User = get_user_model()


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = 'email'

    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = UserRegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class UserSkillBadgesView(generics.GenericAPIView):
    """API for Spring Boot to verify user skill badges for job matching."""
    permission_classes = [AllowAny]  # In production, use service-to-service auth

    def get(self, request, user_id):
        badges = UserSkillBadge.objects.filter(user_id=user_id).select_related('skill_badge')
        data = [{'slug': b.skill_badge.slug, 'name': b.skill_badge.name} for b in badges]
        return Response({'skill_badges': data})


class SwitchToCreatorView(APIView):
    """Free upgrade (dev/demo). Use verify-creator-subscription for paid flow."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if user.role == User.Role.COMMUNITY_OWNER:
            return Response({'message': 'Already a Creator', 'user': UserSerializer(user).data})
        user.role = User.Role.COMMUNITY_OWNER
        user.save(update_fields=['role'])
        CreatorProfile.objects.get_or_create(user=user)
        return Response({'message': 'Switched to Creator', 'user': UserSerializer(user).data})


class VerifyCreatorSubscriptionView(APIView):
    """Verify subscription payment and upgrade user to CREATOR."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from django.conf import settings
        from .services import verify_creator_subscription_from_finance

        user = request.user
        if user.role == User.Role.COMMUNITY_OWNER:
            return Response({'message': 'Already a Creator', 'user': UserSerializer(user).data})

        transaction_id = request.data.get('transaction_id')
        if not transaction_id:
            return Response({'error': 'transaction_id required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            transaction_id = int(transaction_id)
        except (TypeError, ValueError):
            return Response({'error': 'Invalid transaction_id'}, status=status.HTTP_400_BAD_REQUEST)

        skip_verify = getattr(settings, 'SKIP_COURSE_VERIFY', False) or settings.DEBUG
        if skip_verify or verify_creator_subscription_from_finance(transaction_id, user.id):
            user.role = User.Role.COMMUNITY_OWNER
            user.save(update_fields=['role'])
            CreatorProfile.objects.get_or_create(user=user)
            return Response({'message': 'Creator subscription activated', 'user': UserSerializer(user).data})
        return Response({'error': 'Invalid or unverified subscription'}, status=status.HTTP_400_BAD_REQUEST)
