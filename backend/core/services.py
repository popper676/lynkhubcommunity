"""Business logic: Feed, premium access, transaction verification."""
import os
from django.db.models import Q
from .models import User, Community, CommunityMembership, Post

try:
    import requests
except ImportError:
    requests = None


def get_user_joined_community_ids(user):
    """Return IDs of communities the user has joined."""
    return CommunityMembership.objects.filter(user=user).values_list('community_id', flat=True)


def is_active_member(user, community):
    """True if user has joined and (for paid communities) has PAID or FREE status."""
    if not user or not user.is_authenticated:
        return False
    if community.owner_id == user.id:
        return True
    m = CommunityMembership.objects.filter(user=user, community=community).first()
    if not m:
        return False
    if community.membership_fee == 0:
        return True
    return m.paid_status in (CommunityMembership.PaidStatus.PAID, CommunityMembership.PaidStatus.FREE)


def can_access_community(user, community):
    """
    Check if user can access a community.
    PREMIUM_MEMBER gets free access to all platform-wide basic communities.
    """
    if not community.is_public:
        if not user or not user.is_authenticated:
            return False
        return CommunityMembership.objects.filter(user=user, community=community).exists()

    if community.membership_fee == 0:
        return True

    if user and user.is_authenticated:
        if user.is_premium_member and community.is_basic:
            return True
        return CommunityMembership.objects.filter(user=user, community=community).exists()

    return False


def get_feed_posts(user, limit=50, offset=0):
    """
    X-style feed: posts from communities the user has joined.
    Includes user's own posts and posts from joined communities.
    """
    if not user or not user.is_authenticated:
        return Post.objects.filter(community__isnull=True).order_by('-created_at')[offset:offset + limit]

    joined_ids = list(get_user_joined_community_ids(user))
    q = Q(community__isnull=True) | Q(community_id__in=joined_ids) | Q(author=user)
    return Post.objects.filter(q).select_related('author', 'community').prefetch_related(
        'media', 'likes', 'comments'
    ).order_by('-created_at')[offset:offset + limit]


def get_feed_count(user):
    """Total count for pagination."""
    if not user or not user.is_authenticated:
        return Post.objects.filter(community__isnull=True).count()
    joined_ids = list(get_user_joined_community_ids(user))
    q = Q(community__isnull=True) | Q(community_id__in=joined_ids) | Q(author=user)
    return Post.objects.filter(q).count()


def verify_transaction_from_finance(transaction_id, community_id, user_id, amount):
    """Verify transaction with Spring Boot before granting community access."""
    if not requests:
        return False
    finance_url = os.environ.get('LYNKHUB_FINANCE_URL', 'http://localhost:8082')
    try:
        r = requests.get(
            f'{finance_url}/api/transactions/{transaction_id}/verify',
            params={'communityId': community_id, 'userId': user_id, 'amount': str(amount)},
            timeout=5
        )
        return r.ok and r.json().get('valid') is True
    except Exception:
        return False


def verify_course_purchase_from_finance(transaction_id, course_id, user_id, amount):
    """Verify course purchase with Spring Boot before granting enrollment."""
    from django.conf import settings
    skip_verify = getattr(settings, 'SKIP_COURSE_VERIFY', False)
    if skip_verify:
        return True
    if not requests:
        return False
    finance_url = os.environ.get('LYNKHUB_FINANCE_URL', 'http://localhost:8082').rstrip('/')
    base = finance_url if finance_url.endswith('/api') else f"{finance_url}/api"
    url = f'{base}/transactions/{transaction_id}/verify'
    amt_str = str(amount) if amount is not None else '0'
    if '.' in amt_str and amt_str.endswith('0'):
        amt_str = amt_str.rstrip('0').rstrip('.') or '0'
    params = {'courseId': course_id, 'userId': user_id, 'amount': amt_str}
    try:
        r = requests.get(url, params=params, timeout=5)
        data = r.json() if r.content else {}
        valid = r.ok and data.get('valid') is True
        if not valid and r.status_code == 200:
            import logging
            logging.getLogger(__name__).warning(
                'verify_course failed: url=%s params=%s status=%s body=%s',
                url, params, r.status_code, data
            )
        return valid
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning('verify_course request failed: %s', e)
        return False


def verify_creator_subscription_from_finance(transaction_id, user_id):
    """Verify creator subscription payment with Spring Boot."""
    if not requests:
        return False
    finance_url = os.environ.get('LYNKHUB_FINANCE_URL', 'http://localhost:8082').rstrip('/')
    base = finance_url if finance_url.endswith('/api') else f"{finance_url}/api"
    try:
        r = requests.get(
            f'{base}/transactions/{transaction_id}/verify',
            params={'referenceType': 'CREATOR_SUBSCRIPTION', 'userId': user_id},
            timeout=5
        )
        return r.ok and r.json().get('valid') is True
    except Exception:
        return False
