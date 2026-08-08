import { create } from "zustand";

type OverlayName = "work" | "capture" | "review" | "catProfile" | "openclawResult" | "inspirationPool";

interface OverlayState {
  activeOverlay: OverlayName | null;
  openClawResultIdeaId: number | null;
  openOverlay: (name: OverlayName) => void;
  openOpenClawResult: (ideaId: number) => void;
  closeOverlay: () => void;
}

export const useOverlayStore = create<OverlayState>((set) => ({
  activeOverlay: null,
  openClawResultIdeaId: null,
  openOverlay: (name) => set({ activeOverlay: name }),
  openOpenClawResult: (ideaId) =>
    set({ activeOverlay: "openclawResult", openClawResultIdeaId: ideaId }),
  closeOverlay: () => set({ activeOverlay: null, openClawResultIdeaId: null }),
}));
