import { create } from "zustand";

/**
 * 捕捉流程状态枚举（7 个阶段）
 * idle → recording → transcribed → thinking → result | error → saved
 */
export type CapturePhase =
  | "idle"
  | "recording"
  | "transcribed"
  | "thinking"
  | "result"
  | "error"
  | "saved";

interface CaptureState {
  phase: CapturePhase;
  transcript: string;
  classification: "idea" | "task" | "unclassified" | null;
  draft: {
    content: string;
    classification: "idea" | "task";
    size?: "small" | "large";
    importance?: number;    // Phase 6: AI 返回的重要度
    urgency?: number;       // Phase 6: AI 返回的紧急度
    shortLabel?: string;    // Phase 6: AI 精简标签
  } | null;
  errorMessage: string;

  // Actions
  setPhase: (phase: CapturePhase) => void;
  setTranscript: (transcript: string) => void;
  setDraft: (
    draft: {
      content: string;
      classification: "idea" | "task";
      size?: "small" | "large";
      importance?: number;    // Phase 6: AI 返回的重要度
      urgency?: number;       // Phase 6: AI 返回的紧急度
      shortLabel?: string;    // Phase 6: AI 精简标签
    } | null
  ) => void;
  setClassification: (
    classification: "idea" | "task" | "unclassified" | null
  ) => void;
  setErrorMessage: (message: string) => void;
  /** 关闭 Overlay 时必须调用，避免下次打开残留上次状态（per Research Pitfall 7） */
  reset: () => void;
}

const initialState = {
  phase: "idle" as CapturePhase,
  transcript: "",
  classification: null as "idea" | "task" | "unclassified" | null,
  draft: null as CaptureState["draft"],
  errorMessage: "",
};

export const useCaptureStore = create<CaptureState>((set) => ({
  ...initialState,

  setPhase: (phase) => set({ phase }),
  setTranscript: (transcript) => set({ transcript }),
  setDraft: (draft) => set({ draft }),
  setClassification: (classification) => set({ classification }),
  setErrorMessage: (errorMessage) => set({ errorMessage }),
  reset: () => set({ ...initialState }),
}));
