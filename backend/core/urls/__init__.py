from django.urls import path, include
from rest_framework.routers import DefaultRouter
from ..views import (
    CreatorDashboardView,
    CommunityViewSet, PostViewSet, ChallengeViewSet, CourseViewSet, EventViewSet,
    SearchView, ArticleViewSet, ShortVideoViewSet,
)

router = DefaultRouter()
router.register(r'communities', CommunityViewSet, basename='community')
router.register(r'posts', PostViewSet, basename='post')
router.register(r'challenges', ChallengeViewSet, basename='challenge')
router.register(r'courses', CourseViewSet, basename='course')
router.register(r'events', EventViewSet, basename='event')
router.register(r'articles', ArticleViewSet, basename='article')
router.register(r'short-videos', ShortVideoViewSet, basename='shortvideo')

urlpatterns = [
    path('creator-dashboard/', CreatorDashboardView.as_view()),
    path('', include(router.urls)),
    path('search/', SearchView.as_view()),
]
