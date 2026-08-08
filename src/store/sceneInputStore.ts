import { create } from "zustand";

interface StickVector {
  x: number;
  y: number;
}

interface SceneInputState {
  catStick: StickVector;
  cameraStick: StickVector;
  setCatStick: (next: StickVector) => void;
  setCameraStick: (next: StickVector) => void;
  resetCatStick: () => void;
  resetCameraStick: () => void;
}

const zeroVector = { x: 0, y: 0 };

export const useSceneInputStore = create<SceneInputState>((set) => ({
  catStick: zeroVector,
  cameraStick: zeroVector,
  setCatStick: (next) => set({ catStick: next }),
  setCameraStick: (next) => set({ cameraStick: next }),
  resetCatStick: () => set({ catStick: zeroVector }),
  resetCameraStick: () => set({ cameraStick: zeroVector }),
}));
