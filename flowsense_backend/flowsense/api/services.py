# api/services.py
import math
import networkx as nx
from loc_info.models import LocNode, NodeEdge, NavBarrier, Floor

def calculate_distance(node_a, node_b):
    dx = float(node_a.x_pos) - float(node_b.x_pos)
    dy = float(node_a.y_pos) - float(node_b.y_pos)
    dz = float(node_a.z_pos) - float(node_b.z_pos)
    return math.sqrt(dx**2 + dy**2 + dz**2)

# ── 1. Robust Line Intersection (Epsilon-Based) ─────────────────────────────
def get_direction(A, B, C):
    """
    Returns the orientation of the triplet (A, B, C):
    0 -> Collinear, 1 -> Clockwise, 2 -> Counter-Clockwise
    Uses a tiny epsilon (1e-9) to handle floating point jitter.
    """
    val = (float(B['z']) - float(A['z'])) * (float(C['x']) - float(B['x'])) - \
          (float(B['x']) - float(A['x'])) * (float(C['z']) - float(B['z']))
    
    if abs(val) < 1e-9: return 0  # Collinear
    return 1 if val > 0 else 2    # CW or CCW

def segments_intersect(A, B, C, D):
    """Checks if segment AB and segment CD intersect."""
    d1 = get_direction(C, D, A)
    d2 = get_direction(C, D, B)
    d3 = get_direction(A, B, C)
    d4 = get_direction(A, B, D)

    # Standard Case: Points are on opposite sides of the other segment
    if d1 != d2 and d3 != d4:
        return True

    # Special Case: Points are collinear and on the segment (Touch Check)
    # This prevents nodes placed exactly ON a wall from phasing through
    def on_segment(p, a, b):
        return p['x'] <= max(a['x'], b['x']) and p['x'] >= min(a['x'], b['x']) and \
               p['z'] <= max(a['z'], b['z']) and p['z'] >= min(a['z'], b['z'])

    if d1 == 0 and on_segment(A, C, D): return True
    if d2 == 0 and on_segment(B, C, D): return True
    if d3 == 0 and on_segment(C, A, B): return True
    if d4 == 0 and on_segment(D, A, B): return True

    return False

def is_path_blocked(node_a, node_b, barriers):
    """Checks if the direct line between two nodes crosses any barrier."""
    A = {'x': float(node_a.x_pos), 'z': float(node_a.z_pos)}
    B = {'x': float(node_b.x_pos), 'z': float(node_b.z_pos)}

    for barrier in barriers:
        C = {'x': float(barrier.start_x), 'z': float(barrier.start_z)}
        D = {'x': float(barrier.end_x), 'z': float(barrier.end_z)}
        
        if segments_intersect(A, B, C, D):
            return True
    return False

# ── 2. Optimized Auto-Linker Service ──────────────────────────────────────────
def generate_smart_edges(max_distance=8.0):
    """
    Creates edges between nodes on the SAME floor if they are within 
    max_distance AND not blocked by a NavBarrier.
    """
    # 1. Wipe existing edges to prevent stale data
    NodeEdge.objects.all().delete()
    
    all_barriers = list(NavBarrier.objects.all())
    all_floors = Floor.objects.all()
    created_count = 0

    # 2. Iterate floor-by-floor (Fixes the cross-floor teleportation bug)
    for floor in all_floors:
        nodes = list(LocNode.objects.filter(floor=floor))
        floor_barriers = [b for b in all_barriers if b.floor_id == floor.id]

        for i, node_a in enumerate(nodes):
            for node_b in nodes[i+1:]:
                
                # Calculate 3D Distance
                dist = calculate_distance(node_a, node_b)

                # Ignore if they are too far apart for a hallway/room connection
                if dist > max_distance:
                    continue
                    
                # 3. Perform the Raycast (Now with Epsilon precision)
                if not is_path_blocked(node_a, node_b, floor_barriers):
                    NodeEdge.objects.create(
                        node_a_id=node_a.id, # Using ID fields for speed
                        node_b_id=node_b.id,
                        distance=dist,
                        is_accessible=True
                    )
                    created_count += 1
                
    return created_count

def calculate_astar_path(start_node_id, end_node_id):
    """
    Constructs a graph from loc_info models and returns shortest path coordinates.
    """
    G = nx.Graph()

    # 1. Load all location nodes from loc_info
    nodes = LocNode.objects.all()
    for node in nodes:
        G.add_node(
            node.id, 
            pos=(float(node.x_pos), float(node.y_pos), float(node.z_pos)),
            floor=node.floor_id
        )

    # 2. Load all edges from loc_info
    edges = NodeEdge.objects.all()
    for edge in edges:
        G.add_edge(edge.node_a_id, edge.node_b_id, weight=float(edge.distance))

    # 3. 3D Euclidean Heuristic
    def heuristic(u, v):
        pos_u = G.nodes[u]['pos']
        pos_v = G.nodes[v]['pos']
        return math.sqrt(
            (pos_u[0] - pos_v[0])**2 + 
            (pos_u[1] - pos_v[1])**2 + 
            (pos_u[2] - pos_v[2])**2
        )

    try:
        # 4. Run A*
        path_ids = nx.astar_path(G, start_node_id, end_node_id, heuristic=heuristic, weight='weight')
        
        # 5. Format for Kiosk frontend
        path_coords = []
        for n_id in path_ids:
            node_data = G.nodes[n_id]
            path_coords.append({
                'id': n_id,
                'x': node_data['pos'][0],
                'y': node_data['pos'][1],
                'z': node_data['pos'][2],
                'floor': node_data['floor']
            })
            
        return path_coords
    except nx.NetworkXNoPath:
        return None