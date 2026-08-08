import { create } from "zustand";

/** 幼猫 → 成猫成长阈值（per D-11：约 5-7 个大任务或 20 个碎片任务）*/
export const GROWTH_THRESHOLD = 20;

/** 每完成一步获得的小鱼干数（大任务按步骤数累积）*/
export const FISH_PER_STEP = 1;

/** 碎片任务/小任务完成后获得的小鱼干数（per D-10）*/
export const FISH_SMALL_TASK = 1;

interface PetState {
  /** 累计小鱼干总数，从 localStorage 初始化（per Research Pattern 7）*/
  totalFish: number;
  /** 猫咪成长阶段，根据 totalFish 自动计算 */
  catStage: "kitten" | "adult";
  /** 增加小鱼干，同步写 localStorage，自动更新 catStage */
  addFish: (count: number) => void;
}

// 从 localStorage 读取持久化数据（per Research Pattern 7）
const storedFish = parseInt(localStorage.getItem("iflow_total_fish") ?? "0");

export const usePetStore = create<PetState>((set) => ({
  totalFish: storedFish,
  catStage: storedFish >= GROWTH_THRESHOLD ? "adult" : "kitten",

  addFish: (count) =>
    set((state) => {
      const newTotal = state.totalFish + count;
      // 同步写 localStorage（per Research Pattern 7）
      localStorage.setItem("iflow_total_fish", String(newTotal));
      return {
        totalFish: newTotal,
        catStage: newTotal >= GROWTH_THRESHOLD ? "adult" : "kitten",
      };
    }),
}));
