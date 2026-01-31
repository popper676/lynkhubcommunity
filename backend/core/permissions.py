"""
Role-based permissions for Lynk Hub.
LEARNER (MEMBER): Join/Purchase only, no Create.
CREATOR (COMMUNITY_OWNER): Full create/manage on Communities and Courses.
"""
from rest_framework.permissions import BasePermission

LEARNER = 'MEMBER'
CREATOR = 'COMMUNITY_OWNER'


class IsCreator(BasePermission):
    """Only CREATOR can perform create/update/delete on creator resources."""
    message = "Creator role required to perform this action."

    def has_permission(self, request, view):
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return True
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == CREATOR
        )


class IsCreatorOrReadOnly(IsCreator):
    """Allow anyone to read; only CREATOR can POST/PUT/DELETE."""
    pass
