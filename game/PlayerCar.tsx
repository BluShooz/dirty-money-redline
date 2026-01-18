import { useGLTF } from '@react-three/drei';
import { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function PlayerCar({ position = [0, 0.5, 0], ...props }: any) {
    const ref = useRef<THREE.Group>(null);
    // Fallback to primitive if GLTF fails or just use primitive for now as assets are missing
    // const { scene } = useGLTF('/assets/cars/player_car.glb'); 

    // Input State
    const [keys, setKeys] = useState({ ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false, w: false, s: false, a: false, d: false });

    useEffect(() => {
        const down = (e: KeyboardEvent) => setKeys(k => ({ ...k, [e.key]: true }));
        const up = (e: KeyboardEvent) => setKeys(k => ({ ...k, [e.key]: false }));
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
        };
    }, []);

    useFrame((state, delta) => {
        if (!ref.current) return;
        const speed = 10 * delta;
        if (keys.ArrowUp || keys.w) ref.current.position.z -= speed;
        if (keys.ArrowDown || keys.s) ref.current.position.z += speed;
        if (keys.ArrowLeft || keys.a) ref.current.position.x -= speed;
        if (keys.ArrowRight || keys.d) ref.current.position.x += speed;
    });

    return (
        <group ref={ref} position={position} {...props}>
            {/* Placeholder Visuals */}
            <mesh position={[0, 0.25, 0]}>
                <boxGeometry args={[1, 0.5, 2]} />
                <meshStandardMaterial color="red" />
            </mesh>
            <mesh position={[0, 0.5, -0.5]}>
                <boxGeometry args={[0.8, 0.4, 1]} />
                <meshStandardMaterial color="#333" />
            </mesh>
        </group>
    );
}
