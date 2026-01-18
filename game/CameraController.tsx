import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function CameraController({ targetRef }: any) {
    const { camera } = useThree();
    useFrame(() => {
        if (!targetRef.current) return;
        const pos = targetRef.current.position;
        // Simple Lerp
        camera.position.lerp(new THREE.Vector3(pos.x, pos.y + 5, pos.z + 10), 0.1);
        camera.lookAt(pos.x, pos.y, pos.z);
    });
    return null;
}
