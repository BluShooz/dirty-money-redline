'use client';
import { Canvas } from '@react-three/fiber';
import PlayerCar from '../game/PlayerCar';
import AICar from '../game/AICar';
import TrackManager from '../game/TrackManager';
import SceneLights from '../game/SceneLights';
import CameraController from '../game/CameraController';
import { useRef } from 'react';

export default function Page() {
  const playerRef = useRef<any>(null);

  return (
    <div style={{ width: '100vw', height: '100vh', background: 'black' }}>
      <Canvas shadows camera={{ position: [0, 5, 10], fov: 50 }}>
        <SceneLights />
        <TrackManager />
        {/* Pass ref properly */}
        <PlayerCar ref={playerRef} />
        <AICar startPos={[2, 0.5, -5]} speed={0.14} />
        <AICar startPos={[-2, 0.5, -10]} speed={0.16} />
        <AICar startPos={[1, 0.5, -15]} speed={0.13} />
        <AICar startPos={[-1, 0.5, -20]} speed={0.15} />
        <CameraController targetRef={playerRef} />
      </Canvas>
      <div style={{ position: 'absolute', top: 10, left: 10, color: 'white', fontFamily: 'monospace', zIndex: 10 }}>
        MPH: 0 | DIRTY MONEY: REDLINE
      </div>
    </div>
  );
}
