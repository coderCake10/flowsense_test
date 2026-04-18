import { Suspense, useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html, Billboard, Text } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion'; // 👈 NEW IMPORTS
import * as THREE from 'three';
import { useKioskStore } from '../../store/useKioskStore';
import api from '../../services/api';

// ── Component 1: Building Model (With Click Shield) ──────────────────────────
function BuildingModel({ url }) {
  const { scene } = useGLTF(url);
  
  const clonedScene = useMemo(() => scene.clone(), [scene, url]);
  
  useEffect(() => {
    if (!clonedScene) return;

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
  }, [clonedScene, url]);

  return <primitive object={clonedScene} onClick={(e) => e.stopPropagation()} />;
}

// ── Component 2: Glowing Path (With Click Shield) ────────────────────────────
// kiosk/src/components/Kiosk3DView/index.jsx

function PathLine({ path }) {
  const curve = useMemo(() => {
    if (!path || path.length < 2) return null;
    const PATH_ELEVATION = 0.15; 
    const points = path.map(p => new THREE.Vector3(
      parseFloat(p.x), 
      parseFloat(p.y) + PATH_ELEVATION, 
      parseFloat(p.z)
    ));

    // 👇 THE FIX: Create a strict linear path instead of a curved spline
    const straightPath = new THREE.CurvePath();
    for (let i = 0; i < points.length - 1; i++) {
      straightPath.add(new THREE.LineCurve3(points[i], points[i + 1]));
    }
    
    return straightPath;
  }, [path]);

  if (!curve) return null;

  return (
    <mesh onClick={(e) => e.stopPropagation()}>
      {/* Note: I changed the 100 tubular segments to be dynamic based on your path length. 
        This prevents the geometry from stretching weirdly over very long straightaways.
      */}
      <tubeGeometry args={[curve, path.length * 10, 0.04, 8, false]} />
      <meshStandardMaterial color="#FCD34D" emissive="#FCD34D" emissiveIntensity={4} transparent opacity={0.9} />
    </mesh>
  );
}

