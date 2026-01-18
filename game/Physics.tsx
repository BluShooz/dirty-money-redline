import { Physics as RapierPhysics } from '@react-three/rapier';
import { useControls } from 'leva';
import { ReactNode } from 'react';

export function Physics({ children }: { children: ReactNode }) {
    const { debug, paused } = useControls('Physics', {
        debug: false,
        paused: false,
    });

    return (
        <RapierPhysics
            debug={debug}
            paused={paused}
            gravity={[0, -9.81, 0]}
            timeStep="vary"
            colliders={false}
        >
            {children}
        </RapierPhysics>
    );
}
