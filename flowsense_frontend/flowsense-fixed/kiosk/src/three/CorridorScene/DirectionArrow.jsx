// kiosk/src/three/CorridorScene/DirectionArrow.jsx
// Animated 3D AR-style direction arrow shown during navigation.
// Bobs up and down and pulses with a glow ring.

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

const Y_ROT = { forward: 0, left: Math.PI / 2, right: -Math.PI / 2 };

/**
 * @param {{ direction?: 'forward'|'left'|'right' }} props
 */
export default function DirectionArrow({ direction = 'forward' }) {
  const ref = useRef();

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.z = -4 + Math.sin(t * 2) * 0.14;
    ref.current.position.y = -0.5 + Math.sin(t * 1.5) * 0.07;
  });

  return (
    <group ref={ref} position={[0, -0.5, -4]} rotation={[0, Y_ROT[direction] ?? 0, 0]}>
      {/* Shaft */}
      <mesh position={[0, 0, 0.22]}>
        <cylinderGeometry args={[0.04, 0.04, 0.52, 12]} />
        <meshStandardMaterial color="#4f5fd4" emissive="#4f5fd4" emissiveIntensity={1.6} transparent opacity={0.92} />
      </mesh>
      {/* Arrowhead */}
      <mesh position={[0, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.13, 0.3, 16]} />
        <meshStandardMaterial color="#7886c7" emissive="#7886c7" emissiveIntensity={2} />
      </mesh>
      {/* Glow ring */}
      <mesh>
        <torusGeometry args={[0.19, 0.016, 8, 32]} />
        <meshStandardMaterial color="#a9b5df" emissive="#a9b5df" emissiveIntensity={2.2} transparent opacity={0.65} />
      </mesh>
      <pointLight intensity={1.2} distance={3} color="#4f5fd4" />
    </group>
  );
}