// ── Component 3: Node Network ────────────────────────────────────────────────
function NodeNetwork({ nodes, selectedDest, onSelectDest, myHardwareNodeId}) {
  useFrame(() => {
    const labels = document.querySelectorAll('.kiosk-label-inner, .kiosk-hud-label');
    if (labels.length < 2) return;
    const rects = Array.from(labels).map(el => ({ el, rect: el.getBoundingClientRect(), offsetX: 0 }));
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]; const b = rects[j];
        const aRight = a.rect.right + a.offsetX; const aLeft = a.rect.left + a.offsetX;
        const bRight = b.rect.right + b.offsetX; const bLeft = b.rect.left + b.offsetX;
        const isOverlapping = !(aRight < bLeft - 8 || aLeft > bRight + 8 || a.rect.bottom < b.rect.top || a.rect.top > b.rect.bottom);
        if (isOverlapping) { const push = ((aRight - bLeft) / 2) + 8; a.offsetX -= push; b.offsetX += push; }
      }
    }
    rects.forEach(({ el, offsetX }) => { el.style.transform = `translateX(${offsetX}px)`; });
  });

  return nodes.map((node) => {
    const isTarget = selectedDest?.id === node.id;
    const isRM     = node.node_type === 'RM';
    const isStair = node.node_type === 'ST';
    const isKiosk = node.node_type === 'KK';
    
    const isNavigating = !!selectedDest; 

    const isMyKiosk = isKiosk && node.id === myHardwareNodeId;

    // 👇 Dim other kiosks slightly so the active one pops more
    const nodeColor = isTarget ? "#FCD34D" : (isMyKiosk ? "#A855F7" : (isKiosk ? "#8B5CF6" : (isStair ? "#3B82F6" : "#4ade80")));

    
    return (
      <group 
        key={node.id} 
        position={[parseFloat(node.x_pos), parseFloat(node.y_pos), parseFloat(node.z_pos)]}
        onClick={!isKiosk ? (e) => {
          e.stopPropagation();
          onSelectDest(node);
        } : undefined}
      >
        <mesh>
          {/* 👇 FIX 1: Change isKiosk to isMyKiosk so only YOUR kiosk gets the big sphere */}
          <sphereGeometry args={[isTarget || isMyKiosk ? 0.15 : 0.08, 16, 16]} />
          <meshStandardMaterial color={nodeColor} emissive={nodeColor} emissiveIntensity={isTarget || isMyKiosk ? 3 : 1} depthTest={false} transparent={true} />
        </mesh>
        
        {/* 👇 FIX: Show standard labels for Rooms AND "Other" Kiosks */}
        {(isRM || (isKiosk && !isMyKiosk)) && !isTarget && !isNavigating && (
          <Html center zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
            <div style={{ position: 'relative' }}>
              <div 
                className="kiosk-label-inner"
                // Only allow clicking if it's a Room
                onPointerDown={(e) => { e.stopPropagation(); if (isRM) onSelectDest(node); }}
                style={{
                  pointerEvents: 'auto', 
                  cursor: isRM ? 'pointer' : 'default', 
                  background: 'rgba(15, 15, 19, 0.85)',
                  // Give kiosks a slight purple border, rooms get green
                  border: `1px solid ${isKiosk ? 'rgba(139, 92, 246, 0.4)' : 'rgba(74, 222, 128, 0.4)'}`,
                  color: '#A9B5DF', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', whiteSpace: 'nowrap',
                  backdropFilter: 'blur(4px)', marginTop: '25px', transition: 'transform 0.1s ease-out' 
                }}
              >
                {/* 👇 FIX: Explicitly check what type of node this is for the text */}
                {isRM ? node.display_name : "KIOSK"}
              </div>
            </div>
          </Html>
        )}

        {/* 👇 FIX 2: Change isKiosk to isMyKiosk so only YOUR kiosk gets the HUD wrapper */}
        {(isTarget || isMyKiosk) && (
          <Html center zIndexRange={[1000, 0]} style={{ pointerEvents: 'none' }}>
            <div style={{ position: 'relative' }}>
              <div 
                className="kiosk-hud-label"
                style={{
                  background: '#1a1b26', border: `1px solid ${isMyKiosk ? '#A855F7' : '#FCD34D'}`,
                  color: isMyKiosk ? '#C084FC' : '#FCD34D', padding: '6px 12px', borderRadius: '4px',
                  fontSize: '12px', fontWeight: '800', whiteSpace: 'nowrap',
                  boxShadow: `0 0 15px ${isMyKiosk ? 'rgba(168, 85, 247, 0.3)' : 'rgba(252, 211, 77, 0.3)'}`,
                  marginBottom: '60px', transition: 'transform 0.1s ease-out',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px'
                }}
              >
                {/* 👇 FIX 3: Change isKiosk to isMyKiosk for the exact text rendering */}
                <span>{isMyKiosk ? "▼ YOU ARE HERE" : "▼ DESTINATION"}</span>
                {isTarget && <span style={{ fontSize: '10px', color: '#A9B5DF', fontWeight: '400' }}>{node.display_name}</span>}
              </div>
            </div>
          </Html>
        )}
      </group>
    );
  });
}

