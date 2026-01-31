"""
DRF serializers for core models.
"""
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    Community, CommunityMembership, Channel, ChannelMessage,
    Post, PostMedia, PostLike, PostComment,
    Challenge, ChallengeSubmission, Course, CourseVideo, CourseModule, CourseLesson,
    LessonDocument, LessonVideo, CourseEnrollment,
    Event, EventRegistration, Article, ShortVideo, SkillBadge, UserSkillBadge,
)

User = get_user_model()


# ---- Auth ----
class SkillBadgeSerializer(serializers.ModelSerializer):
    class Meta:
        model = SkillBadge
        fields = ('id', 'name', 'slug', 'description')


class UserSerializer(serializers.ModelSerializer):
    handle = serializers.ReadOnlyField()
    display_name = serializers.ReadOnlyField()
    skill_badges = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'email', 'full_name', 'display_name', 'handle',
            'role', 'is_premium_member', 'bio', 'location', 'github_url',
            'avatar', 'platform_profile_link', 'skill_badges', 'created_at',
        )
        read_only_fields = ('role', 'is_premium_member')

    def get_skill_badges(self, obj):
        badges = UserSkillBadge.objects.filter(user=obj).select_related('skill_badge')
        return [SkillBadgeSerializer(b.skill_badge).data for b in badges]


class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    full_name = serializers.CharField(required=False, allow_blank=True, default='')
    role = serializers.ChoiceField(
        choices=[User.Role.MEMBER, User.Role.COMMUNITY_OWNER],
        default=User.Role.MEMBER,
        required=False,
        help_text='Join as Member or Creator (Community Owner)'
    )

    class Meta:
        model = User
        fields = ('email', 'password', 'full_name', 'role')

    def validate_email(self, value):
        from django.contrib.auth import get_user_model
        if get_user_model().objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value.lower().strip()

    def validate_password(self, value):
        from django.contrib.auth.password_validation import validate_password as django_validate_password
        from django.core.exceptions import ValidationError as DjangoValidationError
        try:
            django_validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.messages[0] if e.messages else 'Invalid password')
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


# ---- Channel & Messages ----
class ChannelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Channel
        fields = ('id', 'name', 'slug', 'channel_type', 'category', 'order')


class ChannelMessageSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    attachment_url = serializers.SerializerMethodField()

    class Meta:
        model = ChannelMessage
        fields = ('id', 'author', 'content', 'attachment_url', 'created_at')

    def get_attachment_url(self, obj):
        if obj.attachment:
            req = self.context.get('request')
            if req:
                return req.build_absolute_uri(obj.attachment.url)
            return obj.attachment.url
        return None


class ChannelMessageCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChannelMessage
        fields = ('content',)

    def create(self, validated_data):
        return ChannelMessage.objects.create(
            channel=self.context['channel'],
            author=self.context['request'].user,
            **validated_data
        )


class CommunityMemberSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    role_label = serializers.SerializerMethodField()

    class Meta:
        model = CommunityMembership
        fields = ('user', 'is_admin', 'paid_status', 'role_label', 'joined_at')

    def get_role_label(self, obj):
        if obj.community.owner_id == obj.user_id:
            return 'Admin'
        if obj.is_admin:
            return 'Moderator'
        return 'Member'


# ---- Community ----
class CommunityListSerializer(serializers.ModelSerializer):
    member_count = serializers.SerializerMethodField()
    entry_fee = serializers.SerializerMethodField()

    def get_entry_fee(self, obj):
        return obj.membership_fee

    class Meta:
        model = Community
        fields = ('id', 'name', 'slug', 'description', 'membership_fee', 'entry_fee', 'category', 'icon', 'member_count', 'is_basic')

    def get_member_count(self, obj):
        return obj.memberships.count()


class CommunityDetailSerializer(CommunityListSerializer):
    owner = UserSerializer(read_only=True)

    class Meta(CommunityListSerializer.Meta):
        fields = CommunityListSerializer.Meta.fields + ('owner', 'cover_image', 'is_public', 'created_at')


class CommunityCreateSerializer(serializers.ModelSerializer):
    entry_fee = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, write_only=True)

    class Meta:
        model = Community
        fields = ('name', 'description', 'membership_fee', 'entry_fee', 'category', 'icon', 'is_public', 'is_basic')

    def create(self, validated_data):
        entry_fee = validated_data.pop('entry_fee', None)
        if entry_fee is not None:
            validated_data['membership_fee'] = entry_fee
        return super().create(validated_data)


