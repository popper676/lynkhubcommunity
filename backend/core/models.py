"""
Core models: User, Community, Post, Challenge, Course, Event, Membership.
"""
from decimal import Decimal
from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.SUPER_ADMIN)
        if extra_fields.get('role') != User.Role.SUPER_ADMIN:
            raise ValueError('Superuser must have SUPER_ADMIN role.')
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    """Custom user with roles and premium flag."""
    class Role(models.TextChoices):
        SUPER_ADMIN = 'SUPER_ADMIN', 'Super Admin'
        COMMUNITY_OWNER = 'COMMUNITY_OWNER', 'Community Owner'
        MODERATOR = 'MODERATOR', 'Moderator'
        MEMBER = 'MEMBER', 'Member'

    username = None
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=255, blank=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.MEMBER)
    is_premium_member = models.BooleanField(default=False)
    bio = models.TextField(blank=True)
    location = models.CharField(max_length=255, blank=True)
    github_url = models.URLField(blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    platform_profile_link = models.URLField(blank=True, help_text='Public profile for job applications')
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = UserManager()

    def __str__(self):
        return self.email

    @property
    def display_name(self):
        return self.full_name or self.email.split('@')[0]

    @property
    def handle(self):
        return f"@{self.email.split('@')[0].lower().replace('.', '')}"


class Community(models.Model):
    """Industry-specific hubs."""
    class Category(models.TextChoices):
        TECH = 'TECH', 'Tech'
        CREATIVE = 'CREATIVE', 'Creative'
        BUSINESS = 'BUSINESS', 'Business'

    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField()
    membership_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0'))
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.TECH)
    icon = models.CharField(max_length=50, blank=True, default='💻')
    cover_image = models.ImageField(upload_to='communities/', blank=True, null=True)
    is_public = models.BooleanField(default=True)
    is_basic = models.BooleanField(default=True, help_text='Basic communities are free for PREMIUM_MEMBER')
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='owned_communities')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Communities'

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug and self.name:
            from django.utils.text import slugify
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)


class CommunityMembership(models.Model):
    """Membership of a user in a community with paid status."""
    class PaidStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        PAID = 'PAID', 'Paid'
        FREE = 'FREE', 'Free'

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='community_memberships')
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='memberships')
    is_admin = models.BooleanField(default=False)
    paid_status = models.CharField(max_length=20, choices=PaidStatus.choices, default=PaidStatus.FREE)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'community')

    def __str__(self):
        return f"{self.user} in {self.community}"


class Channel(models.Model):
    """Discord-style channel within a community."""
    class ChannelType(models.TextChoices):
        TEXT = 'TEXT', 'Text'
        ANNOUNCEMENT = 'ANNOUNCEMENT', 'Announcement'
        RESOURCE = 'RESOURCE', 'Resource'

    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='channels')
    name = models.CharField(max_length=80)
    slug = models.SlugField(max_length=80)
    channel_type = models.CharField(max_length=20, choices=ChannelType.choices, default=ChannelType.TEXT)
    category = models.CharField(max_length=80, blank=True, default='general')
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('community', 'slug')
        ordering = ['category', 'order', 'name']

    def __str__(self):
        return f"#{self.name} ({self.community.name})"


class ChannelMessage(models.Model):
    """Chat message in a channel with optional media."""
    channel = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name='messages')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='channel_messages')
    content = models.TextField()
    attachment = models.FileField(upload_to='channel_attachments/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.author}: {self.content[:30]}"


class Post(models.Model):
    """X-style post with text and media."""
    class PostType(models.TextChoices):
        TEXT = 'TEXT', 'Text'
        ANNOUNCEMENT = 'ANNOUNCEMENT', 'Announcement'
        QUESTION = 'QUESTION', 'Question'
        SUCCESS_STORY = 'SUCCESS_STORY', 'Success Story'

    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='posts')
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='posts', null=True, blank=True)
    post_type = models.CharField(max_length=20, choices=PostType.choices, default=PostType.TEXT)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.author} - {self.content[:50]}"


