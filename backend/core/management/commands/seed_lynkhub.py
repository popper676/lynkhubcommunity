"""
Seed Lynk Hub: 10 communities (tech-pioneers, creative-hub, startup-founders), 5 courses, 5 skill badges.
Run: python manage.py seed_lynkhub
"""
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from core.models import (
    User, Community, CommunityMembership, Channel, Post, Course, CourseVideo,
    CourseModule, CourseLesson, LessonVideo, LessonDocument, SkillBadge,
)


class Command(BaseCommand):
    help = 'Seed Lynk Hub with communities, courses, skill badges'

    def add_arguments(self, parser):
        parser.add_argument('--flush', action='store_true', help='Delete existing seed data first')

    def handle(self, *args, **options):
        if options.get('flush'):
            self.stdout.write('Flushing seed data...')
            LessonVideo.objects.all().delete()
            LessonDocument.objects.all().delete()
            CourseLesson.objects.all().delete()
            CourseModule.objects.all().delete()
            Channel.objects.all().delete()
            CourseVideo.objects.all().delete()
            SkillBadge.objects.filter(course__isnull=False).delete()
            Course.objects.all().delete()
            Post.objects.all().delete()
            CommunityMembership.objects.all().delete()
            Community.objects.all().delete()

        creator, _ = User.objects.get_or_create(
            email='creator@lynkhub.com',
            defaults={'full_name': 'Expert Creator', 'role': User.Role.COMMUNITY_OWNER}
        )
        if not creator.has_usable_password():
            creator.set_password('creator123')
            creator.save()

        communities_data = [
            ('Tech Pioneers', 'tech-pioneers', 'TECH', '💻', 'Innovate & build the future with code.', 0),
            ('Creative Hub', 'creative-hub', 'CREATIVE', '🎨', 'Design, art, and creative expression.', 0),
            ('Startup Founders', 'startup-founders', 'BUSINESS', '🚀', 'Launch your vision, find co-founders.', 0),
            ('Tech Pioneers Myanmar', 'tech-pioneers-myanmar', 'TECH', '💻', 'Innovate & build the future with code.', 0),
            ('Python Developers MM', 'python-developers-mm', 'TECH', '🐍', 'Python programming and data science.', 0),
            ('React & Frontend Hub', 'react-frontend-hub', 'TECH', '⚛️', 'Modern frontend development.', 0),
            ('AI & ML Myanmar', 'ai-ml-myanmar', 'TECH', '🤖', 'Artificial intelligence and machine learning.', 5000),
            ('DevOps Community', 'devops-community', 'TECH', '🔧', 'CI/CD, cloud, and infrastructure.', 0),
            ('UX/UI Designers', 'ux-ui-designers', 'CREATIVE', '✨', 'User experience and interface design.', 0),
            ('Career Builders', 'career-builders', 'BUSINESS', '💼', 'Network, upskill, and land jobs.', 0),
        ]

        communities = []
        for name, slug, cat, icon, desc, fee in communities_data:
            c, _ = Community.objects.get_or_create(
                slug=slug,
                defaults={
                    'name': name, 'category': cat, 'icon': icon,
                    'description': desc, 'membership_fee': Decimal(str(fee)),
                    'owner': creator, 'is_public': True, 'is_basic': fee == 0
                }
            )
            communities.append(c)
        self.stdout.write(f'Created {len(communities)} communities (tech-pioneers, creative-hub, startup-founders included)')

        courses_with_structure = [
            ('Python for Beginners', 'Learn Python from scratch', Decimal('0'), 'python-expert', [
                ('Getting Started', [('Introduction to Python', 'https://www.youtube.com/watch?v=_uQrJ0TkZlc', 600), ('Setup', 'https://www.youtube.com/watch?v=YYXdXT2l-Gg', 480)]),
                ('Core Concepts', [('Variables & Types', 'https://www.youtube.com/watch?v=khKv-8q7YmY', 720), ('Control Flow', 'https://www.youtube.com/watch?v=daefaLgNkw0', 900)]),
                ('Data Structures', [('Lists & Dicts', 'https://www.youtube.com/watch?v=qz7jDxVykLU', 840), ('Functions', 'https://www.youtube.com/watch?v=9Os0o3wzS_I', 600)]),
            ]),
            ('React Mastery', 'Build modern UIs with React', Decimal('15000'), 'react-pro', [
                ('Fundamentals', [('React Intro', 'https://www.youtube.com/watch?v=SqcY0GlETpg', 420), ('Components', 'https://www.youtube.com/watch?v=0KMK4kEjryI', 600)]),
                ('State & Hooks', [('useState', 'https://www.youtube.com/watch?v=O6P86uwfdR0', 540), ('useEffect', 'https://www.youtube.com/watch?v=0ZJgIjIuY7U', 480)]),
                ('Advanced', [('Context API', 'https://www.youtube.com/watch?v=5LrDIWkK_Bc', 600), ('Custom Hooks', 'https://www.youtube.com/watch?v=6ThXsUwLWvc', 540)]),
            ]),
            ('Data Science with Python', 'Pandas, NumPy, visualization', Decimal('20000'), 'data-science', [
                ('Pandas Basics', [('DataFrames', 'https://www.youtube.com/watch?v=LHBE6Q9XlzI', 900), ('Data Cleaning', 'https://www.youtube.com/watch?v=KdmPqnuFNi4', 720)]),
                ('NumPy', [('Arrays', 'https://www.youtube.com/watch?v=QUT1VHiLmmI', 600), ('Operations', 'https://www.youtube.com/watch?v=8Mpc9ukltVA', 540)]),
                ('Visualization', [('Matplotlib', 'https://www.youtube.com/watch?v=uqomXCBHeCU', 720), ('Seaborn', 'https://www.youtube.com/watch?v=6GUZXDef2U0', 600)]),
            ]),
        ]

        for title, desc, price, badge_slug, modules_data in courses_with_structure:
            course, _ = Course.objects.get_or_create(
                title=title,
                defaults={
                    'description': desc, 'price': price, 'creator': creator,
                    'is_published': True
                }
            )
            for mod_order, (mod_title, lessons_data) in enumerate(modules_data):
                mod, _ = CourseModule.objects.get_or_create(course=course, title=mod_title, defaults={'order': mod_order})
                for les_order, (les_title, video_url, dur) in enumerate(lessons_data):
                    lesson, _ = CourseLesson.objects.get_or_create(module=mod, title=les_title, defaults={'order': les_order})
                    LessonVideo.objects.get_or_create(
                        lesson=lesson,
                        title=les_title,
                        defaults={'video_url': video_url, 'duration_seconds': dur, 'order': 0}
                    )
            CourseVideo.objects.get_or_create(
                course=course, title=f'{title} - Introduction',
                defaults={'video_url': 'https://www.youtube.com/watch?v=_uQrJ0TkZlc', 'duration_seconds': 600, 'order': 0}
            )
            SkillBadge.objects.get_or_create(
                slug=badge_slug,
                defaults={'name': title.split()[0] + ' Expert', 'course': course, 'description': f'Earned by completing {title}'}
            )

        for i, (title, desc, price, badge_slug) in enumerate([
            ('AWS Cloud Fundamentals', 'Deploy and scale on AWS', Decimal('25000'), 'aws-certified'),
            ('UI/UX Design Principles', 'Design thinking and prototyping', Decimal('12000'), 'ui-ux-designer'),
        ]):
            course, _ = Course.objects.get_or_create(
                title=title,
                defaults={
                    'description': desc, 'price': price, 'creator': creator,
                    'is_published': True, 'community': communities[i % 3] if i < 3 else None
                }
            )
            CourseVideo.objects.get_or_create(
                course=course, title=f'{title} - Introduction',
                defaults={'video_url': 'https://www.youtube.com/watch?v=ulprqHHWlng', 'duration_seconds': 480, 'order': 0}
            )
            SkillBadge.objects.get_or_create(
                slug=badge_slug,
                defaults={'name': title.split()[0] + ' Expert', 'course': course, 'description': f'Earned by completing {title}'}
            )
        self.stdout.write(f'Created 5 courses (3 with full module/lesson structure) and skill badges')

        for comm in communities[:5]:
            Post.objects.get_or_create(
                author=creator, community=comm,
                content=f'Welcome to {comm.name}! 🎉 Share your projects and learn together.'[:300],
                defaults={'post_type': 'ANNOUNCEMENT'}
            )

        default_channels = [
            ('general', 'TEXT', 'general', 0),
            ('announcements', 'ANNOUNCEMENT', 'general', 1),
            ('resources', 'RESOURCE', 'general', 2),
        ]
        for comm in communities:
            for name, ctype, category, order in default_channels:
                slug = f'{comm.slug}-{name}'
                Channel.objects.get_or_create(
                    community=comm, slug=slug,
                    defaults={'name': name, 'channel_type': ctype, 'category': category, 'order': order}
                )
        self.stdout.write(f'Created default channels for {len(communities)} communities')
        self.stdout.write(self.style.SUCCESS('Lynk Hub seed completed.'))
