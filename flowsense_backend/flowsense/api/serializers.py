from rest_framework import serializers
from django.contrib.auth.models import User
from loc_info.models import Building, Floor, LocNode, Map, NodeEdge, NavBarrier
from kiosk.models import Kiosk
from hardware.models import SnifferNode
from analysis.models import CrowdDensity
from api.models import SystemSetting

# ---------------------------------------------------------
# LOCATION & GRAPH SERIALIZERS
# ---------------------------------------------------------

class LocNodeSerializer(serializers.ModelSerializer):
    node_type_display = serializers.CharField(source='get_node_type_display', read_only=True)

    class Meta:
        model = LocNode
        # Added display_name and ui_icon for the React Kiosk UI
        fields = [
            'id', 'floor', 'location_desc', 'display_name', 'ui_icon', 
            'node_type', 'stair_group', 'node_type_display', 'x_pos', 'y_pos', 'z_pos'
        ]

class NodeEdgeSerializer(serializers.ModelSerializer):
    node_a = serializers.PrimaryKeyRelatedField(queryset=LocNode.objects.all())
    node_b = serializers.PrimaryKeyRelatedField(queryset=LocNode.objects.all())

    # Essential for the Three.js A* Pathfinding payload
    class Meta:
        model = NodeEdge
        fields = ['id', 'node_a', 'node_b', 'distance', 'is_accessible']

class FloorSerializer(serializers.ModelSerializer):
    nodes = LocNodeSerializer(source='locnode_set', many=True, read_only=True)

    class Meta:
        model = Floor
        # Added 'building' and 'model_file'
        fields = ['id', 'building', 'floor_number', 'elevation_start', 'elevation_end', 'model_file', 'nodes']

class BuildingSerializer(serializers.ModelSerializer):
    floors = FloorSerializer(source='floor_set', many=True, read_only=True)

    class Meta:
        model = Building
        fields = ['id', 'name', 'model_file', 'floors']

class MapSerializer(serializers.ModelSerializer):
    buildings = BuildingSerializer(many=True, read_only=True)

    class Meta:
        model = Map
        fields = ['id', 'name', 'description', 'buildings']

class NavBarrierSerializer(serializers.ModelSerializer):
    class Meta:
        model = NavBarrier
        fields = '__all__'
        
# ---------------------------------------------------------
# HARDWARE & DATA SERIALIZERS
# ---------------------------------------------------------

class SnifferNodeSerializer(serializers.ModelSerializer):
    # Pulls the related LocNode details so the dashboard knows exactly what room this is in
    location_details = LocNodeSerializer(source='location_node', read_only=True)

    class Meta:
        model = SnifferNode
        fields = [
            'id', 'location_node', 'location_details', 'name', 
            'mac_address', 'status', 'uptime_percentage', 'last_ping'
        ]

class KioskSerializer(serializers.ModelSerializer):
    node_details = LocNodeSerializer(source='node', read_only=True)

    class Meta:
        model = Kiosk
        fields = ['id', 'node', 'kiosk_name', 'mac_address', 'is_active', 'last_ping', 'node_details']

class CrowdDensitySerializer(serializers.ModelSerializer):
    class Meta:
        model = CrowdDensity
        fields = ['id', 'node', 'device_count', 'timestamp']

# ---------------------------------------------------------
# SYSTEM SERIALIZERS
# ---------------------------------------------------------

class SystemSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSetting
        fields = ['setting_key', 'setting_value', 'description']

class UserSerializer(serializers.ModelSerializer):
    # Basic serializer for your Admin dashboard account settings
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'is_superuser']