# ---- Post ----
class PostMediaSerializer(serializers.ModelSerializer):
    file = serializers.SerializerMethodField()

    class Meta:
        model = PostMedia
        fields = ('id', 'media_type', 'file', 'order')

    def get_file(self, obj):
        if obj.file:
            request = self.context.get('request')
            url = obj.file.url
            if not url:
                return None
            if request:
                path = url if url.startswith('/') else '/' + url
                return request.build_absolute_uri(path)
            return url
        return None


class PostCommentListSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = PostComment
        fields = ('id', 'user', 'content', 'created_at')


class PostListSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    media = PostMediaSerializer(many=True, read_only=True)
    like_count = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    community_name = serializers.CharField(source='community.name', read_only=True)

    class Meta:
        model = Post
        fields = (
            'id', 'author', 'community', 'community_name', 'post_type', 'content',
            'media', 'like_count', 'comment_count', 'is_liked', 'created_at',
        )

    def get_like_count(self, obj):
        return obj.likes.count()

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(user=request.user).exists()


class PostCreateSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(read_only=True)
    content = serializers.CharField(required=True, allow_blank=False)
    community = serializers.PrimaryKeyRelatedField(queryset=Community.objects.all(), required=False, allow_null=True)
    post_type = serializers.CharField(required=False, default='TEXT')

    class Meta:
        model = Post
        fields = ('id', 'community', 'post_type', 'content')

    def validate_content(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError('Content is required.')
        return value.strip()


# ---- Challenge ----
class ChallengeSerializer(serializers.ModelSerializer):
    submission_count = serializers.SerializerMethodField()

    class Meta:
        model = Challenge
        fields = ('id', 'title', 'description', 'community', 'start_date', 'end_date', 'creator', 'submission_count')

    def get_submission_count(self, obj):
        return obj.submissions.count()


# ---- Course ----
class CourseVideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseVideo
        fields = ('id', 'title', 'video_url', 'duration_seconds', 'order')


class LessonVideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = LessonVideo
        fields = ('id', 'title', 'video_url', 'duration_seconds', 'order')


class LessonDocumentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = LessonDocument
        fields = ('id', 'title', 'file_url', 'order')

    def get_file_url(self, obj):
        if obj.file and hasattr(obj.file, 'url'):
            req = self.context.get('request')
            return req.build_absolute_uri(obj.file.url) if req else obj.file.url
        return None


class CourseLessonSerializer(serializers.ModelSerializer):
    videos = LessonVideoSerializer(many=True, read_only=True)
    documents = LessonDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = CourseLesson
        fields = ('id', 'title', 'order', 'videos', 'documents')


class CourseModuleSerializer(serializers.ModelSerializer):
    lessons = CourseLessonSerializer(many=True, read_only=True)

    class Meta:
        model = CourseModule
        fields = ('id', 'title', 'order', 'lessons')


class CourseListSerializer(serializers.ModelSerializer):
    creator = UserSerializer(read_only=True)
    video_count = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = ('id', 'title', 'description', 'price', 'thumbnail', 'creator', 'video_count', 'is_published')

    def get_video_count(self, obj):
        return obj.videos.count()


class CourseDetailSerializer(CourseListSerializer):
    videos = CourseVideoSerializer(many=True, read_only=True)
    modules = CourseModuleSerializer(many=True, read_only=True)
    is_enrolled = serializers.SerializerMethodField()

    class Meta(CourseListSerializer.Meta):
        fields = CourseListSerializer.Meta.fields + ('videos', 'modules', 'community', 'created_at', 'is_enrolled')

    def get_is_enrolled(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.enrollments.filter(user=request.user).exists()


# ---- Event ----
class EventSerializer(serializers.ModelSerializer):
    registration_count = serializers.SerializerMethodField()
    community_name = serializers.CharField(source='community.name', read_only=True)

    class Meta:
        model = Event
        fields = (
            'id', 'title', 'description', 'community', 'community_name',
            'start_time', 'end_time', 'location', 'event_type', 'registration_count',
        )

    def get_registration_count(self, obj):
        return obj.registrations.count()


# ---- Article & ShortVideo ----
class ArticleSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)

    class Meta:
        model = Article
        fields = ('id', 'title', 'slug', 'content', 'author', 'community', 'cover_image', 'is_published', 'created_at')


class ShortVideoSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)

    class Meta:
        model = ShortVideo
        fields = ('id', 'title', 'video_url', 'thumbnail', 'author', 'community', 'duration_seconds', 'is_published', 'created_at')


# ---- Membership ----
class CommunityMembershipSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    community = CommunityListSerializer(read_only=True)

    class Meta:
        model = CommunityMembership
        fields = ('id', 'user', 'community', 'is_admin', 'paid_status', 'joined_at')
