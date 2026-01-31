from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    User, Community, CommunityMembership, Channel, ChannelMessage,
    Post, PostMedia, PostLike, PostComment,
    Challenge, ChallengeSubmission, Course, CourseVideo, CourseModule, CourseLesson,
    LessonDocument, LessonVideo, CreatorProfile, CourseEnrollment,
    Event, EventRegistration, Article, ShortVideo, SkillBadge, UserSkillBadge,
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('email', 'full_name', 'role', 'is_premium_member', 'is_active')
    search_fields = ('email', 'full_name')
    ordering = ('-created_at',)
    filter_horizontal = ()
    list_filter = ('role', 'is_premium_member', 'is_staff')
    fieldsets = BaseUserAdmin.fieldsets + (
        (None, {'fields': ('full_name', 'role', 'is_premium_member', 'bio', 'location', 'github_url')}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        (None, {'fields': ('email', 'full_name', 'role')}),
    )


@admin.register(Community)
class CommunityAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'owner', 'category', 'membership_fee', 'is_basic', 'is_public')
    list_filter = ('is_basic', 'is_public')
    search_fields = ('name', 'description')
    prepopulated_fields = {'slug': ('name',)}


admin.site.register(CommunityMembership)
admin.site.register(Channel)
admin.site.register(ChannelMessage)
admin.site.register(Post)
admin.site.register(PostMedia)
admin.site.register(PostLike)
admin.site.register(PostComment)
admin.site.register(Challenge)
admin.site.register(ChallengeSubmission)
admin.site.register(Course)
admin.site.register(CourseVideo)
admin.site.register(CourseModule)
admin.site.register(CourseLesson)
admin.site.register(LessonDocument)
admin.site.register(LessonVideo)
admin.site.register(CreatorProfile)
admin.site.register(CourseEnrollment)
admin.site.register(Event)
admin.site.register(EventRegistration)
admin.site.register(Article)
admin.site.register(ShortVideo)
admin.site.register(SkillBadge)
admin.site.register(UserSkillBadge)
