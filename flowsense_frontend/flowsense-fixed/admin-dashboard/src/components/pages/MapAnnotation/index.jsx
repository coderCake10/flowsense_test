// admin-dashboard/src/components/pages/MapAnnotation/index.jsx
import * as THREE from 'three';
import { OrbitControls, Text, useGLTF, Billboard, TransformControls } from '@react-three/drei';
import { useState, useCallback, Suspense, useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useAdminStore }  from '../../../store/useAdminStore';
import api from '../../../services/api';
import styles from './MapAnnotation.module.css';

// ── R3F: Interactive 3D building (Placeholder) ───────────────────────────────
function FloorSlab({ y, floorKey, active, onClick }) {
  const ref = useRef();
  useFrame(() => { if (ref.current) ref.current.scale.y += (1 - ref.current.scale.y) * 0.12; });
  return (
    <group position={[0, y, 0]} onClick={onClick}>
      <mesh ref={ref} castShadow>
        <boxGeometry args={[4.2, 0.22, 2.4]} />
        <meshStandardMaterial color={active ? '#2D336B' : '#8892C8'} roughness={0.35} metalness={0.2} transparent opacity={active ? 1 : 0.82} />
      </mesh>
      {active && <mesh position={[0, -0.12, 0]}><boxGeometry args={[4.3, 0.04, 2.5]} /><meshStandardMaterial color="#A9B5DF" emissive="#A9B5DF" emissiveIntensity={2} /></mesh>}
      <Text position={[0, 0.18, 1.3]} fontSize={0.18} color={active ? '#fff' : '#A9B5DF'} anchorX="center" anchorY="middle">{floorKey}</Text>
    </group>
  );
}

function Building3D({ floors, activeFloor, onFloorClick }) {
  return (
    <group position={[0, -1.2, 0]}>
      {floors.map((f, i) => {
        const fKey = `F${f.floor_number}`;
        return (
          <FloorSlab key={f.id} y={i * 0.5} floorKey={fKey} active={activeFloor === fKey} onClick={() => onFloorClick(fKey)} />
        );
      })}
    </group>
  );
}

// ── The Real Uploaded 3D Model ───────────────────────────────────────────────
function RealBuilding3D({ modelUrl, activeTool, onModelClick }) {
  const { scene } = useGLTF(modelUrl);
  
  // 👇 THE FIX: Clone the scene so changes don't persist in the Drei cache
  const clonedScene = useMemo(() => scene.clone(), [scene, modelUrl]);

  useEffect(() => {
    if (!clonedScene) return;

    // Reset to identity before calculating the bounding box
    clonedScene.scale.set(1, 1, 1);
    clonedScene.position.set(0, 0, 0);
    clonedScene.updateMatrixWorld(true); 

    const box = new THREE.Box3().setFromObject(clonedScene);
    const size = box.getSize(new THREE.Vector3());

    if (size.x === 0 || size.y === 0 || size.z === 0) return;

    const maxDim = Math.max(size.x, size.y, size.z);
    const scaleFactor = 10 / maxDim;
    
    clonedScene.scale.set(scaleFactor, scaleFactor, scaleFactor);
    
    const center = box.getCenter(new THREE.Vector3());
    clonedScene.position.x = -center.x * scaleFactor;
    clonedScene.position.y = (-center.y * scaleFactor) + 1.22; 
    clonedScene.position.z = -center.z * scaleFactor;

  }, [clonedScene, modelUrl]); 

  const handleClick = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (onModelClick) onModelClick(e.point);
  };

  return (
    <primitive 
      object={clonedScene} // 👇 Use the cloned scene
      onClick={handleClick}
      onPointerOver={() => activeTool === 'node' && (document.body.style.cursor = 'crosshair')}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    />
  );
}

// ── Sub-Component: Manages a single barrier and its local Gizmo state ────────
function SingleBarrier({ b, isSelected, onUpdate, onSelect, transformMode, orbitRef }) {
  const [mesh, setMesh] = useState(null);

  const start = new THREE.Vector3(parseFloat(b.start_x), parseFloat(b.start_y), parseFloat(b.start_z));
  const end = new THREE.Vector3(parseFloat(b.end_x), parseFloat(b.end_y), parseFloat(b.end_z));
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const distance = start.distanceTo(end);
  const angle = Math.atan2(end.x - start.x, end.z - start.z);

  return (
    <group>
      {isSelected && mesh && (
        <TransformControls
          object={mesh}
          mode={transformMode}
          space="local"
          showX={transformMode !== 'rotate'}
          showY={transformMode === 'translate' || transformMode === 'rotate'}
          showZ={transformMode === 'translate'}
          onDraggingChanged={(e) => {
            if (orbitRef.current) {
              orbitRef.current.enabled = !e.value;
            }
          }}
          onMouseUp={() => {
            const newPos = mesh.position;
            const currentScale = Math.abs(mesh.scale.x); 
            const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(mesh.quaternion);
            dir.y = 0; 
            dir.normalize();

            const halfLen = (distance * currentScale) / 2;
            const newStart = new THREE.Vector3().copy(newPos).sub(dir.clone().multiplyScalar(halfLen));
            const newEnd = new THREE.Vector3().copy(newPos).add(dir.clone().multiplyScalar(halfLen));

            onUpdate(b.id, {
              start_x: newStart.x.toFixed(5), start_y: newStart.y.toFixed(5), start_z: newStart.z.toFixed(5),
              end_x: newEnd.x.toFixed(5), end_y: newEnd.y.toFixed(5), end_z: newEnd.z.toFixed(5)
            });

            mesh.scale.set(1, 1, 1);
          }}
        />
      )}
      <mesh
        ref={setMesh}
        position={mid}
        rotation={[0, angle + Math.PI / 2, 0]}
        onClick={(e) => { e.stopPropagation(); onSelect(b.id); }}
      >
        <boxGeometry args={[distance, 1.5, 0.05]} />
        <meshStandardMaterial
          color={isSelected ? "#FCD34D" : "#EF4444"}
          transparent opacity={0.4}
          emissive={isSelected ? "#FCD34D" : "#EF4444"} emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  );
}

