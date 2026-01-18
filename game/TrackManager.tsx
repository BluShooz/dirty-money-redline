import { useGameStore, TrackId } from './store';
import { Environment, Stars, Cloud, Sparkles } from '@react-three/drei';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { Vector3 } from 'three';

// WAYPOINTS (Simple loop for demo)
// Industrial: Oval-ish
const INDUSTRIAL_WAYPOINTS = [
    new Vector3(0, 0, 0),
    new Vector3(0, 0, 50),
    new Vector3(20, 0, 80),
    new Vector3(50, 0, 50),
    new Vector3(50, 0, -50),
    new Vector3(20, 0, -80),
    new Vector3(0, 0, -50),
];

// Mountain: Winding
const MOUNTAIN_WAYPOINTS = [
    new Vector3(0, 0, 0),
    new Vector3(0, 0, 40),
    new Vector3(-30, 0, 60),
    new Vector3(-60, 0, 40),
    new Vector3(-60, 0, -40),
    new Vector3(-30, 0, -60),
    new Vector3(0, 0, -40),
];

// Urban: Tight corners
const URBAN_WAYPOINTS = [
    new Vector3(0, 0, 0),
    new Vector3(0, 0, 60),
    new Vector3(40, 0, 60),
    new Vector3(40, 0, -40),
    new Vector3(-40, 0, -40),
    new Vector3(-40, 0, 40),
    new Vector3(0, 0, 40),
];

export const TRACK_DATA = {
    industrial: { waypoints: INDUSTRIAL_WAYPOINTS, color: '#050505', fog: 0.02 },
    mountain: { waypoints: MOUNTAIN_WAYPOINTS, color: '#2a1a10', fog: 0.01 },
    urban: { waypoints: URBAN_WAYPOINTS, color: '#001122', fog: 0.03 },
};

export function TrackManager() {
    const { currentTrack } = useGameStore();
    const config = TRACK_DATA[currentTrack];

    return (
        <group>
            <color attach="background" args={[config.color]} />
            <fogExp2 attach="fog" args={[config.color, config.fog]} />

            {/* LIGHTING & ENV */}
            {currentTrack === 'industrial' && (
                <>
                    <Environment preset="city" blur={1} />
                    <ambientLight intensity={0.1} />
                    <directionalLight position={[10, 20, 10]} intensity={0.5} castShadow />
                    <Sparkles count={5000} scale={[200, 50, 200]} size={6} speed={2} opacity={0.5} position={[0, 10, 0]} />
                </>
            )}
            {currentTrack === 'mountain' && (
                <>
                    <Environment preset="sunset" blur={0.5} />
                    <ambientLight intensity={0.4} color="#fab" />
                    <directionalLight position={[-50, 20, -50]} intensity={2} color="#fb0" castShadow />
                    <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
                </>
            )}
            {currentTrack === 'urban' && (
                <>
                    <Environment preset="night" blur={0.8} />
                    <ambientLight intensity={0.2} color="#aaf" />
                    <spotLight position={[0, 20, 0]} intensity={10} angle={0.5} penumbra={1} castShadow />
                </>
            )}

            {/* GROUND */}
            <RigidBody type="fixed" friction={1} restitution={0}>
                <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                    <planeGeometry args={[500, 500]} />
                    <meshStandardMaterial
                        color="#222"
                        roughness={currentTrack === 'industrial' ? 0.2 : 0.8} // Wet vs Dry
                        metalness={currentTrack === 'industrial' ? 0.4 : 0.1}
                    />
                </mesh>
            </RigidBody>

            {/* WALLS (Procedural Generation based on Waypoints?) 
            For now, simple bounding box arena. 
        */}
            <RigidBody type="fixed">
                <CuboidCollider args={[100, 10, 1]} position={[0, 5, 100]} />
                <CuboidCollider args={[100, 10, 1]} position={[0, 5, -100]} />
                <CuboidCollider args={[1, 10, 100]} position={[100, 5, 0]} />
                <CuboidCollider args={[1, 10, 100]} position={[-100, 5, 0]} />

                {/* Visual Walls */}
                <mesh position={[0, 5, 100]}>
                    <boxGeometry args={[200, 10, 2]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
                <mesh position={[0, 5, -100]}>
                    <boxGeometry args={[200, 10, 2]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
                <mesh position={[100, 5, 0]}>
                    <boxGeometry args={[2, 10, 200]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
                <mesh position={[-100, 5, 0]}>
                    <boxGeometry args={[2, 10, 200]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
            </RigidBody>

            {/* Track Props (Obstacles) */}
            <RigidBody type="fixed">
                <mesh position={[20, 2, 20]} castShadow receiveShadow>
                    <boxGeometry args={[4, 4, 4]} />
                    <meshStandardMaterial color="#555" />
                </mesh>
                <mesh position={[-30, 2, -20]} castShadow receiveShadow>
                    <boxGeometry args={[4, 4, 4]} />
                    <meshStandardMaterial color="#555" />
                </mesh>
            </RigidBody>
        </group>
    );
}
