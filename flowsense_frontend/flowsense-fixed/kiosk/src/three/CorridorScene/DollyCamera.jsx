// kiosk/src/three/CorridorScene/DollyCamera.jsx
// Looping first-person dolly camera — simulates walking through corridor.
// PLACEHOLDER: Replace with real camera path once EYA corridor model loads.

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';

export default function DollyCamera() {
  const ref = useRef();

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.z = 20 - (t * 0.45) % 50;
    ref.current.position.y = 0.4 + Math.sin(t * 0.55) * 0.035;
    ref.current.rotation.y = Math.sin(t * 0.22) * 0.04;
  });

  return (
    <group ref={ref}>
      <PerspectiveCamera makeDefault fov={74} near={0.1} far={80} />
    </group>
  );
}
