import { create } from 'zustand';

export type TrackId = 'industrial' | 'mountain' | 'urban';
export type ViewMode = 'chase' | 'hood' | 'bumper';

interface GameState {
    currentTrack: TrackId;
    viewMode: ViewMode;
    speed: number; // For UI
    gear: number;
    engineRPM: number;
    lap: number;
    position: number;
    setTrack: (track: TrackId) => void;
    cycleViewMode: () => void;
    setTelemetry: (speed: number, gear: number, rpm: number) => void;
}

export const useGameStore = create<GameState>((set) => ({
    currentTrack: 'industrial',
    viewMode: 'chase',
    speed: 0,
    gear: 1,
    engineRPM: 0,
    lap: 1,
    position: 1,
    setTrack: (track) => set({ currentTrack: track }),
    cycleViewMode: () => set((state) => {
        const modes: ViewMode[] = ['chase', 'hood', 'bumper'];
        const next = modes[(modes.indexOf(state.viewMode) + 1) % modes.length];
        return { viewMode: next };
    }),
    setTelemetry: (speed, gear, engineRPM) => set({ speed, gear, engineRPM }),
}));
