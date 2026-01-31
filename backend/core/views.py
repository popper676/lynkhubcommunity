"""
API views for communities, posts, feed, challenges, courses, events.
"""
import logging
from decimal import Decimal

logger = logging.getLogger(__name__)
from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly, AllowAny
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q

from .models import (
    User, Community, CommunityMembership, Channel, ChannelMessage,
    Post, PostMedia, PostLike, PostComment,
    Challenge, ChallengeSubmission, Course, CourseVideo, CourseModule, CourseLesson,
    LessonDocument, LessonVideo, CreatorProfile, CourseEnrollment,
    Event, EventRegistration, Article, ShortVideo, SkillBadge, UserSkillBadge,
)
from .serializers import (
    CommunityListSerializer, CommunityDetailSerializer, CommunityCreateSerializer, CommunityMembershipSerializer,
    ChannelSerializer, ChannelMessageSerializer, UserSerializer,
    PostListSerializer, PostCreateSerializer, PostCommentListSerializer,
    ChallengeSerializer, CourseListSerializer, CourseDetailSerializer, CourseVideoSerializer,
    EventSerializer, ArticleSerializer, ShortVideoSerializer,
)
from .services import (
    get_feed_posts, get_feed_count, can_access_community, is_active_member,
    verify_transaction_from_finance, verify_course_purchase_from_finance,
)
from .permissions import IsCreator


