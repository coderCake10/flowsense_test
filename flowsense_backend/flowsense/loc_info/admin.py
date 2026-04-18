from django.contrib import admin
from .models import Map, Building, Floor, LocNode, NodeEdge, NavBarrier

admin.site.register(Map)
admin.site.register(Building)
admin.site.register(Floor)
admin.site.register(LocNode)
admin.site.register(NodeEdge)
@admin.register(NavBarrier)
class NavBarrierAdmin(admin.ModelAdmin):
    list_display = ('id', 'floor', 'label', 'created_at')
    list_filter = ('floor',)
    search_fields = ('label',)