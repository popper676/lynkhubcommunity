from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse


def api_status(request):
    return JsonResponse({"status": "Lynk Hub API is Running", "version": "v1.0"})


urlpatterns = [
    path('', api_status),
    path('admin/', admin.site.urls),
    path('api/auth/', include('core.urls.auth')),
    path('api/', include('core.urls')),
] + (static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT) if settings.DEBUG else [])
