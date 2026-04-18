from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    BuildingViewSet, 
    FloorViewSet,
    LocNodeViewSet, 
    KioskViewSet, 
    CrowdDensityViewSet,
    NodeEdgeViewSet,
    MapViewSet,
    SnifferNodeViewSet,
    SystemSettingViewSet,
    UserViewSet,
    PathfindingView,
    NavBarrierViewSet,
    trigger_graph_build
)

router = DefaultRouter()

# ---------------------------------------------------------
# LOCATION & GRAPH
# ---------------------------------------------------------
router.register(r'maps', MapViewSet)
router.register(r'buildings', BuildingViewSet)
router.register(r'floors', FloorViewSet)
router.register(r'nodes', LocNodeViewSet)
router.register(r'edges', NodeEdgeViewSet)
router.register(r'barriers', NavBarrierViewSet)

# ---------------------------------------------------------
# HARDWARE & KIOSKS
# ---------------------------------------------------------
router.register(r'kiosks', KioskViewSet)
router.register(r'sniffers', SnifferNodeViewSet)

# ---------------------------------------------------------
# DATA & SYSTEM
# ---------------------------------------------------------
router.register(r'crowd-density', CrowdDensityViewSet)
router.register(r'settings', SystemSettingViewSet)
router.register(r'users', UserViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('navigation/build-graph/', trigger_graph_build, name='build_graph'),
    path('navigation/path/', PathfindingView.as_view(), name='pathfinding'),
]