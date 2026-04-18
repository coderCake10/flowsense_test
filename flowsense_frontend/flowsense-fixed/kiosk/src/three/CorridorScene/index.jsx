// kiosk/src/three/CorridorScene/index.jsx
// Canvas root for the first-person navigation corridor scene.
// Fog is used to hide the corridor's finite end gracefully.

import { Canvas } from '@react-three/fiber';
import Corridor       from './Corridor';
import DirectionArrow from './DirectionArrow';
import DollyCamera    from './DollyCamera';

/**
 * @param {{ style?: React.CSSProperties, direction?: 'forward'|'left'|'right' }} props
 */
export default function CorridorScene({ style, direction = 'forward' }) {
  return (
    <Canvas
      style={style}
      shadows
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false }}
    >
      <ambientLight intensity={0.14} />
      {/* Fog: hides the corridor end and adds depth */}
      <fog attach="fog" args={['#06091a', 8, 42]} />
      <Corridor />
      <DirectionArrow direction={direction} />
      <DollyCamera />
    </Canvas>
  );
}