// ── Component 4: Information Sidebar Overlay ─────────────────────────────────
function DestinationInfoSidebar({ selectedDest, onClose }) {
  return (
    <AnimatePresence>
      {selectedDest && (
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 120 }}
          onPointerDown={(e) => e.stopPropagation()} // Shield: prevents map dragging/deselection
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: '400px',
            background: 'hsla(243, 35%, 20%, 0.29)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)', // Safari support
            borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
            zIndex: 2000,
            color: '#fff',
            padding: '60px 40px',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '-20px 0 50px rgba(0, 0, 0, 0.5)',
          }}
        >
          <button 
            onClick={onClose}
            style={{
              position: 'absolute', top: '30px', right: '30px', background: 'none', 
              border: 'none', color: '#A9B5DF', fontSize: '20px', cursor: 'pointer'
            }}
          >
            ✕
          </button>
          
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: '11px', letterSpacing: '2px', color: '#3B82F6', fontWeight: 'bold', marginBottom: '10px', display: 'block' }}>
              LOCATION DETAILS
            </span>
            <h1 style={{ fontSize: '36px', fontWeight: 800, margin: 0, color: '#FCD34D', lineHeight: 1.1 }}>
              {selectedDest.display_name}
            </h1>
            
            <div style={{ width: '50px', height: '4px', background: '#FCD34D', margin: '30px 0' }} />
            
            <p style={{ fontSize: '16px', lineHeight: 1.6, color: '#A9B5DF', marginTop: '20px' }}>
              {selectedDest.location_desc || "No additional description provided for this campus unit."}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '30px', marginTop: 'auto' }}>
            <div>
              <label style={{ display: 'block', fontSize: '10px', color: '#6B7280', marginBottom: '5px', fontWeight: 'bold' }}>FLOOR</label>
              <span style={{ fontWeight: 'bold', fontSize: '14px' }}>Level {selectedDest.floor_number || '1'}</span>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '10px', color: '#6B7280', marginBottom: '5px', fontWeight: 'bold' }}>STATUS</label>
              <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#10B981' }}>Available</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Main Default Function ────────────────────────────────────────────────────
