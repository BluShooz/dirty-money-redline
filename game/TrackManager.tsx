import { useState } from 'react';
import { useGLTF, Html } from '@react-three/drei';

// Placeholder strings for now, usage disabled to prevent crash
const TRACKS: any = {
    industrial: '/assets/tracks/industrial.glb',
    mountain: '/assets/tracks/mountain.glb',
    underpass: '/assets/tracks/underpass.glb',
}

export default function TrackManager() {
    const [currentTrack, setCurrentTrack] = useState<'industrial' | 'mountain' | 'underpass'>('industrial');

    // const { scene } = useGLTF(TRACKS[currentTrack]); // Disabled for stability

    return (
        <>
            <group>
                {/* Ground */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -50]}>
                    <planeGeometry args={[100, 200]} />
                    <meshStandardMaterial
                        color={currentTrack === 'industrial' ? '#222' : currentTrack === 'mountain' ? '#543' : '#112'}
                    />
                </mesh>

                {/* Environment Props */}
                {currentTrack === 'industrial' && (
                    <mesh position={[10, 2, -10]}>
                        <boxGeometry args={[5, 10, 5]} />
                        <meshStandardMaterial color="#555" />
                    </mesh>
                )}
            </group>

            <Html position={[0, 10, 0]} style={{ position: 'absolute', top: 10, left: 10, pointerEvents: 'none' }}>
                <div style={{ pointerEvents: 'auto', display: 'flex', gap: '10px' }}>
                    <button onClick={() => setCurrentTrack('industrial')} style={{ padding: '5px', background: 'white' }}>Industrial</button>
                    <button onClick={() => setCurrentTrack('mountain')} style={{ padding: '5px', background: 'white' }}>Mountain</button>
                    <button onClick={() => setCurrentTrack('underpass')} style={{ padding: '5px', background: 'white' }}>Underpass</button>
                </div>
            </Html>
        </>
    );
}
