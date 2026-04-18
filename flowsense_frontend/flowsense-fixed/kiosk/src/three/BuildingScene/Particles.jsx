// kiosk/src/three/BuildingScene/Particles.jsx
// Ambient floating point cloud for the attract screen background.
// Rendered as a single BufferGeometry for performance.

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * @param {{ count?: number }} props
 */
export default function Particles({ count = 70 }) {
  const ref = useRef();

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 12;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 9;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.04;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#a9b5df" size={0.04} transparent opacity={0.55} sizeAttenuation />
    </points>
  );
}
