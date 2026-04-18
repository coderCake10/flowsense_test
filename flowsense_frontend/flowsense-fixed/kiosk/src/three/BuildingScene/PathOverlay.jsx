// kiosk/src/three/BuildingScene/PathOverlay.jsx
// Floating path node spheres and connecting line on the attract screen.
// Visualises a sample route to hint at the navigation feature.

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const NODES = [
  { pos: [-2.2, -1.8,  1.8], isStart: true,  isEnd: false },
  { pos: [-0.8, -1.8,  0.9], isStart: false, isEnd: false },
  { pos: [ 0.4, -1.8,  0.2], isStart: false, isEnd: false },
  { pos: [ 1.5, -1.8, -0.6], isStart: false, isEnd: false },
  { pos: [ 2.4, -1.8, -1.4], isStart: false, isEnd: true  },
];

function PathNode({ position, color, scale = 1 }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current)
      ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 1.4 + position[0]) * 0.06;
  });
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[0.07 * scale, 16, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} roughness={0} />
    </mesh>
  );
}

function PathLine() {
  const geometry = useMemo(() => {
    const points = NODES.map(({ pos }) => new THREE.Vector3(...pos));
    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);
  const material = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#7886c7', transparent: true, opacity: 0.45 }),
    []
  );
  return <line geometry={geometry} material={material} />;
}

export default function PathOverlay() {
  return (
    <group>
      <PathLine />
      {NODES.map(({ pos, isStart, isEnd }, i) => (
        <PathNode
          key={i}
          position={pos}
          color={isStart ? '#22C55E' : isEnd ? '#F87171' : '#4f5fd4'}
          scale={isStart || isEnd ? 1.7 : 1}
        />
      ))}
    </group>
  );
}