// ── Component: Maps over the barriers and renders the SingleBarrier ──────────
function BarrierRenderer({ barriers, currentFloorId, onUpdate, selectedId, onSelect, transformMode, orbitRef }) {
  return barriers
    .filter(b => b.floor === currentFloorId)
    .map(b => (
      <SingleBarrier
        key={b.id}
        b={b}
        isSelected={selectedId === b.id}
        onUpdate={onUpdate}
        onSelect={onSelect}
        transformMode={transformMode}
        orbitRef={orbitRef}
      />
    ));
}

// ── Main page ─────────────────────────────────────────────────────────────────
const TOOLS = [
  { id: 'cursor', label: '↖', tip: 'Select & Move' },
  { id: 'node', label: '⬤', tip: 'Place Node' }, 
  { id: 'stairs', label: '⬆', tip: 'Add Stairs' },
  { id: 'barrier', label: '📏', tip: 'Draw Separation Plane' }
];

export default function MapAnnotation() {
  const activeFloor = useAdminStore((s) => s.activeFloor); 
  const setFloor    = useAdminStore((s) => s.setFloor);
  
  const [activeTool, setActiveTool] = useState('cursor');
  const [showToast, setShowToast] = useState(null);
  const [stairSource, setStairSource] = useState(null);

  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editNodeName, setEditNodeName] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(null); 
  const [placementNodeType, setPlacementNodeType] = useState('RM');

  const [isDescModalOpen, setIsDescModalOpen] = useState(false);
  const [descInputValue, setDescInputValue] = useState('');

  // Stair Group State Variables
  const [selectedStairGroup, setSelectedStairGroup] = useState(''); 
  const [isCreatingNewGroup, setIsCreatingNewGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  const [building, setBuilding] = useState(null);
  const [sniffers, setSniffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buildingName, setBuildingName] = useState('EYA Building');
  
  const fileInputRef = useRef(null);
  const controlsRef = useRef();

  const activeFloorNum = parseInt(activeFloor.replace('F', '')) || 1;
  const floors = [...(building?.floors || [])].sort((a, b) => a.floor_number - b.floor_number);
  const currentFloor = floors.find(f => f.floor_number === activeFloorNum);

  const [barrierStart, setBarrierStart] = useState(null);
  const [barriers, setBarriers] = useState([]);
  const [selectedBarrierId, setSelectedBarrierId] = useState(null);
  const [transformMode, setTransformMode] = useState('translate');

  const [isKioskModalOpen, setIsKioskModalOpen] = useState(false);
  const [kioskHardwareData, setKioskHardwareData] = useState({ name: '', mac: '' });

  const fireToast = useCallback((msg) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 2500);
  }, []);

  const handleSaveKioskHardware = async () => {
    if (!kioskHardwareData.mac.trim()) return fireToast('⚠️ MAC Address is required');
    
    try {
      fireToast('Assigning hardware...');
      
      const payload = {
        kiosk_name: kioskHardwareData.name || 'Unnamed Kiosk',
        mac_address: kioskHardwareData.mac.trim().toUpperCase(),
        node: selectedNodeId, 
        is_active: 1
      };

      const res = await api.get('kiosks/');
      const allKiosks = res.data || [];

      // 1. Force strict string conversion for the Node ID check
      const targetNodeStr = String(selectedNodeId);
      const existingNodeKiosk = allKiosks.find(k => 
        String(k.node) === targetNodeStr || String(k.node_id) === targetNodeStr
      );
      
      // 2. Force strict uppercase string conversion for the MAC check
      const existingMacKiosk = allKiosks.find(k => 
        String(k.mac_address || '').toUpperCase() === payload.mac_address
      );

      let method = 'post';
      let endpoint = 'kiosks/';

      // 3. Determine the action and explicitly log it for debugging
      if (existingNodeKiosk) {
        method = 'patch';
        endpoint = `kiosks/${existingNodeKiosk.id}/`;
        console.log("⚠️ Overwriting existing Kiosk on this Node:", existingNodeKiosk);
      } else if (existingMacKiosk) {
        method = 'patch';
        endpoint = `kiosks/${existingMacKiosk.id}/`;
        console.log("⚠️ Reassigning existing MAC to new Node:", existingMacKiosk);
      } else {
        console.log("✅ No conflicts found. Creating brand new Kiosk.");
      }

      // 4. Send the dynamically chosen request
      await api[method](endpoint, payload);
      
      setIsKioskModalOpen(false);
      setKioskHardwareData({ name: '', mac: '' });
      fireToast('🖥️ Hardware assigned successfully!');
    } catch (error) {
      console.error("Hardware Save Error:", error);
      fireToast('❌ Failed to assign hardware. Check backend logs.');
    }
  };

  useEffect(() => {
    const handleKeyDown = async (e) => {
      if (e.key === 'Escape') {
        setSelectedNodeId(null);
        setSelectedBarrierId(null);
      }
      
      if (e.key.toLowerCase() === 'w') setTransformMode('translate');
      if (e.key.toLowerCase() === 'e') setTransformMode('rotate');
      if (e.key.toLowerCase() === 'r') setTransformMode('scale');

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedBarrierId) {
        if (window.confirm('Delete this separation plane?')) {
          try {
            await api.delete(`barriers/${selectedBarrierId}/`);
            setBarriers(prev => prev.filter(b => b.id !== selectedBarrierId));
            setSelectedBarrierId(null);
            fireToast('🗑️ Barrier deleted');
          } catch (error) {
            console.error(error);
            fireToast('❌ Failed to delete barrier');
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBarrierId, fireToast]);

  useEffect(() => {
    if (activeTool !== 'stairs' && stairSource !== null) {
      setStairSource(null);
      fireToast('Stair connection cancelled.');
    }
  }, [activeTool, stairSource, fireToast]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.reset();
      fireToast(`Switched to ${activeFloor}`);
    }
  }, [activeFloor, fireToast]);

  const handleUpdateBarrier = async (id, data) => {
    try {
      const res = await api.patch(`barriers/${id}/`, data);
      setBarriers(prev => prev.map(b => b.id === id ? res.data : b));
      fireToast('✓ Barrier updated');
    } catch (err) {
      fireToast('❌ Failed to update barrier');
    }
  };

  const handleModelClick = async (point) => {
    if (!currentFloor) return;

    // The streamlined auto-linking Stair Tool logic
    if (activeTool === 'stairs') {
      if (!selectedStairGroup) {
        return fireToast('⚠️ Please select or create a Stair Group first!');
      }

      const MIN_DISTANCE = 0.5;
      const existingNodes = currentFloor.nodes || [];
      const isTooClose = existingNodes.some(node => {
        const dx = parseFloat(node.x_pos) - point.x;
        const dy = parseFloat(node.y_pos) - point.y;
        const dz = parseFloat(node.z_pos) - point.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz) < MIN_DISTANCE;
      });

      if (isTooClose) return fireToast('⚠️ Space occupied: Node is too close.');

      try {
        fireToast('Saving stair node...');
        const res = await api.post('nodes/', {
          floor: currentFloor.id,
          display_name: `${selectedStairGroup} Stairs`, 
          node_type: 'ST',
          stair_group: selectedStairGroup,
          x_pos: point.x.toFixed(5),
          y_pos: point.y.toFixed(5),
          z_pos: point.z.toFixed(5)
        });

        setBuilding(prev => ({
          ...prev, floors: prev.floors.map(f => f.id === currentFloor.id ? { ...f, nodes: [...(f.nodes || []), res.data] } : f)
        }));
        
        fireToast('✅ Stair saved! Django will auto-link it.');
      } catch (error) {
        fireToast('❌ Failed to save stair node');
      }
      return;
    }

    if (activeTool === 'node') {
      const MIN_DISTANCE = 0.5;
      const existingNodes = currentFloor.nodes || [];
      const isTooClose = existingNodes.some(node => {
        const dx = parseFloat(node.x_pos) - point.x;
        const dy = parseFloat(node.y_pos) - point.y;
        const dz = parseFloat(node.z_pos) - point.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz) < MIN_DISTANCE;
      });

      if (isTooClose) return fireToast('⚠️ Space occupied: Node is too close.');

      try {
        const res = await api.post('nodes/', {
          floor: currentFloor.id,
          display_name: placementNodeType === 'AN' ? 'Waypoint' : 'New Node',
          node_type: placementNodeType,
          stair_group: null, // Node tool does not save stair groups
          x_pos: point.x.toFixed(5),
          y_pos: point.y.toFixed(5),
          z_pos: point.z.toFixed(5)
        });
        setBuilding(prev => ({
          ...prev, floors: prev.floors.map(f => f.id === currentFloor.id ? { ...f, nodes: [...(f.nodes || []), res.data] } : f)
        }));
        fireToast('✓ Node saved');
      } catch (error) {
        fireToast('❌ Failed to save node');
      }
    }

    if (activeTool === 'barrier') {
      if (!barrierStart) {
        setBarrierStart(point);
        fireToast('📏 Start point set. Click again to place the wall.');
      } else {
        try {
          fireToast('Saving barrier...');
          const res = await api.post('barriers/', {
            floor: currentFloor.id,
            start_x: barrierStart.x.toFixed(5),
            start_y: (barrierStart.y + 0.1).toFixed(5),
            start_z: barrierStart.z.toFixed(5),
            end_x: point.x.toFixed(5),
            end_y: (point.y + 0.1).toFixed(5),
            end_z: point.z.toFixed(5),
            label: `Wall ${barriers.length + 1}`
          });

          setBarriers(prev => [...prev, res.data]);
          setBarrierStart(null);
          fireToast('✓ Barrier saved');
        } catch (error) {
          fireToast('❌ Failed to save barrier');
        }
      }
      return;
    }
    
    else if (activeTool === 'cursor' && selectedNodeId) {
      try {
        const res = await api.patch(`nodes/${selectedNodeId}/`, {
          x_pos: point.x.toFixed(5),
          y_pos: point.y.toFixed(5),
          z_pos: point.z.toFixed(5)
        });
        setBuilding(prev => ({
          ...prev, floors: prev.floors.map(f => f.id === currentFloor.id ? {
            ...f, nodes: (f.nodes || []).map(n => n.id === selectedNodeId ? { ...n, ...res.data } : n)
          } : f)
        }));
        fireToast('✓ Node relocated');
      } catch (error) {
        fireToast('❌ Failed to move node');
      }
    }
  };

  const activeNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return floors.flatMap(f => f.nodes || []).find(n => n.id === selectedNodeId);
  }, [selectedNodeId, floors]);

  const handleSaveDescription = async () => {
    try {
      const res = await api.patch(`nodes/${selectedNodeId}/`, { location_desc: descInputValue });
      setBuilding(prev => ({
        ...prev, floors: prev.floors.map(f => ({
          ...f, nodes: (f.nodes || []).map(n => n.id === selectedNodeId ? { ...n, location_desc: res.data.location_desc } : n)
        }))
      }));
      setIsDescModalOpen(false);
      fireToast('✓ Description updated');
    } catch (error) {
      fireToast('❌ Failed to update description');
    }
  };
  
  const handleDeleteNode = async (nodeId, e) => {
    if (e) e.stopPropagation(); 
    
    const allNodes = floors.flatMap(f => f.nodes || []);
    const nodeToDelete = allNodes.find(n => n.id === nodeId);
    
    if (!nodeToDelete) return;

    const isStair = nodeToDelete.node_type === 'ST';
    const confirmMsg = isStair 
      ? `This is part of the "${nodeToDelete.stair_group}" stairwell. Deleting it will also delete its partner on the other floor. Proceed?`
      : 'Delete this node? This action cannot be undone.';

    if (!window.confirm(confirmMsg)) return;

    try {
      let partnerId = null;

      // 👇 THE FIX: Use stair_group to find the partner, not the edge table
      if (isStair && nodeToDelete.stair_group) {
        const partner = allNodes.find(n => 
          n.node_type === 'ST' && 
          n.stair_group === nodeToDelete.stair_group && 
          n.id !== nodeId
        );
        if (partner) partnerId = partner.id;
      }

      // Delete the primary node
      await api.delete(`nodes/${nodeId}/`);
      
      // Delete the partner node (if it exists)
      if (partnerId) {
        await api.delete(`nodes/${partnerId}/`);
      }

      // Update local state to reflect the deletions
      setBuilding(prev => ({
        ...prev,
        floors: prev.floors.map(f => ({
          ...f,
          nodes: (f.nodes || []).filter(n => n.id !== nodeId && n.id !== partnerId)
        }))
      }));

      if (selectedNodeId === nodeId || selectedNodeId === partnerId) {
        setSelectedNodeId(null);
      }
      
      fireToast(partnerId ? '⬆️ Stair pair deleted' : '🗑️ Node deleted');
    } catch (error) {
      console.error("Delete error:", error);
      fireToast('❌ Failed to delete node pair');
    }
  };

  const handleSaveEditNode = async (nodeId) => {
    if (!editNodeName.trim()) return setEditingNodeId(null);
    try {
      const res = await api.patch(`nodes/${nodeId}/`, { display_name: editNodeName });
      setBuilding(prev => ({
        ...prev, floors: prev.floors.map(f => f.id === currentFloor.id ? {
          ...f, nodes: (f.nodes || []).map(n => n.id === nodeId ? { ...n, display_name: res.data.display_name } : n)
        } : f)
      }));
      setEditingNodeId(null);
      fireToast('✓ Node renamed');
    } catch (error) {
      fireToast('❌ Failed to rename node');
    }
  };

  const handleMakeKiosk = async (targetNodeId) => {
    const idToUpdate = targetNodeId || selectedNodeId;
    if (!idToUpdate) return fireToast('❌ No node selected');

    const allNodes = floors.flatMap(f => f.nodes || []);
    const targetNode = allNodes.find(n => n.id === idToUpdate);
    if (!targetNode) return;

    const isCurrentlyKiosk = targetNode.node_type === 'KK';
    const newType = isCurrentlyKiosk ? 'RM' : 'KK';
    const actionText = isCurrentlyKiosk ? 'Unsetting' : 'Assigning';

    try {
      fireToast(`${actionText} Kiosk location...`);
      await api.patch(`nodes/${idToUpdate}/`, { node_type: newType });
      setBuilding(prev => ({
        ...prev,
        floors: prev.floors.map(f => ({
          ...f,
          nodes: (f.nodes || []).map(n => n.id === idToUpdate ? { ...n, node_type: newType } : n)
        }))
      }));

      fireToast(isCurrentlyKiosk ? '✓ Node reverted to standard room' : '✓ Node assigned as Kiosk');
    } catch (error) {
      console.error(error);
      fireToast(`❌ Failed to ${isCurrentlyKiosk ? 'unset' : 'assign'} Kiosk`);
    }
  };

  const handleAddFloor = async () => {
    const nextFloorNum = (building?.floors?.length || 0) + 1;
    try {
      const res = await api.post('floors/', {
        building: 1, 
        floor_number: nextFloorNum,
        elevation_start: 0.00,
        elevation_end: 3.00
      });
      setBuilding(prev => ({
        ...prev, 
        floors: [...(prev.floors || []), res.data]
      }));
      fireToast(`Floor ${nextFloorNum} added`);
      setFloor(`F${nextFloorNum}`); 
    } catch (error) {
      console.error(error);
      fireToast('❌ Failed to add floor');
    }
  };

  const handleRemoveFloor = async () => {
    if (!currentFloor) return fireToast('❌ No floor selected to delete');
    const confirmDelete = window.confirm(`Are you sure you want to delete Floor ${currentFloor.floor_number}? All nodes on this floor will be lost.`);
    if (!confirmDelete) return;

    const deletedFloorNum = currentFloor.floor_number;

    try {
      fireToast('Deleting floor...');
      
      // 1. Delete the targeted floor
      await api.delete(`floors/${currentFloor.id}/`);
      
      // 2. Find all floors above it that need to be renumbered
      const floorsToUpdate = floors.filter(f => f.floor_number > deletedFloorNum);
      
      // 3. Patch the higher floors in the backend to shift them down by 1
      const updatePromises = floorsToUpdate.map(f => 
        api.patch(`floors/${f.id}/`, { floor_number: f.floor_number - 1 })
      );
      await Promise.all(updatePromises);

      // 4. Update the local state: remove the deleted floor AND renumber the rest
      setBuilding(prev => {
        const remainingFloors = prev.floors.filter(f => f.id !== currentFloor.id);
        const renumberedFloors = remainingFloors.map(f => {
          if (f.floor_number > deletedFloorNum) {
            return { ...f, floor_number: f.floor_number - 1 };
          }
          return f;
        });
        
        return { ...prev, floors: renumberedFloors };
      });

      fireToast(`✓ Floor deleted and upper floors renumbered`);
      
      // 5. Navigate safely to the previous floor
      const previousFloorNum = deletedFloorNum > 1 ? deletedFloorNum - 1 : 1;
      setFloor(`F${previousFloorNum}`); 
      
    } catch (error) {
      console.error(error);
      fireToast('❌ Failed to fully process floor deletion');
    }
  };

  const handleBuildGraph = async () => {
    try {
      fireToast('⚙️ Rebuilding navigation graph...');
      const res = await api.post('navigation/build-graph/');
      fireToast(`✅ ${res.data.message || 'Graph rebuilt safely!'}`);
    } catch (error) {
      console.error(error);
      fireToast('❌ Failed to build graph. Check backend logs.');
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!currentFloor) return fireToast('❌ Select a floor first');

    const formData = new FormData();
    formData.append('model_file', file);

    try {
      fireToast('Uploading model to floor...');
      const res = await api.patch(`floors/${currentFloor.id}/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setBuilding(prev => ({
        ...prev,
        floors: prev.floors.map(f => f.id === currentFloor.id ? res.data : f)
      }));
      fireToast('✓ Floor model imported successfully');
    } catch (error) {
      console.error(error);
      fireToast('❌ Failed to upload model');
    }
  };

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        const [bldgRes, snifferRes, settingsRes, barrierRes] = await Promise.all([
          api.get('buildings/1/'), api.get('sniffers/'), api.get('settings/'), api.get('barriers/')
        ]);
        setBuilding(bldgRes.data);
        setSniffers(snifferRes.data);
        setBarriers(barrierRes.data);
        const bName = settingsRes.data.find(s => s.setting_key === 'building_name')?.setting_value;
        if (bName) setBuildingName(bName);
        setLoading(false);
      } catch (error) {
        console.error(error);
      }
    };
    fetchMapData();
  }, []);

  // Scrape all existing nodes to find unique stair groups
  const existingStairGroups = useMemo(() => {
    const allNodes = building?.floors?.flatMap(f => f.nodes || []) || [];
    const groups = allNodes.map(n => n.stair_group).filter(Boolean);
    return [...new Set(groups)]; 
  }, [building]);

  if (loading) return <div className={styles.page} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Loading Workspace...</div>;

  const HINTS = { 
    cursor: 'Select a node. Click floor to move it. Press ESC to deselect.', 
    node: 'Left-click on the 3D map to place a new node.', 
    stairs: 'Select or create a Stair Group, then click the map to place.',
    barrier: 'Click to start the barrier, click again to end.'
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Map Annotation</h1>
          <p className={styles.pageSub}>{buildingName} — {floors.length} floors · Place and manage sniffer nodes</p>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.headerActions}>
            <input type="file" accept=".glb,.gltf" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} />
            <button className="btn btn-sm" style={{ backgroundColor: '#EF4444', color: 'white', border: 'none' }} onClick={handleRemoveFloor}>🗑 Remove Floor</button>
            <button className="btn btn-sm" style={{ backgroundColor: '#10B981', color: 'white', border: 'none', marginRight: '8px' }} onClick={handleBuildGraph}>🕸️ Build Nav Graph</button>
            <button className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current.click()}>↑ Import Floor Model</button>
          </div>
        </div>
      </div>

      <div className={styles.toolbar}>

        <style>{`
          .floor-scroll::-webkit-scrollbar { height: 3px; }
          .floor-scroll::-webkit-scrollbar-track { background: transparent; }
          .floor-scroll::-webkit-scrollbar-thumb { background: rgba(136, 146, 200, 0.5); border-radius: 4px; }
          .floor-scroll::-webkit-scrollbar-thumb:hover { background: rgba(136, 146, 200, 0.9); }

          /* 👇 NEW: Vertical scroll for the Node Tree */
          .tree-scroll::-webkit-scrollbar { width: 4px; }
          .tree-scroll::-webkit-scrollbar-track { background: transparent; }
          .tree-scroll::-webkit-scrollbar-thumb { background: rgba(136, 146, 200, 0.3); border-radius: 4px; }
          .tree-scroll::-webkit-scrollbar-thumb:hover { background: rgba(136, 146, 200, 0.6); }
        `}</style>

        <div 
          className="floor-scroll" 
          style={{ 
            display: 'flex', 
            gap: '6px', 
            overflowX: 'auto', 
            maxWidth: '320px', 
            paddingBottom: '4px', /* Gives the scrollbar room to breathe */
            paddingTop: '4px',    /* Balances the top so buttons stay centered */
            alignItems: 'center' 
          }}
        >
        {floors.map((f) => {
          const fKey = `F${f.floor_number}`;
          return (
            <button key={f.id} className={`btn btn-sm ${activeFloor === fKey ? 'btn-primary' : 'btn-secondary'}`}
              style={{ height: 28, padding: '0 12px', fontSize: 11, fontWeight: 700 }}
              onClick={() => { setFloor(fKey); setSelectedNodeId(null); }}
            >{fKey}</button>
          );
        })}
        </div>
        <div style={{ width: 1, height: 20, background: 'var(--fs-border)', margin: '0 12px' }} />
        <button className="btn btn-secondary btn-sm" style={{ height: 28, padding: '0 10px' }} onClick={handleAddFloor}>+</button>
        <div style={{ width: 1, height: 20, background: 'var(--fs-border)', margin: '0 12px' }} />
        
        {/* Node Tool Settings (Horizontal) */}
        {activeTool === 'node' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '10px', color: 'var(--fs-text-3)', fontWeight: 'bold', letterSpacing: '0.5px' }}>NODE TYPE:</span>
            <select
              value={placementNodeType}
              onChange={(e) => setPlacementNodeType(e.target.value)}
              style={{ padding: '2px 6px', fontSize: '11px', borderRadius: '4px', background: 'var(--fs-bg)', color: 'var(--fs-text)', border: '1px solid var(--fs-border)', outline: 'none', cursor: 'pointer', height: '24px' }}
            >
              <option value="RM">Room</option>
              <option value="KK">Kiosk</option>
              <option value="AN">Auxiliary</option>
            </select>
          </div>
        )}

        {/* Stair Tool Settings (Horizontal) */}
        {activeTool === 'stairs' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '10px', color: 'var(--fs-text-3)', fontWeight: 'bold', letterSpacing: '0.5px' }}>STAIR GROUP:</span>
            
            {!isCreatingNewGroup ? (
              <>
                <select
                  value={selectedStairGroup}
                  onChange={(e) => setSelectedStairGroup(e.target.value)}
                  style={{ padding: '2px 6px', fontSize: '11px', borderRadius: '4px', background: 'var(--fs-bg)', color: 'var(--fs-text)', border: '1px solid var(--fs-border)', outline: 'none', height: '24px', minWidth: '120px' }}
                >
                  <option value="" disabled>Select a group...</option>
                  
                  {/* 👇 THE FIX: Combine the DB groups with the active selection so it never vanishes */}
                  {[...new Set([...existingStairGroups, selectedStairGroup])].filter(Boolean).map(group => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
                <button 
                  onClick={() => setIsCreatingNewGroup(true)}
                  style={{ fontSize: '11px', background: 'transparent', color: '#3B82F6', border: 'none', cursor: 'pointer', padding: '0' }}
                >
                  + Add New
                </button>
              </>
            ) : (
              <>
                <input 
                  type="text" 
                  placeholder="e.g., LOBBY"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value.toUpperCase())}
                  style={{ padding: '2px 6px', fontSize: '11px', borderRadius: '4px', background: 'var(--fs-bg)', color: 'var(--fs-text)', border: '1px solid #3B82F6', outline: 'none', height: '24px', width: '120px' }}
                />
                <button 
                  onClick={() => {
                    if(newGroupName.trim()) {
                      setSelectedStairGroup(newGroupName.trim());
                      setIsCreatingNewGroup(false);
                      setNewGroupName('');
                    }
                  }}
                  style={{ fontSize: '10px', background: '#10B981', color: 'white', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '4px' }}
                >
                  Confirm
                </button>
                <button 
                  onClick={() => { setIsCreatingNewGroup(false); setNewGroupName(''); }}
                  style={{ fontSize: '10px', background: 'transparent', color: '#EF4444', border: 'none', cursor: 'pointer' }}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}

        {/* This flex spacer pushes items to the right side */}
        <div style={{ flex: 1 }} />
        
        {/* 👇 NEW: Assign Hardware Button (ONLY for Kiosks) */}
        {activeTool === 'cursor' && activeNode && activeNode.node_type === 'KK' && (
          <button 
            className="btn btn-sm" 
            style={{ backgroundColor: '#A855F7', color: 'white', border: 'none', marginRight: '8px', padding: '0 12px' }}
            onClick={() => {
              // Clear previous inputs and open
              setKioskHardwareData({ name: '', mac: '' });
              setIsKioskModalOpen(true);
            }}
          >
            🖥️ Assign Hardware
          </button>
        )}

        {/* This flex spacer pushes the tool hint all the way to the right side */}
        {activeTool === 'cursor' && activeNode && activeNode.node_type === 'RM' && (
          <button 
            className="btn btn-sm" 
            style={{ backgroundColor: '#3B82F6', color: 'white', border: 'none', marginRight: '16px', padding: '0 12px' }}
            onClick={() => {
              setDescInputValue(activeNode.location_desc || '');
              setIsDescModalOpen(true);
            }}
          >
            📝 Edit Info
          </button>
        )}
        <span className={styles.toolHint}>{HINTS[activeTool]}</span>
      </div>

      <div className={styles.canvasWrap}>
        <div className={styles.toolstrip}>
          {TOOLS.map(({ id, label, tip }) => (
            <button 
              key={id} 
              className={`${styles.toolBtn} ${activeTool === id ? styles['toolBtn--active'] : ''}`} 
              onClick={() => { 
                setActiveTool(id); 
                setStairSource(null); 
                if(id !== 'cursor') setSelectedNodeId(null); 
              }} 
              title={tip}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={styles.workspace}>
          <span className={styles.workspaceLabel}>{activeFloor} Workspace</span>

          <div style={{ position: 'absolute', inset: 0 }}>
            <Canvas camera={{ position: [20, 10, 20], fov: 45, far: 5000 }} shadows>
              <ambientLight intensity={0.5} />
              <directionalLight position={[5, 8, 4]} intensity={1.2} castShadow />
              <pointLight position={[-4, 2, -4]} intensity={0.5} color="#7886C7" />
              <Suspense fallback={<Text position={[0, 0, 0]} fontSize={0.5} color="white">Loading Model...</Text>}>
                
                {/* Inside the <Canvas> component... */}
                {currentFloor?.model_file ? (() => {
                  // 👇 Ensure the URL is absolute
                  const fullUrl = currentFloor.model_file.startsWith('http') 
                    ? currentFloor.model_file 
                    : `http://127.0.0.1:8000${currentFloor.model_file}`;

                  return (
                    <RealBuilding3D 
                      key={currentFloor.id} // 👈 FORCES A FRESH MOUNT ON FLOOR CHANGE
                      modelUrl={fullUrl} 
                      activeTool={activeTool} 
                      onModelClick={handleModelClick} 
                    />
                  );
                })() : (
                  <Building3D floors={floors} activeFloor={activeFloor} onFloorClick={setFloor} />
                )}

                <BarrierRenderer 
                  barriers={barriers} 
                  currentFloorId={currentFloor?.id} 
                  onUpdate={handleUpdateBarrier}
                  selectedId={selectedBarrierId}
                  onSelect={setSelectedBarrierId}
                  transformMode={transformMode}
                  orbitRef={controlsRef}
                />

                {(currentFloor?.nodes || []).map((node, i) => {
                  const isSelected = selectedNodeId === node.id;
                  const isStair = node.node_type === 'ST'; 
                  const isKiosk = node.node_type === 'KK'; 
                  const isAux = node.node_type === 'AN';
                  
                  let baseColor = "#EF4444"; 
                  if (isStair) baseColor = "#3B82F6"; 
                  if (isKiosk) baseColor = "#A855F7"; 
                  if (isAux) baseColor = "#FFFFFF";
                  
                  const finalColor = isSelected ? "#FCD34D" : baseColor;

                  return (
                    <group 
                      key={node.id || i} 
                      position={[parseFloat(node.x_pos), parseFloat(node.y_pos), parseFloat(node.z_pos)]}
                      onClick={(e) => {
                        if (activeTool === 'cursor') {
                          e.stopPropagation();
                          setSelectedNodeId(isSelected ? null : node.id); 
                        }
                      }}
                    >
                      <mesh renderOrder={isSelected ? 999 : 0}>
                        <sphereGeometry args={[isSelected ? 0.14 : (isAux ? 0.05 : 0.08), 16, 16]} />
                        <meshStandardMaterial 
                          color={finalColor} 
                          emissive={finalColor} 
                          emissiveIntensity={isSelected ? 3 : (isAux ? 0.5 : 2)} 
                          depthTest={!isSelected}
                          transparent={isSelected}
                        />
                      </mesh>

                      {!isAux && (
                        <Billboard follow={true}>
                          <mesh renderOrder={isSelected ? 999 : 0}>
                            <ringGeometry args={[isSelected ? 0.20 : 0.12, isSelected ? 0.24 : 0.15, 32]} />
                            <meshBasicMaterial 
                              color={isSelected ? "#FCD34D" : (isKiosk ? "#C084FC" : (isStair ? "#60A5FA" : "#ffffff"))} 
                              transparent 
                              opacity={isSelected ? 0.8 : 0.4} 
                              side={THREE.DoubleSide} 
                              depthTest={!isSelected}
                            />
                          </mesh>
                        </Billboard>
                      )}
                    </group>
                  );
                })}
              </Suspense>
              <OrbitControls makeDefault ref={controlsRef} enablePan={true} minDistance={1} maxDistance={1000} mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }} />
              <gridHelper args={[12, 16, '#C8CEEA', '#E4E7F5']} position={[0, -1.22, 0]} />
            </Canvas>
          </div>
        </div>

        <div className={styles.treePanel}>
          <div className={styles.treePanelHeader}><span>Node Tree</span></div>
          <div 
            className={`${styles.treeBody} tree-scroll`} 
            style={{ overflowY: 'auto', flex: 1, minHeight: 0, paddingBottom: '24px' }}
          >
            {floors.map((f) => {
              const savedNodes = f.nodes || [];

              return (
                <div key={f.id} className={styles.treeFloor}>
                  <div className={styles.treeFloorLabel} onClick={() => setFloor(`F${f.floor_number}`)}>
                    Floor {f.floor_number}&nbsp;
                    <span style={{ marginLeft: 'auto', fontFamily: 'var(--fs-font-mono)', fontSize: 10, color: 'var(--fs-text-3)' }}>{savedNodes.length}</span>
                  </div>
                  
                  {savedNodes.length === 0 ? (
                    <div style={{ padding: '4px 12px 4px 26px', fontSize: 11, color: 'var(--fs-text-3)', fontStyle: 'italic' }}>No locations mapped</div>
                  ) : (
                    savedNodes.map((node) => {
                      const displayName = node.display_name || node.location_desc;
                      const pairedSniffer = sniffers.find(s => s.location_node === node.id);
                      const isSelected = selectedNodeId === node.id;

                      return (
                        <div 
                          key={node.id} 
                          className={styles.treeNodeItem}
                          style={{
                            backgroundColor: isSelected ? 'rgba(252, 211, 77, 0.1)' : 'transparent',
                            borderLeft: isSelected ? '3px solid #FCD34D' : '3px solid transparent',
                            paddingLeft: isSelected ? '23px' : '26px' 
                          }}
                          onClick={() => {
                            setActiveTool('cursor');
                            setSelectedNodeId(node.id);
                          }}
                        >
                          {editingNodeId === node.id ? (
                            <div style={{ display: 'flex', gap: 6, width: '100%', alignItems: 'center' }}>
                              <input autoFocus value={editNodeName} onChange={(e) => setEditNodeName(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveEditNode(node.id); if (e.key === 'Escape') setEditingNodeId(null); }}
                                style={{ flex: 1, fontSize: 11, padding: '2px 4px', border: '1px solid var(--fs-border)', borderRadius: 4, background: 'var(--fs-bg)', color: 'var(--fs-text)' }}
                              />
                              <button className="btn btn-sm btn-primary" style={{ padding: '0 6px', fontSize: 10, height: 20 }} onClick={() => handleSaveEditNode(node.id)}>✓</button>
                              <button className="btn btn-sm btn-secondary" style={{ padding: '0 6px', fontSize: 10, height: 20 }} onClick={() => setEditingNodeId(null)}>✕</button>
                            </div>
                          ) : (
                            <>
                              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: isSelected ? '#FCD34D' : 'inherit' }}>
                                {isSelected ? '🟡' : (node.node_type === 'KK' ? '🟪' : (node.node_type === 'ST' ? '🔵' : (node.node_type === 'AN' ? '⚪' : '🔴')))} {displayName} 
                                {pairedSniffer && <span style={{ color: 'var(--fs-text-3)', fontSize: 10 }}> ({pairedSniffer.name})</span>}
                              </span>
                              <div style={{ display: 'flex', gap: 8 }}>
                                <span style={{ cursor: 'pointer', color: '#C084FC' }} title="Set as Kiosk" onClick={(e) => { e.stopPropagation(); handleMakeKiosk(node.id); }}>📍</span>
                                <span style={{ cursor: 'pointer', color: 'var(--fs-text-3)' }} title="Edit Name" onClick={(e) => { e.stopPropagation(); setEditingNodeId(node.id); setEditNodeName(displayName); }}>✏️</span>
                                <span style={{ cursor: 'pointer', color: '#EF4444' }} title="Delete Node" onClick={(e) => handleDeleteNode(node.id, e)}>🗑️</span>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Existing Toast */}
      {showToast && <div className={styles.toast}>✓ {showToast}</div>}

      {/* 👇 NEW: The Description Editor Modal */}
      {/* 👇 The Description Editor Modal (Visibility Updated) */}
      {isDescModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)', backdropFilter: 'blur(4px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--fs-bg)', padding: '24px', borderRadius: '12px',
            width: '450px', border: '1px solid var(--fs-border)',
            display: 'flex', flexDirection: 'column', gap: '16px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
          }}>
            {/* 👇 FIX: Set header text to explicit white */}
            <h3 style={{ margin: 0, color: '#FFFFFF', fontSize: '16px' }}>
              Edit Information: <span style={{ color: '#FCD34D' }}>{activeNode?.display_name}</span>
            </h3>
            
            <textarea
              value={descInputValue}
              onChange={(e) => setDescInputValue(e.target.value)}
              rows={6}
              placeholder="Enter detailed location info, operating hours, or department details..."
              style={{
                width: '100%', padding: '12px', borderRadius: '8px',
                // 👇 FIX: Darkened the textarea background slightly and forced pure white text
                backgroundColor: 'rgba(0,0,0,0.4)', color: '#FFFFFF', 
                border: '1px solid var(--fs-border)', resize: 'vertical',
                fontFamily: 'inherit', fontSize: '13px', outline: 'none'
              }}
              autoFocus
            />
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
              <button
                onClick={() => setIsDescModalOpen(false)}
                style={{ padding: '8px 16px', borderRadius: '6px', backgroundColor: 'transparent', color: '#EF4444', border: '1px solid #EF4444', cursor: 'pointer', fontSize: '12px' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveDescription}
                style={{ padding: '8px 16px', borderRadius: '6px', backgroundColor: '#10B981', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
              >
                Save Info
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 👇 NEW: The Kiosk Hardware Assignment Modal */}
      {isKioskModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)', backdropFilter: 'blur(4px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--fs-bg)', padding: '24px', borderRadius: '12px',
            width: '400px', border: '1px solid var(--fs-border)',
            display: 'flex', flexDirection: 'column', gap: '16px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
          }}>
            <h3 style={{ margin: 0, color: '#FFFFFF', fontSize: '16px' }}>
              Assign Hardware: <span style={{ color: '#C084FC' }}>{activeNode?.display_name}</span>
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--fs-text-3)', marginBottom: '4px', fontWeight: 'bold' }}>KIOSK NAME</label>
                <input
                  type="text"
                  value={kioskHardwareData.name}
                  onChange={(e) => setKioskHardwareData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Ground Floor Lobby Screen"
                  style={{
                    width: '100%', padding: '10px', borderRadius: '6px',
                    backgroundColor: 'rgba(0,0,0,0.4)', color: '#FFFFFF', 
                    border: '1px solid var(--fs-border)', outline: 'none', fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--fs-text-3)', marginBottom: '4px', fontWeight: 'bold' }}>MAC ADDRESS (Required)</label>
                <input
                  type="text"
                  value={kioskHardwareData.mac}
                  onChange={(e) => setKioskHardwareData(prev => ({ ...prev, mac: e.target.value.toUpperCase() }))}
                  placeholder="00:1A:2B:3C:4D:5E"
                  style={{
                    width: '100%', padding: '10px', borderRadius: '6px',
                    backgroundColor: 'rgba(0,0,0,0.4)', color: '#FCD34D', 
                    border: '1px solid var(--fs-border)', outline: 'none', fontSize: '13px',
                    fontFamily: 'monospace', letterSpacing: '1px'
                  }}
                  autoFocus
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
              <button
                onClick={() => setIsKioskModalOpen(false)}
                style={{ padding: '8px 16px', borderRadius: '6px', backgroundColor: 'transparent', color: '#EF4444', border: '1px solid #EF4444', cursor: 'pointer', fontSize: '12px' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveKioskHardware}
                style={{ padding: '8px 16px', borderRadius: '6px', backgroundColor: '#A855F7', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
              >
                Link Hardware
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}