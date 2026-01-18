import { useGLTF } from '@react-three/drei';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function AICar({ startPos = [0, 0.5, 0], speed = 0.15 }: any) {
    const ref = useRef<THREE.Group>(null);
    // const { scene } = useGLTF('/assets/cars/ai_car.glb');

    useFrame((state, delta) => {
        if (!ref.current) return;
        ref.current.position.z -= speed * 60 * delta; // Adjust speed for delta

        // Reset if too far
        if (ref.current.position.z < -100) {
            ref.current.position.z = 20;
        }
    });

    return (
        <group ref={ref} position={startPos}>
            <mesh position={[0, 0.25, 0]}>
                <boxGeometry args={[1, 0.5, 2]} />
                <meshStandardMaterial color="blue" />
            </mesh>
        </group>
    );
}
