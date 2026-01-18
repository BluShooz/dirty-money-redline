'use client';

import { Canvas } from '@react-three/fiber';
import { Physics } from '../game/Physics';
import { PlayerCar } from '../game/PlayerCar';
import { AICar } from '../game/AICar';
import { TrackManager } from '../game/TrackManager';
import { CameraController } from '../game/CameraController';
import { GameEffects } from '../game/PostProcessing';
import { initInput } from '../game/Input';
import { useEffect, useState } from 'react';
import { useGameStore } from '../game/store';

// Basic UI Overlay
function UI() {
    const { speed, gear, engineRPM, currentTrack, setTrack, viewMode } = useGameStore();

    return (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none p-8 font-mono text-white">
            <div className="absolute top-8 left-8">
                <h1 className="text-4xl font-black italic tracking-tighter text-red-600">DIRTY MONEY: REDLINE</h1>
                <p className="text-sm opacity-50">VERCEL DEPLOY BUILD</p>
            </div>

            <div className="absolute top-8 right-8 text-right pointer-events-auto">
                <div className="bg-black/80 p-4 rounded border border-red-900/50 backdrop-blur-sm">
                    <p className="text-xs text-stone-400">TRACK SELECT</p>
                    <div className="flex flex-col gap-2 mt-2">
                        {['industrial', 'mountain', 'urban'].map(t => (
                            <button
                                key={t}
                                onClick={() => setTrack(t as any)}
                                className={`px-4 py-1 text-sm ${currentTrack === t ? 'bg-red-600 text-white' : 'bg-stone-800 text-stone-400'}`}
                            >
                                {t.toUpperCase()}
                            </button>
                        ))}
                    </div>
                </div>
                <p className="mt-4 text-xs opacity-50">CAM: {viewMode.toUpperCase()}</p>
            </div>

            <div className="absolute bottom-8 right-8 text-right">
                <div className="text-6xl font-black tracking-tighter">{speed} <span className="text-xl text-stone-500">KM/H</span></div>
                <div className="flex gap-2 justify-end items-end">
                    <div className="text-2xl font-bold text-red-500">GEAR {gear}</div>
                    <div className="text-sm">{engineRPM} RPM</div>
                </div>
            </div>
        </div>
    );
}

export default function GameCanvas() {
    useEffect(() => {
        return initInput();
    }, []);

    return (
        <div className="w-full h-screen bg-black relative">
            <Canvas shadows camera={{ position: [0, 5, 10], fov: 50 }}>
                <Physics>
                    <TrackManager />
                    <PlayerCar />
                    <AICar startPos={[5, 2, 0]} color="#444" speedFactor={0.9} />
                    <AICar startPos={[-5, 2, 0]} color="#556" speedFactor={0.85} />
                    <AICar startPos={[10, 2, -10]} color="#822" speedFactor={0.95} />
                    <CameraController />
                </Physics>
                <GameEffects />
            </Canvas>
            <UI />
        </div>
    );
}
