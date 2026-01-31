"""
Seed sample communities and courses for a specific creator (for dashboard testing).
Run: python manage.py seed_creator_content --email=creator@lynkhub.com
Or:  python manage.py seed_creator_content --user-id=2
Creates 2 communities and 3 courses with modules, lessons, video URLs.
"""
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from core.models import (
    User, Community, Channel, Course, CourseModule, CourseLesson,
    LessonVideo, CourseVideo, CreatorProfile,
)


class Command(BaseCommand):
    help = 'Seed 2 communities and 3 courses for a creator (by email or user-id)'

    def add_arguments(self, parser):
        parser.add_argument('--email', type=str, help='Creator email')
        parser.add_argument('--user-id', type=int, help='Creator user ID')

    def handle(self, *args, **options):
        email = options.get('email')
        user_id = options.get('user_id')

        if not email and not user_id:
            self.stdout.write(self.style.ERROR('Provide --email or --user-id'))
            return

        if email:
            try:
                user = User.objects.get(email__iexact=email)
            except User.DoesNotExist:
                self.stdout.write(self.style.ERROR(f'User with email {email} not found'))
                return
        else:
            try:
                user = User.objects.get(id=user_id)
            except User.DoesNotExist:
                self.stdout.write(self.style.ERROR(f'User with id {user_id} not found'))
                return

        if user.role != User.Role.COMMUNITY_OWNER:
            user.role = User.Role.COMMUNITY_OWNER
            user.save(update_fields=['role'])
            CreatorProfile.objects.get_or_create(user=user)
            self.stdout.write(f'Updated {user.email} to CREATOR role')

        base_slug = f"creator-{user.id}-{slugify(user.email.split('@')[0])[:12]}" or f'creator-{user.id}'

        communities_data = [
            (f'{user.display_name}\'s Tech Hub', f'{base_slug}-tech', 'TECH', '💻', 'Build and learn together.', 0),
            (f'{user.display_name}\'s Creative Space', f'{base_slug}-creative', 'CREATIVE', '🎨', 'Design and create.', 0),
        ]

        for name, slug, cat, icon, desc, fee in communities_data:
            comm, created = Community.objects.get_or_create(
                slug=slug,
                defaults={
                    'name': name, 'category': cat, 'icon': icon,
                    'description': desc, 'membership_fee': Decimal(str(fee)),
                    'owner': user, 'is_public': True, 'is_basic': fee == 0
                }
            )
            if created:
                for ch_name, ctype, category, order in [
                    ('general', 'TEXT', 'general', 0),
                    ('announcements', 'ANNOUNCEMENT', 'general', 1),
                    ('resources', 'RESOURCE', 'general', 2),
                ]:
                    Channel.objects.get_or_create(
                        community=comm, slug=f'{comm.slug}-{ch_name}',
                        defaults={'name': ch_name, 'channel_type': ctype, 'category': category, 'order': order}
                    )
                self.stdout.write(f'  Created community: {name}')

        courses_data = [
            ('Python for Beginners', 'Learn Python from scratch', Decimal('0'), [
                ('Getting Started', [('Introduction', 'https://www.youtube.com/watch?v=_uQrJ0TkZlc', 600)]),
                ('Core Concepts', [('Variables', 'https://www.youtube.com/watch?v=khKv-8q7YmY', 720)]),
            ]),
            ('React Basics', 'Build UIs with React', Decimal('15000'), [
                ('Fundamentals', [('React Intro', 'https://www.youtube.com/watch?v=SqcY0GlETpg', 420)]),
                ('Hooks', [('useState', 'https://www.youtube.com/watch?v=O6P86uwfdR0', 540)]),
            ]),
            ('Data Science Intro', 'Pandas and visualization', Decimal('20000'), [
                ('Pandas', [('DataFrames', 'https://www.youtube.com/watch?v=LHBE6Q9XlzI', 900)]),
                ('Viz', [('Matplotlib', 'https://www.youtube.com/watch?v=uqomXCBHeCU', 720)]),
            ]),
        ]

        for title, desc, price, modules_data in courses_data:
            course, created = Course.objects.get_or_create(
                creator=user,
                title=title,
                defaults={'description': desc, 'price': price, 'is_published': True}
            )
            if created:
                for mod_order, (mod_title, lessons_data) in enumerate(modules_data):
                    mod, _ = CourseModule.objects.get_or_create(
                        course=course, title=mod_title, defaults={'order': mod_order}
                    )
                    for les_order, (les_title, video_url, dur) in enumerate(lessons_data):
                        lesson, _ = CourseLesson.objects.get_or_create(
                            module=mod, title=les_title, defaults={'order': les_order}
                        )
                        LessonVideo.objects.get_or_create(
                            lesson=lesson, title=les_title,
                            defaults={'video_url': video_url, 'duration_seconds': dur, 'order': 0}
                        )
                CourseVideo.objects.get_or_create(
                    course=course, title=f'{title} - Intro',
                    defaults={'video_url': 'https://www.youtube.com/watch?v=_uQrJ0TkZlc', 'duration_seconds': 600, 'order': 0}
                )
                self.stdout.write(f'  Created course: {title}')

        self.stdout.write(self.style.SUCCESS(f'Seeder completed for {user.email}. Visit /dashboard to see your content.'))
