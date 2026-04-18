// kiosk/src/three/CorridorScene/Corridor.jsx
// Static corridor geometry — floor, ceiling, walls, overhead light strips.
// PLACEHOLDER: Replace with actual EYA corridor geometry from glTF model.

import { useMemo } from 'react';
import * as THREE from 'three';

const LENGTH = 60;

function TiledFloor() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1a2060', roughness: 0.65, metalness: 0.12 }), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]} receiveShadow>
      <planeGeometry args={[6, LENGTH, 6, 60]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

function Ceiling() {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 1.8, 0]}>
      <planeGeometry args={[6, LENGTH]} />
      <meshStandardMaterial color="#0e1235" roughness={0.9} />
    </mesh>
  );
}

function Wall({ side }) {
  return (
    <mesh position={[side * 3, 0.1, 0]}>
      <planeGeometry args={[LENGTH, 3.4]} />
      <meshStandardMaterial color="#1e2249" roughness={0.75} metalness={0.05} side={THREE.FrontSide} />
    </mesh>
  );
}

function Baseboard({ side }) {
  return (
    <mesh position={[side * 2.95, -1.35, 0]}>
      <boxGeometry args={[0.08, 0.5, LENGTH]} />
      <meshStandardMaterial color="#2d336b" metalness={0.4} roughness={0.4} />
    </mesh>
  );
}

function LightStrips() {
  const positions = useMemo(() => Array.from({ length: 9 }, (_, i) => i * 7 - 26), []);
  return (
    <>
      {positions.map((z, i) => (
        <group key={i} position={[0, 1.74, z]}>
          <mesh>
            <boxGeometry args={[0.38, 0.06, 0.85]} />
            <meshStandardMaterial color="#c8d6ff" emissive="#c8d6ff" emissiveIntensity={2.2} roughness={0.1} />
          </mesh>
          <pointLight position={[0, -0.12, 0]} intensity={1.6} distance={7} color="#a9b5df" decay={2} />
        </group>
      ))}
    </>
  );
}

export default function Corridor() {
  return (
    <group>
      <TiledFloor />
      <Ceiling />
      <Wall side={1} />
      <Wall side={-1} />
      <Baseboard side={1} />
      <Baseboard side={-1} />
      <LightStrips />
    </group>
  );
}
