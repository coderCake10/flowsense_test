// kiosk/src/three/BuildingScene/EYABuilding.jsx
// Procedural 6-floor EYA Building mesh for the attract screen.
// PLACEHOLDER: Replace with AutoCAD glTF export when ready.
// See: kiosk/public/eya-building.glb
//
// HOW TO SWAP IN THE REAL MODEL:
//   import { useGLTF } from '@react-three/drei';
//   const { scene } = useGLTF('/eya-building.glb');
//   return <primitive object={scene} />;
//   useGLTF.preload('/eya-building.glb');

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const NUM_FLOORS = 6;
const FLOOR_H    = 0.28;
const FLOOR_GAP  = 0.38;
const STEP       = FLOOR_H + FLOOR_GAP;
const TOTAL_H    = NUM_FLOORS * STEP;

function WindowPane({ position, lit }) {
  return (
    <mesh position={position}>
      <planeGeometry args={[0.18, 0.14]} />
      <meshStandardMaterial
        color={lit ? '#f7dc6f' : '#1a2060'}
        emissive={lit ? '#f7dc6f' : '#000000'}
        emissiveIntensity={lit ? 1.2 : 0}
        roughness={0.1}
      />
    </mesh>
  );
}

function WindowRow({ position, rotation, count = 5 }) {
  const panes = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ offset: (i - (count-1)/2) * 0.42, lit: Math.random() > 0.35 })),
    [count]
  );
  return (
    <group position={position} rotation={rotation}>
      {panes.map(({ offset, lit }, i) => <WindowPane key={i} position={[offset, 0, 0]} lit={lit} />)}
    </group>
  );
}

function FloorSlab({ y, index, width = 2.8, depth = 1.6, height = 0.28 }) {
  const color = useMemo(() => new THREE.Color().setHSL(0.62, 0.55, 0.26 + index * 0.035), [index]);
  return (
    <group position={[0, y, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.2} />
      </mesh>
      <WindowRow position={[0, 0.04, depth/2 + 0.001]} rotation={[0,0,0]} count={5} />
      <WindowRow position={[width/2 + 0.001, 0.04, 0]} rotation={[0,Math.PI/2,0]} count={2} />
    </group>
  );
}

export default function EYABuilding() {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (groupRef.current) groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.18) * 0.18;
  });
  return (
    <group ref={groupRef} position={[0, -TOTAL_H/2, 0]}>
      {Array.from({ length: NUM_FLOORS }, (_, i) => <FloorSlab key={i} y={i * STEP} index={i} />)}
      <mesh position={[0, NUM_FLOORS * STEP + 0.12, 0]}>
        <boxGeometry args={[2.6, 0.18, 1.4]} />
        <meshStandardMaterial color="#2d336b" roughness={0.4} metalness={0.3} />
      </mesh>
    </group>
  );
}
