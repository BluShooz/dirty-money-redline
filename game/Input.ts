import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

interface InputState {
    forward: boolean;
    backward: boolean;
    left: boolean;
    right: boolean;
    brake: boolean;
    boost: boolean;
    reset: boolean;
    camera: boolean; // Toggle cam
    setKey: (key: keyof InputState, value: boolean) => void;
}

export const useInputStore = create(
    subscribeWithSelector<InputState>((set) => ({
        forward: false,
        backward: false,
        left: false,
        right: false,
        brake: false,
        boost: false,
        reset: false,
        camera: false,
        setKey: (key, value) => set({ [key]: value }),
    }))
);

const keyMap: Record<string, keyof InputState> = {
    ArrowUp: 'forward',
    KeyW: 'forward',
    ArrowDown: 'backward',
    KeyS: 'backward',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'brake',
    ShiftLeft: 'boost',
    KeyR: 'reset',
    KeyV: 'camera',
};

export const initInput = () => {
    if (typeof window === 'undefined') return;

    const down = (e: KeyboardEvent) => {
        if (keyMap[e.code]) useInputStore.getState().setKey(keyMap[e.code], true);
    };
    const up = (e: KeyboardEvent) => {
        if (keyMap[e.code]) useInputStore.getState().setKey(keyMap[e.code], false);
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
        window.removeEventListener('keydown', down);
        window.removeEventListener('keyup', up);
    };
};
