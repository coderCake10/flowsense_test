from rest_framework import viewsets, status, response
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import models
from django.utils import timezone
from django.contrib.auth.models import User
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.views import APIView
from rest_framework.decorators import api_view
from .services import generate_smart_edges, calculate_astar_path

from loc_info.models import Building, LocNode, NodeEdge, Map, Floor, NavBarrier
from kiosk.models import Kiosk
from hardware.models import SnifferNode
from analysis.models import CrowdDensity
from api.models import SystemSetting

from .serializers import (
    BuildingSerializer, LocNodeSerializer, KioskSerializer, 
    CrowdDensitySerializer, MapSerializer, NodeEdgeSerializer,
    SnifferNodeSerializer, SystemSettingSerializer, UserSerializer,
    FloorSerializer, NavBarrierSerializer
)

# ---------------------------------------------------------
# LOCATION & GRAPH VIEWSETS
# ---------------------------------------------------------

class BuildingViewSet(viewsets.ModelViewSet):
    queryset = Building.objects.prefetch_related('floor_set__locnode_set').all()
    serializer_class = BuildingSerializer

class FloorViewSet(viewsets.ModelViewSet):
    queryset = Floor.objects.all()
    serializer_class = FloorSerializer

class LocNodeViewSet(viewsets.ModelViewSet):
    queryset = LocNode.objects.all()
    serializer_class = LocNodeSerializer

class NodeEdgeViewSet(viewsets.ModelViewSet):
    queryset = NodeEdge.objects.all()
    serializer_class = NodeEdgeSerializer

class MapViewSet(viewsets.ModelViewSet):
    queryset = Map.objects.all()
    serializer_class = MapSerializer

# ---------------------------------------------------------
# HARDWARE & KIOSK VIEWSETS
# ---------------------------------------------------------

class KioskViewSet(viewsets.ModelViewSet):
    queryset = Kiosk.objects.all()
    serializer_class = KioskSerializer

    @action(detail=True, methods=['get'])
    def init_data(self, request, pk=None):
        kiosk = self.get_object()
        if not kiosk.assigned_map:
            return Response({"error": "No map assigned"}, status=404)
        
        # 1. Get the nested map data
        map_data = MapSerializer(kiosk.assigned_map).data
        
        # 2. Get the accessible edges for the Three.js A* pathfinding
        edges = NodeEdge.objects.filter(is_accessible=True)
        edge_data = NodeEdgeSerializer(edges, many=True).data
        
        # Return a single, comprehensive payload for the React frontend
        return Response({
            "map_hierarchy": map_data,
            "graph_edges": edge_data
        })
    
    @action(detail=False, methods=['post'])
    def ping(self, request):
        mac = request.data.get('mac_address')
        if not mac:
            return Response({"error": "MAC address required"}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            kiosk = Kiosk.objects.get(mac_address=mac)
            kiosk.last_ping = timezone.now()
            kiosk.is_active = True
            kiosk.save()
            return Response({"status": "alive", "last_ping": kiosk.last_ping})
        except Kiosk.DoesNotExist:
            return Response({"error": "Kiosk not registered"}, status=status.HTTP_404_NOT_FOUND)


class SnifferNodeViewSet(viewsets.ModelViewSet):
    queryset = SnifferNode.objects.all()
    serializer_class = SnifferNodeSerializer

    # This is the endpoint your ESP32s will hit to push data
    @action(detail=False, methods=['post'])
    def push_density(self, request):
        mac = request.data.get('mac_address')
        count = request.data.get('device_count')

        if not mac or count is None:
            return Response({"error": "Missing mac_address or device_count"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            sniffer = SnifferNode.objects.get(mac_address=mac)
            
            # Update the hardware status
            sniffer.last_ping = timezone.now()
            sniffer.status = SnifferNode.Status.ONLINE
            sniffer.save()

            # If the sniffer is actually assigned to a room, log the density
            if sniffer.location_node:
                CrowdDensity.objects.create(
                    node=sniffer.location_node,
                    device_count=count
                )
                return Response({"status": "data logged successfully"})
            else:
                return Response({"error": "Sniffer is online but not assigned to a location node"}, status=status.HTTP_400_BAD_REQUEST)

        except SnifferNode.DoesNotExist:
            return Response({"error": "Unregistered MAC address"}, status=status.HTTP_404_NOT_FOUND)

# ---------------------------------------------------------
# DATA & SYSTEM VIEWSETS
# ---------------------------------------------------------

class CrowdDensityViewSet(viewsets.ModelViewSet):
    queryset = CrowdDensity.objects.all().order_by('-timestamp')
    serializer_class = CrowdDensitySerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['node']

    @action(detail=False, methods=['get'])
    def latest(self, request):
        latest_ids = CrowdDensity.objects.values('node').annotate(
            latest_id=models.Max('id')
        ).values_list('latest_id', flat=True)
        
        latest_records = CrowdDensity.objects.filter(id__in=latest_ids)
        serializer = self.get_serializer(latest_records, many=True)
        return response.Response(serializer.data)

class SystemSettingViewSet(viewsets.ModelViewSet):
    queryset = SystemSetting.objects.all()
    serializer_class = SystemSettingSerializer

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer

class PathfindingView(APIView):
    def get(self, request):
        start_id = request.query_params.get('start')
        end_id = request.query_params.get('end')

        if not start_id or not end_id:
            return Response({"error": "Start and End IDs are required"}, status=status.HTTP_400_BAD_REQUEST)

        path = calculate_astar_path(int(start_id), int(end_id))

        if path is None:
            return Response({"message": "No path found between these points"}, status=status.HTTP_404_NOT_FOUND)

        return Response(path, status=status.HTTP_200_OK)
    
class NavBarrierViewSet(viewsets.ModelViewSet):
    queryset = NavBarrier.objects.all()
    serializer_class = NavBarrierSerializer

@api_view(['POST'])
def trigger_graph_build(request):
    try:
        # 1. Standard edge generation
        edges_created = generate_smart_edges(max_distance=8.0) 
        
        # 2. Stairwell linking with Floor Proximity
        stair_nodes = LocNode.objects.filter(node_type='ST').exclude(stair_group__isnull=True).exclude(stair_group="")
        
        links_restored = 0
        for node in stair_nodes:
            # THE FIX: Only look for partners in the SAME GROUP 
            # AND on a different floor that is exactly 1 level away
            partners = LocNode.objects.filter(
                node_type='ST', 
                stair_group=node.stair_group,
                id__gt=node.id # Avoid duplicate pair processing
            ).filter(
                floor__floor_number__in=[node.floor.floor_number - 1, node.floor.floor_number + 1]
            )
            
            for partner in partners:
                # Create bidirectional links
                NodeEdge.objects.get_or_create(
                    node_a_id=node.id, 
                    node_b_id=partner.id, 
                    defaults={'distance': 10.0, 'is_accessible': True}
                )
                NodeEdge.objects.get_or_create(
                    node_a_id=partner.id, 
                    node_b_id=node.id, 
                    defaults={'distance': 10.0, 'is_accessible': True}
                )
                links_restored += 1

        return Response({
            "message": f"Graph rebuilt! Created {edges_created} edges and linked {links_restored} stair pairs."
        })
    except Exception as e:
        return Response({"error": str(e)}, status=500)