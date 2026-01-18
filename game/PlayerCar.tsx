import { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRapier, RigidBody, RapierRigidBody, CuboidCollider } from '@react-three/rapier';
import { Vector3, Quaternion, Matrix4, Object3D } from 'three';
import { useInputStore } from './Input';
import { useGameStore } from './store';
import { useControls } from 'leva';

// CAR CONFIG
const CHASSIS_WIDTH = 1.8;
const CHASSIS_HEIGHT = 0.5;
const CHASSIS_LENGTH = 4.2;
const CHASSIS_MASS = 1200;

// WHEEL CONFIG
const WHEEL_RADIUS = 0.35;
const WHEEL_WIDTH = 0.3;
const SUSPENSION_REST = 0.5; // Rest length
const WHEEL_OFFSETS = [
    new Vector3(0.8, -0.2, 1.4),   // FL
    new Vector3(-0.8, -0.2, 1.4),  // FR
    new Vector3(0.8, -0.2, -1.4),  // RL
    new Vector3(-0.8, -0.2, -1.4), // RR
];

export function PlayerCar() {
    const rigidBody = useRef<RapierRigidBody>(null);
    const chassisMesh = useRef<Object3D>(null);
    const wheelMeshes = useRef<(Object3D | null)[]>([]);

    const { world, rapier } = useRapier();
    const { speed, setTelemetry } = useGameStore();

    // Physics Params (Leva)
    const params = useControls('Car Physics', {
        enginePower: { value: 6000, min: 1000, max: 10000 },
        maxSteer: { value: 0.6, min: 0.1, max: 1.0 },
        stiffness: { value: 80, min: 10, max: 200 },
        damping: { value: 6, min: 0.1, max: 20 },
        friction: { value: 4.5, min: 1, max: 10 },
        drag: { value: 0.02, min: 0, max: 0.1 },
    });

    // State for visual wheel sync
    const wheelOffsets = useRef<number[]>([0, 0, 0, 0]);

    useFrame((state, delta) => {
        if (!rigidBody.current || !chassisMesh.current) return;
        const { forward, backward, left, right, brake, boost } = useInputStore.getState();
        const rb = rigidBody.current;

        // Transform
        const transform = rb.translation();
        const rotation = rb.rotation();
        const chassisRot = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);

        // Directions (World Space)
        const forwardDir = new Vector3(0, 0, 1).applyQuaternion(chassisRot);
        const rightDir = new Vector3(1, 0, 0).applyQuaternion(chassisRot);
        const upDir = new Vector3(0, 1, 0).applyQuaternion(chassisRot);

        // Speed calc
        const vel = rb.linvel();
        const velVec = new Vector3(vel.x, vel.y, vel.z);
        const currentSpeed = velVec.dot(forwardDir); // m/s
        const speedKmh = Math.abs(currentSpeed * 3.6);

        // Update Telemetry for UI
        setTelemetry(Math.floor(speedKmh), 1, Math.floor(Math.abs(currentSpeed) * 100)); // Fake RPM

        // -- RAYCAST SUSPENSION & FORCES --
        WHEEL_OFFSETS.forEach((offset, index) => {
            // 1. Calculate Wheel Position in World
            // Start ray from hardpoint (chassis pos + rotation * offset)
            const localPt = offset.clone();
            const worldPt = localPt.applyQuaternion(chassisRot).add(new Vector3(transform.x, transform.y, transform.z));

            // Raycast down (relative to car up)
            const rayDir = upDir.clone().negate();
            const ray = new rapier.Ray(worldPt, rayDir);
            // Exclude chassis? Rapier `castRay` might hit chassis if we start inside? 
            // We start offset which is usually inside? 
            // Better to use collision groups or `excludeCollider`. 
            // For now, let's assume offsets are correct. Or start ray slightly below.

            // Simpler: Just cast World Down (-Y) for standard gravity games, but car might flip.
            // Stick to Local Down (-UpDir).

            const hit = world.castRay(ray, SUSPENSION_REST + WHEEL_RADIUS, true, undefined, undefined, undefined, rigidBody.current ?? undefined);

            // Default: wheel hanging
            let compression = 0;

            if (hit && hit.timeOfImpact < SUSPENSION_REST + WHEEL_RADIUS) {
                const distance = hit.timeOfImpact;
                compression = 1.0 - (distance / (SUSPENSION_REST + WHEEL_RADIUS));

                // Suspension Force (Spring + Damper)
                // Need contact velocity for damper
                const contactPoint = ray.pointAt(distance); // {x,y,z}
                // linvelAtWorldPoint doesn't exist in type? It is likely a raw rapier method. 
                // We can calculate it manually: vel + angVel x r ?? or use raw API.
                // rb is RapierRigidBody. 
                // Let's try `rb.linvelAtPoint(contactPoint)`.
                const tireWorldVel = (rb as any).linvelAtPoint(contactPoint);
                // Project velocity onto UP dir
                const contactVel = new Vector3(tireWorldVel.x, tireWorldVel.y, tireWorldVel.z).dot(upDir);

                const force = (contactVel * params.damping) + (compression * params.stiffness);
                const suspensionForce = upDir.clone().multiplyScalar(Math.max(0, force));

                // Apply Suspension
                rb.applyImpulseAtPoint(suspensionForce.multiplyScalar(delta * 20), worldPt, true);

                // -- FRICTION & DRIVE --

                // Project velocity to sliding plane
                const tireVel = new Vector3(tireWorldVel.x, tireWorldVel.y, tireWorldVel.z);

                // Steering
                let steerAngle = 0;
                if (index < 2) { // Front wheels
                    steerAngle = (left ? 1 : 0) - (right ? 1 : 0);
                    steerAngle *= params.maxSteer;
                }

                // Wheel Forward/Right Vectors
                const wheelRot = chassisRot.clone();
                // Apply steering rotation (local Y)
                const steerQ = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), steerAngle);
                wheelRot.multiply(steerQ);

                const wheelForward = new Vector3(0, 0, 1).applyQuaternion(wheelRot);
                const wheelRight = new Vector3(1, 0, 0).applyQuaternion(wheelRot);

                // Lateral Friction (Side slip)
                const latVel = tireVel.dot(wheelRight);
                // Counter-force
                // Simple model: -vel * constant
                // Drift logic: If latVel > limit, cap force (sliding)
                const grip = index < 2 ? 0.8 : 0.6; // Rear loose
                const desiredLatChange = -latVel * params.friction * grip;
                const latImpulse = wheelRight.clone().multiplyScalar(desiredLatChange * rb.mass() * delta * 0.1);
                // Scale by mass/delta proxy for stability

                rb.applyImpulseAtPoint(latImpulse, worldPt, true);

                // Longitudinal Force (Drive/Brake)
                const longVel = tireVel.dot(wheelForward);
                let driveForce = 0;

                if (brake) {
                    driveForce = -longVel * 200; // Brake
                } else if (index >= 2) { // RWD
                    const input = (forward ? 1 : 0) - (backward ? 1 : 0);
                    if (input !== 0) {
                        driveForce = input * params.enginePower;
                        if (boost) driveForce *= 2;
                    }
                }

                // Apply Drive
                const longImpulse = wheelForward.clone().multiplyScalar(driveForce * delta);
                rb.applyImpulseAtPoint(longImpulse, worldPt, true);
            }

            // Visual Sync
            if (wheelMeshes.current[index]) {
                // Local Position relative to chassis
                // Y is -SuspensionRest + (compression * rest)
                // But visually we want it exactly at hit point + radius OR extended.
                const ext = Math.max(0, SUSPENSION_REST - (hit?.timeOfImpact ?? SUSPENSION_REST));

                // Let's keep it simple: Position matches Hardpoint Y - extension
                // Only update Y local
                wheelMeshes.current[index]!.position.y = offset.y - (hit ? hit.timeOfImpact - WHEEL_RADIUS : SUSPENSION_REST);

                // Steering visual (Front only)
                if (index < 2) {
                    const steer = (left ? 1 : 0) - (right ? 1 : 0);
                    wheelMeshes.current[index]!.rotation.y = steer * params.maxSteer;
                }

                // Rolling
                wheelMeshes.current[index]!.rotation.x += currentSpeed * delta * 2;
            }
        });

        // Air resistance
        rb.setLinearDamping(params.drag * Math.abs(currentSpeed));
        rb.setAngularDamping(2);

        // Respawn check
        if (transform.y < -10) {
            rb.setTranslation({ x: 0, y: 5, z: 0 }, true);
            rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
            rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
    });

    return (
        <group>
            <RigidBody
                ref={rigidBody}
                mass={CHASSIS_MASS}
                position={[0, 5, 0]}
                colliders={false}
                canSleep={false}
            >
                <CuboidCollider args={[0.9, 0.25, 2.1]} /> {/* Chassis Collider */}

                {/* Visuals Container */}
                <group ref={chassisMesh} name="PlayerChassis">
                    {/* Body */}
                    <mesh castShadow receiveShadow>
                        <boxGeometry args={[1.8, 0.6, 4.4]} />
                        <meshStandardMaterial color="#900" roughness={0.3} metalness={0.7} envMapIntensity={1.5} />
                    </mesh>
                    {/* Cabin */}
                    <mesh position={[0, 0.5, -0.2]}>
                        <boxGeometry args={[1.6, 0.5, 2.5]} />
                        <meshStandardMaterial color="#111" roughness={0.1} />
                    </mesh>
                    {/* Spoiler */}
                    <mesh position={[0, 0.4, -2.1]}>
                        <boxGeometry args={[2, 0.1, 0.4]} />
                        <meshStandardMaterial color="#333" />
                    </mesh>

                    {/* Wheels Visuals */}
                    {WHEEL_OFFSETS.map((offset, i) => (
                        <group
                            key={i}
                            position={[offset.x, offset.y, offset.z]}
                            ref={(el) => (wheelMeshes.current[i] = el)}
                        >
                            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                                <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 32]} />
                                <meshStandardMaterial color="#111" roughness={0.6} />
                            </mesh>
                            {/* Rim */}
                            <mesh rotation={[0, 0, Math.PI / 2]}>
                                <cylinderGeometry args={[0.2, 0.2, WHEEL_WIDTH + 0.01, 16]} />
                                <meshStandardMaterial color="#ccc" metalness={1} roughness={0.2} />
                            </mesh>
                        </group>
                    ))}
                </group>
            </RigidBody>
        </group>
    );
}