class CreatorDashboardView(generics.GenericAPIView):
    """
    Single endpoint for Creator Dashboard: my_communities, my_courses, stats.
    Returns 403 if user role is not COMMUNITY_OWNER.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != User.Role.COMMUNITY_OWNER:
            return Response({'error': 'Creator role required'}, status=status.HTTP_403_FORBIDDEN)

        communities = Community.objects.filter(owner=request.user).prefetch_related('memberships')
        courses = Course.objects.filter(creator=request.user).select_related('community')

        my_communities = CommunityListSerializer(communities, many=True).data
        my_courses = CourseListSerializer(courses, many=True).data

        total_members = sum(c['member_count'] for c in my_communities if isinstance(c.get('member_count'), (int, float)))
        stats = {
            'total_members': total_members,
            'total_communities': len(my_communities),
            'total_courses': len(my_courses),
        }

        return Response({
            'my_communities': my_communities,
            'my_courses': my_courses,
            'stats': stats,
        })


class CommunityViewSet(viewsets.ModelViewSet):
    queryset = Community.objects.all()
    lookup_field = 'slug'
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['category', 'is_basic']

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsAuthenticated(), IsCreator()]
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.action == 'create':
            return CommunityCreateSerializer
        if self.action in ('retrieve', 'update', 'partial_update'):
            return CommunityDetailSerializer
        return CommunityListSerializer

    def perform_create(self, serializer):
        community = serializer.save(owner=self.request.user)
        from .models import Channel
        for name, ctype, category, order in [('general', 'TEXT', 'general', 0), ('announcements', 'ANNOUNCEMENT', 'general', 1), ('resources', 'RESOURCE', 'general', 2)]:
            Channel.objects.get_or_create(
                community=community, slug=f'{community.slug}-{name}',
                defaults={'name': name, 'channel_type': ctype, 'category': category, 'order': order}
            )

    def perform_destroy(self, instance):
        if instance.owner_id != self.request.user.id:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('You can only delete your own communities')
        super().perform_destroy(instance)

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action == 'list':
            if self.request.user.is_authenticated and self.request.query_params.get('mine') == '1':
                return qs.filter(owner=self.request.user)
            return qs.filter(is_public=True)
        return qs

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def join(self, request, slug=None):
        community = self.get_object()
        user = request.user
        transaction_id = request.data.get('transaction_id')

        if can_access_community(user, community):
            if user.is_premium_member and community.is_basic:
                CommunityMembership.objects.get_or_create(
                    user=user, community=community,
                    defaults={'paid_status': CommunityMembership.PaidStatus.FREE}
                )
                return Response({'status': 'joined', 'message': 'Joined (premium access)'})
            if community.membership_fee == 0:
                CommunityMembership.objects.get_or_create(
                    user=user, community=community,
                    defaults={'paid_status': CommunityMembership.PaidStatus.FREE}
                )
                return Response({'status': 'joined'})
            if community.membership_fee > 0:
                if transaction_id:
                    if verify_transaction_from_finance(
                        transaction_id, community.id, user.id, community.membership_fee
                    ):
                        CommunityMembership.objects.get_or_create(
                            user=user, community=community,
                            defaults={'paid_status': CommunityMembership.PaidStatus.PAID}
                        )
                        return Response({'status': 'joined', 'message': 'Joined (payment verified)'})
                    return Response(
                        {'error': 'Invalid or unverified transaction'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                return Response(
                    {'status': 'payment_required', 'amount': str(community.membership_fee), 'communityId': community.id, 'ownerId': community.owner_id},
                    status=status.HTTP_402_PAYMENT_REQUIRED
                )
        return Response({'error': 'Cannot join'}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def leave(self, request, slug=None):
        community = self.get_object()
        CommunityMembership.objects.filter(user=request.user, community=community).delete()
        return Response({'status': 'left'})

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated])
    def is_member(self, request, slug=None):
        """Lightweight membership check - returns 200 with is_member, no 403."""
        community = self.get_object()
        return Response({'is_member': is_active_member(request.user, community)})

    @action(detail=True, methods=['get', 'post'], permission_classes=[IsAuthenticated])
    def channels(self, request, slug=None):
        community = self.get_object()
        if not is_active_member(request.user, community):
            return Response({'error': 'Membership required'}, status=status.HTTP_403_FORBIDDEN)
        if request.method == 'POST':
            if community.owner_id != request.user.id:
                return Response({'error': 'Only owner can add channels'}, status=status.HTTP_403_FORBIDDEN)
            name = (request.data.get('name') or '').strip()
            if not name:
                return Response({'error': 'name required'}, status=status.HTTP_400_BAD_REQUEST)
            from django.utils.text import slugify
            base = slugify(name) or 'channel'
            ch_slug = f'{community.slug}-{base}'
            n = 0
            while Channel.objects.filter(community=community, slug=ch_slug).exists():
                n += 1
                ch_slug = f'{community.slug}-{base}-{n}'
            order = Channel.objects.filter(community=community).count()
            ch = Channel.objects.create(
                community=community, name=name, slug=ch_slug,
                channel_type=request.data.get('channel_type', 'TEXT'),
                category=request.data.get('category', 'general'),
                order=order
            )
            return Response(ChannelSerializer(ch).data, status=status.HTTP_201_CREATED)
        channels = Channel.objects.filter(community=community).order_by('category', 'order', 'name')
        return Response(ChannelSerializer(channels, many=True).data)

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated])
    def members(self, request, slug=None):
        community = self.get_object()
        if not is_active_member(request.user, community):
            return Response({'error': 'Membership required'}, status=status.HTTP_403_FORBIDDEN)
        memberships = CommunityMembership.objects.filter(community=community).select_related('user').order_by('-is_admin', 'joined_at')
        result = [{'user': UserSerializer(community.owner).data, 'role_label': 'Admin'}]
        for m in memberships:
            if m.user_id != community.owner_id:
                result.append({'user': UserSerializer(m.user).data, 'role_label': 'Moderator' if m.is_admin else 'Member'})
        return Response(result)

    @action(detail=True, methods=['get', 'post'], url_path='channels/(?P<channel_id>[^/.]+)/messages',
            permission_classes=[IsAuthenticated])
    def channel_messages(self, request, slug=None, channel_id=None):
        community = self.get_object()
        if not is_active_member(request.user, community):
            return Response({'error': 'Membership required'}, status=status.HTTP_403_FORBIDDEN)
        try:
            channel = Channel.objects.get(community=community, id=channel_id)
        except Channel.DoesNotExist:
            return Response({'error': 'Channel not found'}, status=status.HTTP_404_NOT_FOUND)
        if request.method == 'GET':
            limit = min(int(request.query_params.get('limit', 50)), 100)
            offset = int(request.query_params.get('offset', 0))
            messages = channel.messages.select_related('author').order_by('-created_at')[offset:offset + limit]
            messages = list(reversed(messages))
            return Response(ChannelMessageSerializer(messages, many=True, context={'request': request}).data)
        content = (request.data.get('content') or '').strip()
        if not content:
            return Response({'error': 'Content required'}, status=status.HTTP_400_BAD_REQUEST)
        msg = ChannelMessage.objects.create(channel=channel, author=request.user, content=content)
        return Response(ChannelMessageSerializer(msg, context={'request': request}).data, status=status.HTTP_201_CREATED)


class PostViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return Post.objects.select_related('author', 'community').prefetch_related('media', 'likes', 'comments')

    def get_serializer_class(self):
        if self.action == 'create':
            return PostCreateSerializer
        return PostListSerializer

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def feed(self, request):
        limit = min(int(request.query_params.get('limit', 50)), 100)
        offset = int(request.query_params.get('offset', 0))
        posts = get_feed_posts(request.user, limit=limit, offset=offset)
        total = get_feed_count(request.user)
        ser = PostListSerializer(posts, many=True, context={'request': request})
        return Response({'results': ser.data, 'total': total})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        post = self.get_object()
        _, created = PostLike.objects.get_or_create(user=request.user, post=post)
        return Response({'liked': True, 'count': post.likes.count()})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def unlike(self, request, pk=None):
        post = self.get_object()
        PostLike.objects.filter(user=request.user, post=post).delete()
        return Response({'liked': False, 'count': post.likes.count()})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def comment(self, request, pk=None):
        post = self.get_object()
        content = request.data.get('content', '').strip()
        if not content:
            return Response({'error': 'Content required'}, status=status.HTTP_400_BAD_REQUEST)
        c = PostComment.objects.create(user=request.user, post=post, content=content)
        return Response({'id': c.id, 'count': post.comments.count()})

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated])
    def comments(self, request, pk=None):
        post = self.get_object()
        comments = post.comments.select_related('user').order_by('created_at')
        ser = PostCommentListSerializer(comments, many=True)
        return Response(ser.data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def add_media(self, request, pk=None):
        """Add image or video to post. Expects multipart: file, media_type (IMAGE|VIDEO)."""
        post = self.get_object()
        if post.author != request.user:
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        f = request.FILES.get('file')
        if not f:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        media_type = request.data.get('media_type', 'IMAGE')
        if media_type not in ('IMAGE', 'VIDEO'):
            media_type = 'IMAGE'
        order = PostMedia.objects.filter(post=post).count()
        pm = PostMedia.objects.create(post=post, media_type=media_type, file=f, order=order)
        return Response({'id': pm.id, 'media_type': media_type})


class ChallengeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Challenge.objects.select_related('creator', 'community')
    serializer_class = ChallengeSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['community']

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def submit(self, request, pk=None):
        challenge = self.get_object()
        sub, _ = ChallengeSubmission.objects.update_or_create(
            user=request.user, challenge=challenge,
            defaults={'submission_url': request.data.get('submission_url', ''),
                      'notes': request.data.get('notes', '')}
        )
        return Response({'status': 'submitted', 'id': sub.id})


class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.select_related('creator', 'community').prefetch_related(
        'videos', 'modules__lessons__videos', 'modules__lessons__documents', 'enrollments'
    )
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['community', 'creator', 'is_published']

    def get_serializer_class(self):
        if self.action in ('retrieve', 'update', 'partial_update'):
            return CourseDetailSerializer
        return CourseListSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsAuthenticated(), IsCreator()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)

    def perform_destroy(self, instance):
        if instance.creator_id != self.request.user.id:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('You can only delete your own courses')
        super().perform_destroy(instance)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def enroll(self, request, pk=None):
        course = self.get_object()
        logger.info('enroll request: course_id=%s user_id=%s data=%s', pk, request.user.id, request.data)

        # Role check: Creators cannot enroll in their own courses; they manage via Creator Dashboard
        if request.user.role == User.Role.COMMUNITY_OWNER and course.creator_id == request.user.id:
            return Response(
                {'error': 'Creators cannot enroll in their own courses. Manage via the Creator Dashboard.'},
                status=status.HTTP_403_FORBIDDEN
            )

        raw_tx = request.data.get('transaction_id')
        transaction_id = None
        if raw_tx is not None:
            if isinstance(raw_tx, (int, float)) and not isinstance(raw_tx, bool):
                transaction_id = int(raw_tx)
            elif isinstance(raw_tx, str) and raw_tx.strip():
                try:
                    transaction_id = int(raw_tx) if raw_tx.isdigit() else raw_tx.strip()
                except (TypeError, ValueError):
                    transaction_id = raw_tx.strip()
        price = course.price or Decimal('0')
        from django.conf import settings as django_settings
        skip_verify = getattr(django_settings, 'SKIP_COURSE_VERIFY', False) or django_settings.DEBUG
        if price > 0 and not skip_verify:
            if not transaction_id:
                logger.warning('enroll: paid course %s missing transaction_id', pk)
                return Response(
                    {'error': 'Transaction ID is required', 'status': 'payment_required', 'amount': str(price),
                     'courseId': course.id, 'creatorId': course.creator_id},
                    status=status.HTTP_400_BAD_REQUEST
                )
            verified = verify_course_purchase_from_finance(
                transaction_id, course.id, request.user.id, price
            )
            if not verified:
                logger.warning('enroll: verification failed course=%s tx=%s', pk, transaction_id)
                return Response(
                    {'error': 'Invalid or unverified transaction. Ensure the marketplace service (port 8082) is running.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        CourseEnrollment.objects.get_or_create(user=request.user, course=course)
        return Response({'status': 'enrolled'})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def complete(self, request, pk=None):
        """Mark course complete and award Skill Badge if linked."""
        course = self.get_object()
        enrollment, _ = CourseEnrollment.objects.get_or_create(user=request.user, course=course)
        badges_awarded = []
        for sb in SkillBadge.objects.filter(course=course):
            _, created = UserSkillBadge.objects.get_or_create(
                user=request.user, skill_badge=sb, defaults={'course': course}
            )
            if created:
                badges_awarded.append(sb.slug)
        return Response({'status': 'completed', 'skill_badges_awarded': badges_awarded})

    @action(detail=True, methods=['post'], url_path='modules', permission_classes=[IsAuthenticated])
    def add_module(self, request, pk=None):
        """Creator: add module to course."""
        course = self.get_object()
        if course.creator_id != request.user.id:
            return Response({'error': 'Not your course'}, status=status.HTTP_403_FORBIDDEN)
        title = (request.data.get('title') or '').strip()
        if not title:
            return Response({'error': 'Title required'}, status=status.HTTP_400_BAD_REQUEST)
        order = CourseModule.objects.filter(course=course).count()
        mod = CourseModule.objects.create(course=course, title=title, order=order)
        return Response({'id': mod.id, 'title': mod.title, 'order': mod.order}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='modules/(?P<module_id>[^/.]+)/lessons', permission_classes=[IsAuthenticated])
    def add_lesson(self, request, pk=None, module_id=None):
        """Creator: add lesson to module."""
        course = self.get_object()
        if course.creator_id != request.user.id:
            return Response({'error': 'Not your course'}, status=status.HTTP_403_FORBIDDEN)
        try:
            mod = CourseModule.objects.get(course=course, id=module_id)
        except CourseModule.DoesNotExist:
            return Response({'error': 'Module not found'}, status=status.HTTP_404_NOT_FOUND)
        title = (request.data.get('title') or '').strip()
        if not title:
            return Response({'error': 'Title required'}, status=status.HTTP_400_BAD_REQUEST)
        order = CourseLesson.objects.filter(module=mod).count()
        les = CourseLesson.objects.create(module=mod, title=title, order=order)
        return Response({'id': les.id, 'title': les.title, 'order': les.order}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='modules/(?P<module_id>[^/.]+)/lessons/(?P<lesson_id>[^/.]+)/videos', permission_classes=[IsAuthenticated])
    def add_lesson_video(self, request, pk=None, module_id=None, lesson_id=None):
        """Creator: add video to lesson."""
        course = self.get_object()
        if course.creator_id != request.user.id:
            return Response({'error': 'Not your course'}, status=status.HTTP_403_FORBIDDEN)
        try:
            les = CourseLesson.objects.get(module__course=course, module_id=module_id, id=lesson_id)
        except CourseLesson.DoesNotExist:
            return Response({'error': 'Lesson not found'}, status=status.HTTP_404_NOT_FOUND)
        video_url = (request.data.get('video_url') or '').strip()
        title = (request.data.get('title') or les.title).strip()
        if not video_url:
            return Response({'error': 'video_url required'}, status=status.HTTP_400_BAD_REQUEST)
        order = LessonVideo.objects.filter(lesson=les).count()
        vid = LessonVideo.objects.create(lesson=les, title=title, video_url=video_url, order=order)
        return Response({'id': vid.id, 'title': vid.title, 'video_url': vid.video_url}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='modules/(?P<module_id>[^/.]+)/lessons/(?P<lesson_id>[^/.]+)/documents',
            permission_classes=[IsAuthenticated])
    def add_lesson_document(self, request, pk=None, module_id=None, lesson_id=None):
        """Creator: add PDF/document to lesson."""
        course = self.get_object()
        if course.creator_id != request.user.id:
            return Response({'error': 'Not your course'}, status=status.HTTP_403_FORBIDDEN)
        try:
            les = CourseLesson.objects.get(module__course=course, module_id=module_id, id=lesson_id)
        except CourseLesson.DoesNotExist:
            return Response({'error': 'Lesson not found'}, status=status.HTTP_404_NOT_FOUND)
        f = request.FILES.get('file')
        if not f:
            return Response({'error': 'file required'}, status=status.HTTP_400_BAD_REQUEST)
        title = (request.data.get('title') or f.name).strip()
        order = LessonDocument.objects.filter(lesson=les).count()
        doc = LessonDocument.objects.create(lesson=les, title=title, file=f, order=order)
        return Response({'id': doc.id, 'title': doc.title}, status=status.HTTP_201_CREATED)


class EventViewSet(viewsets.ModelViewSet):
    queryset = Event.objects.select_related('community', 'creator').prefetch_related('registrations')
    serializer_class = EventSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['community', 'event_type']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsAuthenticated(), IsCreator()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def register(self, request, pk=None):
        event = self.get_object()
        EventRegistration.objects.get_or_create(user=request.user, event=event)
        return Response({'status': 'registered'})


class SearchView(generics.GenericAPIView):
    permission_classes = [AllowAny]

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        kind = request.query_params.get('filter', 'all')
        if not q:
            return Response({'communities': [], 'events': [], 'members': []})

        communities = []
        events = []
        members = []

        if kind in ('all', 'communities'):
            communities = Community.objects.filter(
                Q(name__icontains=q) | Q(description__icontains=q) | Q(category__icontains=q)
            ).filter(is_public=True)[:20]
            communities = CommunityListSerializer(communities, many=True).data

        if kind in ('all', 'events'):
            from .models import Event
            evs = Event.objects.filter(Q(title__icontains=q) | Q(description__icontains=q))[:20]
            events = EventSerializer(evs, many=True).data

        if kind in ('all', 'members'):
            from django.contrib.auth import get_user_model
            User = get_user_model()
            us = User.objects.filter(
                Q(full_name__icontains=q) | Q(email__icontains=q)
            )[:20]
            from .serializers import UserSerializer
            members = UserSerializer(us, many=True).data

        return Response({'communities': communities, 'events': events, 'members': members})


class ArticleViewSet(viewsets.ModelViewSet):
    queryset = Article.objects.select_related('author', 'community')
    serializer_class = ArticleSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['community', 'author', 'is_published']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class ShortVideoViewSet(viewsets.ModelViewSet):
    queryset = ShortVideo.objects.select_related('author', 'community')
    serializer_class = ShortVideoSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['community', 'author', 'is_published']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