class PostMedia(models.Model):
    """Images or videos attached to a post."""
    class MediaType(models.TextChoices):
        IMAGE = 'IMAGE', 'Image'
        VIDEO = 'VIDEO', 'Video'

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='media')
    media_type = models.CharField(max_length=10, choices=MediaType.choices)
    file = models.FileField(upload_to='posts/')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']


class PostLike(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='post_likes')
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'post')


class PostComment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='post_comments')
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class Challenge(models.Model):
    """Time-bound challenge/task."""
    title = models.CharField(max_length=255)
    description = models.TextField()
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='challenges', null=True, blank=True)
    start_date = models.DateTimeField()
    end_date = models.DateTimeField()
    creator = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_challenges')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-start_date']

    def __str__(self):
        return self.title


class ChallengeSubmission(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='challenge_submissions')
    challenge = models.ForeignKey(Challenge, on_delete=models.CASCADE, related_name='submissions')
    submission_url = models.URLField(blank=True)
    notes = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'challenge')


class Course(models.Model):
    """Video-based learning course."""
    title = models.CharField(max_length=255)
    description = models.TextField()
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='courses', null=True, blank=True)
    creator = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_courses')
    thumbnail = models.ImageField(upload_to='courses/', blank=True, null=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0'))
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class CourseVideo(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='videos')
    title = models.CharField(max_length=255)
    video_url = models.URLField()
    duration_seconds = models.PositiveIntegerField(default=0)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']


class CourseModule(models.Model):
    """Structured module within a course."""
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='modules')
    title = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.course.title} - {self.title}"


class CourseLesson(models.Model):
    """Lesson within a module."""
    module = models.ForeignKey(CourseModule, on_delete=models.CASCADE, related_name='lessons')
    title = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return self.title


class LessonDocument(models.Model):
    """PDF or document attached to a lesson."""
    lesson = models.ForeignKey(CourseLesson, on_delete=models.CASCADE, related_name='documents')
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='lesson_docs/')
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order']


class LessonVideo(models.Model):
    """Video URL (YouTube/Vimeo) for a lesson."""
    lesson = models.ForeignKey(CourseLesson, on_delete=models.CASCADE, related_name='videos')
    title = models.CharField(max_length=255)
    video_url = models.URLField()
    duration_seconds = models.PositiveIntegerField(default=0)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order']


class CreatorProfile(models.Model):
    """Profile for users who switch to Creator role."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='creator_profile')
    bio = models.TextField(blank=True)
    expertise = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"CreatorProfile: {self.user.email}"


class CourseEnrollment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='course_enrollments')
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='enrollments')
    enrolled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'course')


class Event(models.Model):
    """Community events."""
    title = models.CharField(max_length=255)
    description = models.TextField()
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='events', null=True, blank=True)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    location = models.CharField(max_length=255)
    event_type = models.CharField(max_length=50, default='Workshop')
    creator = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_events')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-start_time']

    def __str__(self):
        return self.title


class EventRegistration(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='event_registrations')
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations')
    attended = models.BooleanField(default=False)
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'event')


class Article(models.Model):
    """Long-form professional insights from experts."""
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True, blank=True)
    content = models.TextField()
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='articles')
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='articles', null=True, blank=True)
    cover_image = models.ImageField(upload_to='articles/', blank=True, null=True)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug and self.title:
            from django.utils.text import slugify
            self.slug = slugify(self.title)
        super().save(*args, **kwargs)


class ShortVideo(models.Model):
    """Quick learning video clips from experts."""
    title = models.CharField(max_length=255)
    video_url = models.URLField()
    thumbnail = models.ImageField(upload_to='short_videos/', blank=True, null=True)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='short_videos')
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='short_videos', null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class SkillBadge(models.Model):
    """Badge earned by completing a course - used for job matching."""
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='skill_badges', null=True, blank=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


class UserSkillBadge(models.Model):
    """User's earned skill badges (from course completion)."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='skill_badges')
    skill_badge = models.ForeignKey(SkillBadge, on_delete=models.CASCADE, related_name='users')
    earned_at = models.DateTimeField(auto_now_add=True)
    course = models.ForeignKey(Course, on_delete=models.SET_NULL, null=True, blank=True, related_name='awarded_badges')

    class Meta:
        unique_together = ('user', 'skill_badge')
