import { Vector3, Quaternion, MathUtils, PerspectiveCamera, Object3D } from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGameStore } from './store';
import { useRef } from 'react';
import * as THREE from 'three';

export function CameraController({ target }: { target?: React.MutableRefObject<Object3D | null> }) {
    const { camera } = useThree();
    const { viewMode, speed, setTelemetry } = useGameStore();

    const currentPos = useRef(new Vector3(0, 5, 10));
    const currentLook = useRef(new Vector3(0, 0, 0));

    useFrame((state, delta) => {
        // We assume the target is the PlayerCar rigid body or mesh group.
        // If not passed, we can't follow.
        // BUT, we can query the scene for "PlayerCar" or use a store ref?
        // Let's assume the CameraController is a child of the scene and finds the player or the Player updates a ref in a store.
        // Actually, getting the position from the player is best done by a shared Ref.

        // Fallback: If no target, do nothing
        // Ideally, the Player component should pass its ref to a global store, or we put this logic inside the Player component? 
        // No, separation of concerns.

        // Let's assume we find the object by name "PlayerChassis"
        const player = state.scene.getObjectByName("PlayerChassis"); // We need to name the mesh in PlayerCar

        if (!player) return;

        const pPos = new Vector3();
        const pQuat = new Quaternion();
        player.getWorldPosition(pPos);
        player.getWorldQuaternion(pQuat);

        // Calculate Desired Position based on Mode
        const offset = new Vector3();
        let lookOffset = new Vector3(0, 1, 0);
        let stiffness = 0; // How fast it snaps (Lerp factor)

        switch (viewMode) {
            case 'chase':
                offset.set(0, 2.5, 6);
                stiffness = 3.0;
                break;
            case 'hood':
                offset.set(0, 0.9, 0.5); // On hood
                stiffness = 20.0; // Rigid
                lookOffset.set(0, 0.8, 5);
                break;
            case 'bumper':
                offset.set(0, 0.4, 2.5); // Front bumper looking forward
                stiffness = 20.0;
                break;
        }

        // Apply rotation to offset
        const desiredPos = offset.clone().applyQuaternion(pQuat).add(pPos);

        // Dynamic FOV based on speed
        // speed is in Kmh approx
        // We can read it from store or calculate distance moved.
        // Store speed is updated by PlayerCar.
        const fovBase = viewMode === 'chase' ? 50 : 70;
        const fovMax = fovBase + 20;
        const speedFactor = Math.min(Math.abs(useGameStore.getState().speed) / 200, 1);

        if ((camera as PerspectiveCamera).isPerspectiveCamera) {
            (camera as PerspectiveCamera).fov = MathUtils.lerp((camera as PerspectiveCamera).fov, fovBase + (speedFactor * 20), delta * 2);
            camera.updateProjectionMatrix();
        }

        // Smooth Follow
        if (viewMode === 'chase') {
            currentPos.current.lerp(desiredPos, delta * stiffness);
        } else {
            currentPos.current.copy(desiredPos); // Snap
        }

        // Shake
        const shake = speedFactor * 0.05;
        currentPos.current.x += (Math.random() - 0.5) * shake;
        currentPos.current.y += (Math.random() - 0.5) * shake;

        camera.position.copy(currentPos.current);

        // Look At
        const targetLook = pPos.clone().add(lookOffset.applyQuaternion(pQuat));
        // For chase, we look slightly ahead of car
        if (viewMode === 'chase') {
            // Look at car + forward vector * speed
            const forward = new Vector3(0, 0, 1).applyQuaternion(pQuat);
            targetLook.add(forward.multiplyScalar(speedFactor * 5));
        }

        currentLook.current.lerp(targetLook, delta * 5);
        camera.lookAt(currentLook.current);
    });

    return null;
}
