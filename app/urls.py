"""Rotas do projeto. As páginas do site ficam no app `catalogo`."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("catalogo.urls")),
]

if settings.DEBUG:
    # Em desenvolvimento o próprio Django entrega os arquivos enviados (media/).
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
