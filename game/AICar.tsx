import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRapier, RigidBody, RapierRigidBody, CuboidCollider } from '@react-three/rapier';
import { Vector3, Quaternion, Matrix4, Object3D } from 'three';
import { useGameStore } from './store';
import { TRACK_DATA } from './TrackManager';

// ... duplicated constants from PlayerCar or extract to constants file ...
const CHASSIS_WIDTH = 1.8;
const WHEEL_RADIUS = 0.35;
const SUSPENSION_REST = 0.5;
const WHEEL_OFFSETS = [
    new Vector3(0.8, -0.2, 1.4),
    new Vector3(-0.8, -0.2, 1.4),
    new Vector3(0.8, -0.2, -1.4),
    new Vector3(-0.8, -0.2, -1.4),
];

export function AICar({ startPos, color, speedFactor }: { startPos: [number, number, number], color: string, speedFactor: number }) {
    const rigidBody = useRef<RapierRigidBody>(null);
    const chassisMesh = useRef<Object3D>(null);
    const wheelMeshes = useRef<(Object3D | null)[]>([]);
    const { world } = useRapier();
    const { currentTrack } = useGameStore();

    const [currentWaypoint, setCurrentWaypoint] = useState(0);

    // AI Logic Params
    const LOOKAHEAD = 10;
    const STEER_SENSITIVITY = 0.05;

    useFrame((state, delta) => {
        if (!rigidBody.current || !chassisMesh.current) return;
        const rb = rigidBody.current;

        const transform = rb.translation();
        const rotation = rb.rotation();
        const chassisRot = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
        const pos = new Vector3(transform.x, transform.y, transform.z);

        // -- AI BRAIN --
        const waypoints = TRACK_DATA[currentTrack].waypoints;
        const targetWP = waypoints[currentWaypoint % waypoints.length];

        // Check distance to WP
        if (pos.distanceTo(targetWP) < 10) {
            setCurrentWaypoint(p => p + 1);
        }

        // Steering
        const forwardDir = new Vector3(0, 0, 1).applyQuaternion(chassisRot);
        const dirToTarget = targetWP.clone().sub(pos).normalize();
        const angleToTarget = Math.atan2(dirToTarget.x, dirToTarget.z);

        // Local Angle
        // We need to transform dirToTarget to local space to know if it's left or right
        const localDir = dirToTarget.clone().applyQuaternion(chassisRot.clone().invert());
        // localDir.x > 0 is Right, < 0 is Left (assuming Z is forward)
        // Wait, Z is forward in my car model? 
        // Wheel offsets Z=1.4 is Front? Yes.

        let steerInput = 0;
        if (localDir.x > 0.1) steerInput = -1; // Turn Right? Depends on coordinate system.
        if (localDir.x < -0.1) steerInput = 1;

        // Smooth steer
        // Note: My Player logic: left=1 -> steerAngle = 1 (Positive). 
        // If localDir.x is positive (Right), we need right turn.
        // If input 'Right' is true, steerAngle becomes negative (0 - 1).
        // So if Right, input should be Right=True.

        const rightInput = localDir.x > 0.1;
        const leftInput = localDir.x < -0.1;

        // Throttle
        const forwardInput = true; // Always Forward

        // Reuse Physics Logic (Simplified from PlayerCar)
        // ... Copy of Physics Loop ...

        const vel = rb.linvel();
        const currentSpeed = new Vector3(vel.x, vel.y, vel.z).dot(forwardDir);
        const speedLimit = 30 * speedFactor;

        WHEEL_OFFSETS.forEach((offset, index) => {
            const localPt = offset.clone();
            const worldPt = localPt.applyQuaternion(chassisRot).add(pos);
            const upDir = new Vector3(0, 1, 0).applyQuaternion(chassisRot);
            const rayDir = upDir.clone().negate();

            const { world, rapier } = useRapier();
            const ray = new rapier.Ray(worldPt, rayDir);

            const hit = world.castRay(ray, SUSPENSION_REST + WHEEL_RADIUS, true, undefined, undefined, undefined, rb);

            if (hit && hit.timeOfImpact < SUSPENSION_REST + WHEEL_RADIUS) {
                const distance = hit.timeOfImpact;
                const compression = 1.0 - (distance / (SUSPENSION_REST + WHEEL_RADIUS));

                // Suspension
                const contactPoint = new Vector3().copy(worldPt).add(rayDir.multiplyScalar(distance));
                const tireWorldVel = (rb as any).linvelAtPoint(contactPoint);
                const contactVel = new Vector3(tireWorldVel.x, tireWorldVel.y, tireWorldVel.z).dot(upDir);
                const force = (contactVel * 5) + (compression * 60);
                rb.applyImpulseAtPoint(upDir.clone().multiplyScalar(Math.max(0, force) * delta * 20), worldPt, true);

                // Friction & Drive
                const tireVel = new Vector3(tireWorldVel.x, tireWorldVel.y, tireWorldVel.z);
                let steerAngle = 0;
                if (index < 2) {
                    steerAngle = (leftInput ? 1 : 0) - (rightInput ? 1 : 0);
                    steerAngle *= 0.5;
                }
                const wheelRot = chassisRot.clone();
                wheelRot.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), steerAngle));
                const wheelForward = new Vector3(0, 0, 1).applyQuaternion(wheelRot);
                const wheelRight = new Vector3(1, 0, 0).applyQuaternion(wheelRot);

                // Lateral
                const latVel = tireVel.dot(wheelRight);
                rb.applyImpulseAtPoint(wheelRight.clone().multiplyScalar(-latVel * 4 * rb.mass() * delta * 0.1), worldPt, true);

                // Drive
                if (index >= 2 && forwardInput && currentSpeed < speedLimit) {
                    rb.applyImpulseAtPoint(wheelForward.clone().multiplyScalar(4000 * delta), worldPt, true);
                }
            }

            // Visuals
            if (wheelMeshes.current[index]) {
                wheelMeshes.current[index]!.position.y = offset.y - (hit ? hit.timeOfImpact - WHEEL_RADIUS : SUSPENSION_REST);
                if (index < 2) {
                    const steer = (leftInput ? 1 : 0) - (rightInput ? 1 : 0);
                    wheelMeshes.current[index]!.rotation.y = steer * 0.5;
                }
                wheelMeshes.current[index]!.rotation.x += currentSpeed * delta * 2;
            }
        });

        // Stability
        rb.setAngularDamping(2);
        // Respawn
        if (pos.y < -10) {
            rb.setTranslation({ x: startPos[0], y: startPos[1], z: startPos[2] }, true);
            rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
        }
    });

    return (
        <RigidBody ref={rigidBody} mass={1200} position={startPos} colliders={false}>
            <CuboidCollider args={[0.9, 0.25, 2.1]} />
            <group ref={chassisMesh}>
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[1.8, 0.6, 4.4]} />
                    <meshStandardMaterial color={color} />
                </mesh>
                {/* Simple Wheels */}
                {WHEEL_OFFSETS.map((offset, i) => (
                    <group key={i} position={[offset.x, offset.y, offset.z]} ref={el => (wheelMeshes.current[i] = el)}>
                        <mesh rotation={[0, 0, Math.PI / 2]}>
                            <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.3, 16]} />
                            <meshStandardMaterial color="#222" />
                        </mesh>
                    </group>
                ))}
            </group>
        </RigidBody>
    );
}