export default function Kiosk3DView() {
  const activeFloor = useKioskStore((s) => s.activeFloor);
  const setActiveFloor = useKioskStore((s) => s.setActiveFloor); 
  const selectedDest = useKioskStore((s) => s.selectedDest);
  const setDest = useKioskStore((s) => s.setDest); 
  const navigationPath = useKioskStore((s) => s.navigationPath);
  const setNavigationPath = useKioskStore((s) => s.setNavigationPath);
  
  const [allFloors, setAllFloors] = useState([]);
  const controlsRef = useRef();
  const clickStartPos = useRef({ x: 0, y: 0 });

  // 👇 NEW: State to hold our specific hardware's Node ID
  const [myHardwareNodeId, setMyHardwareNodeId] = useState(null);

  useEffect(() => {
    api.get('buildings/1/')
      .then(res => setAllFloors(res.data.floors))
      .catch(err => console.error("Failed to fetch map data:", err));
  }, []);

  // 👇 NEW: The Boot Sequence
  // 👇 NEW: The Boot Sequence
  useEffect(() => {
    if (allFloors.length === 0) return;

    const bootDevice = async () => {
      const myMac = localStorage.getItem('FLOWSENSE_MAC');
      if (!myMac) return; 

      try {
        // 1. Fetch all kiosks, bypassing the missing Django query filter
        const res = await api.get('kiosks/');
        const allKiosks = res.data || [];

        // 2. Precisely find the kiosk matching this tablet's local MAC
        const myProfile = allKiosks.find(k => 
          String(k.mac_address || '').toUpperCase() === String(myMac).toUpperCase()
        );

        if (myProfile) {
          // 3. Force integer conversion so the strict === check in NodeNetwork doesn't fail
          // Checks both 'node' and 'node_id' to be safe with DRF serializer naming
          const resolvedNodeId = parseInt(myProfile.node || myProfile.node_id, 10);
          
          if (!isNaN(resolvedNodeId)) {
            setMyHardwareNodeId(resolvedNodeId); // Lock in our exact identity

            // Snap the camera to the floor where THIS physical kiosk lives
            const myFloor = allFloors.find(f => (f.nodes || []).some(n => n.id === resolvedNodeId));
            if (myFloor) setActiveFloor(`F${myFloor.floor_number}`);
          }
        }
      } catch (err) {
        console.error("Hardware Identification failed:", err);
      }
    };
    bootDevice();
  }, [allFloors, setActiveFloor]);

  // 👇 UPDATED: Pathfinding logic using our specific node
  useEffect(() => {
    // Halt if we haven't identified ourselves yet
    if (!selectedDest || allFloors.length === 0 || !myHardwareNodeId) {
      setNavigationPath([]);
      return;
    }
    
    const getPath = async () => {
      try {
        // Calculate path starting from OUR specific Node ID
        const res = await api.get(`navigation/path/?start=${myHardwareNodeId}&end=${selectedDest.id}`);
        setNavigationPath(res.data);
      } catch (err) { 
        console.error("Pathfinding failed:", err); 
      }
    };
    getPath();
  }, [selectedDest, allFloors, myHardwareNodeId, setNavigationPath]);

useEffect(() => {
    if (controlsRef.current) controlsRef.current.reset();
  }, [activeFloor]);

  // 👇 FIX: Restore these two lines that got deleted!
  const currentFloorNum = parseInt(String(activeFloor).replace('F', ''), 10) || 1;
  const floorData = allFloors.find(f => f.floor_number === currentFloorNum) || null;

  const rawModelUrl = floorData?.model_file;
  const modelUrl = rawModelUrl ? (rawModelUrl.startsWith('http') ? rawModelUrl : `http://127.0.0.1:8000${rawModelUrl}`) : null;
  const nodes = (floorData?.nodes || []).filter(node => node.node_type !== 'AN');
  const currentFloorPath = navigationPath.filter(p => p.floor === floorData?.id);

  return (
    // 👇 Made this container relative and hidden overflow so the sidebar stays strictly inside the 3D area
    <div style={{ position: 'relative', overflow: 'hidden', width: '100%', height: '100%', background: 'radial-gradient(circle, #1a1b26 0%, #0f0f13 100%)' }}>
      <motion.div
        animate={{ x: selectedDest ? -200 : 0 }} // Shifts left by half the sidebar's width
        transition={{ type: 'spring', damping: 25, stiffness: 120 }} // Matches the sidebar's exact animation physics
        style={{ width: '100%', height: '100%' }}
      >
      <Canvas camera={{ position: [15, 15, 15], fov: 45 }}>
        <ambientLight intensity={0.6} />
        <pointLight position={[10, 10, 10]} intensity={1.5} color="#7886C7" />
        <directionalLight position={[-5, 5, 5]} intensity={0.8} />

        <Suspense fallback={<Text position={[0,0,0]} color="#A9B5DF" fontSize={0.5}>Building Map...</Text>}>
          
          <mesh 
            rotation={[-Math.PI / 2, 0, 0]} 
            position={[0, -1.25, 0]} 
            onPointerDown={(e) => {
              clickStartPos.current = { x: e.screenX, y: e.screenY };
            }}
            onClick={(e) => {
              const dragDistance = Math.sqrt(
                Math.pow(e.screenX - clickStartPos.current.x, 2) + 
                Math.pow(e.screenY - clickStartPos.current.y, 2)
              );
              if (dragDistance < 10) {
                setDest(null);
              }
            }}
          >
            <planeGeometry args={[100, 100]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>

          {modelUrl ? (
            <BuildingModel key={floorData?.id} url={modelUrl} />
          ) : (
            <Text position={[0,0,0]} color="#EF4444" fontSize={0.4}>No 3D Model found for {activeFloor}</Text>
          )}
          
          <PathLine path={currentFloorPath} />
          <NodeNetwork nodes={nodes} selectedDest={selectedDest} onSelectDest={setDest} myHardwareNodeId={myHardwareNodeId}/>
        </Suspense>

        <OrbitControls ref={controlsRef} enableDamping={true} dampingFactor={0.05} maxDistance={50} minDistance={2} />
        <gridHelper args={[20, 20, '#2d2d3a', '#1a1a24']} position={[0, -1.22, 0]} />
      </Canvas>
      </motion.div>

      {/* 👇 Added the animated Sidebar overlay right here! */}
      <DestinationInfoSidebar selectedDest={selectedDest} onClose={() => setDest(null)} />
    </div>
  );
}