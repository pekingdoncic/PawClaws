import { create } from "zustand";

export type OnboardingStep = 'welcome' | 'questions' | 'cat-selection' | 'scene-selection' | 'completed';

interface OnboardingStore {
  step: OnboardingStep;
  answers: Record<string, string>;
  selectedCat: string | null;
  selectedScene: string | null;
  setStep: (step: OnboardingStep) => void;
  setAnswer: (questionId: string, answer: string) => void;
  setSelectedCat: (catId: string) => void;
  setSelectedScene: (sceneId: string) => void;
}

export const useOnboardingStore = create<OnboardingStore>((set) => ({
  step: 'welcome',
  answers: {},
  selectedCat: null,
  selectedScene: null,
  setStep: (step) => set({ step }),
  setAnswer: (id, answer) => set((state) => ({ answers: { ...state.answers, [id]: answer } })),
  setSelectedCat: (catId) => set({ selectedCat: catId }),
  setSelectedScene: (sceneId) => set({ selectedScene: sceneId }),
}));
