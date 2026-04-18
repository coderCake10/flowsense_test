// kiosk/src/three/BuildingScene/index.jsx
// Canvas root for the attract screen 3D scene.
//
// WHY R3F (React Three Fiber) instead of plain Three.js:
//   Plain Three.js requires imperative lifecycle management —
//   scene.add(), geometry.dispose(), renderer.dispose() on every
//   unmount. R3F handles this automatically via React's component
//   lifecycle, preventing memory leaks on a kiosk that runs 24/7.
//
// PLACEHOLDER MODEL:
//   EYABuilding.jsx renders a procedural mesh.
//   Once AutoCAD export is ready, swap it with:
//     <primitive object={useGLTF('/eya-building.glb').scene} />

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';
import EYABuilding from './EYABuilding';
import Particles   from './Particles';
import PathOverlay  from './PathOverlay';

/**
 * @param {{ style?: React.CSSProperties }} props
 */
export default function BuildingScene({ style }) {
  return (
    <Canvas
      style={style}
      camera={{ position: [4.5, 2.8, 6.5], fov: 38 }}
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      {/* Lighting */}
      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 10, 5]} intensity={1.2} castShadow
        shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[-4, 2, -4]} intensity={0.7} color="#7886c7" />
      <pointLight position={[0,  5,  0]} intensity={0.4} color="#a9b5df" />

      {/* Building — gently floating via Drei Float helper */}
      <Suspense fallback={null}>
        <Float speed={1.2} rotationIntensity={0.08} floatIntensity={0.3}>
          <EYABuilding />
        </Float>
      </Suspense>

      <gridHelper args={[22, 32, '#2d336b', '#1e2249']} position={[0, -2.2, 0]} />
      <Particles />
      <PathOverlay />

      {/* Auto-rotate orbit — zoom/pan disabled for kiosk safety */}
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.7}
        maxPolarAngle={Math.PI / 2.1}
        minPolarAngle={Math.PI / 4}
      />
    </Canvas>
  );
}
