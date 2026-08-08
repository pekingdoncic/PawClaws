import { create } from "zustand";

export type OpenClawBubbleVariant = "default" | "thinking";
export type OpenClawBubbleAction = "open_result" | "open_cat_profile" | "none";

interface OpenClawBubbleState {
  text: string;
  variant: OpenClawBubbleVariant;
  action: OpenClawBubbleAction;
  ideaId: number | null;
  updatedAt: number;
}

interface OpenClawMemorySyncState {
  status: "idle" | "syncing" | "success" | "failed";
  note: string;
  updatedAt: number | null;
}

interface OpenClawMemoryRecordItem {
  title: string;
  note: string;
  status: "success" | "failed";
  updatedAt: number;
}

interface OpenClawState {
  bubble: OpenClawBubbleState | null;
  memorySync: OpenClawMemorySyncState;
  memoryRecords: OpenClawMemoryRecordItem[];
  setBubble: (bubble: Omit<OpenClawBubbleState, "updatedAt">) => void;
  clearBubble: () => void;
  setMemorySync: (memorySync: Omit<OpenClawMemorySyncState, "updatedAt">) => void;
  pushMemoryRecord: (record: Omit<OpenClawMemoryRecordItem, "updatedAt">) => void;
}

export const useOpenClawStore = create<OpenClawState>((set) => ({
  bubble: null,
  memorySync: {
    status: "idle",
    note: "还没有同步过 iFlow 里的记录。",
    updatedAt: null,
  },
  memoryRecords: [],
  setBubble: (bubble) =>
    set(() => {
      const updatedAt = Date.now();
      return {
        bubble: {
          ...bubble,
          updatedAt,
        },
      };
    }),
  clearBubble: () => set({ bubble: null }),
  setMemorySync: (memorySync) =>
    set({
      memorySync: {
        ...memorySync,
        updatedAt: Date.now(),
      },
    }),
  pushMemoryRecord: (record) =>
    set(() => {
      const updatedAt = Date.now();
      return {
        memoryRecords: [{ ...record, updatedAt }],
      };
    }),
}));
