import { create } from "zustand";
import type { TaskRecord } from "../db/index";
import type { ADHDActivity } from "../data/adhd-activities";

/**
 * 工作流阶段枚举（13 个阶段，per Research Pattern 1）
 * idle → time_choice → recommending → task_preview → decomposing →
 * steps_overview → working → step_complete → all_complete →
 * fragment_preview → fragment_working → fragment_complete → exit_confirm
 */
export type WorkPhase =
  | "idle"
  | "time_choice"
  | "recommending"
  | "task_preview"
  | "decomposing"
  | "steps_overview"
  | "working"
  | "step_complete"
  | "all_complete"
  | "fragment_preview"
  | "fragment_working"
  | "fragment_complete"
  | "exit_confirm";

interface WorkState {
  // --- State ---
  phase: WorkPhase;
  /** 用户选择的时间类型（per D-01）*/
  timeChoice: "long" | "short" | null;
  /** 系统推荐的任务（per D-02）*/
  recommendedTask: TaskRecord | null;
  /** AI 拆解的步骤列表（per D-04）*/
  steps: string[];
  /** AI 预估完成时间（分钟）*/
  estimatedMinutes: number;
  /** 每一步的预计时长（分钟）*/
  stepDurations: number[];
  /** 当前步骤索引（0-based）*/
  currentStep: number;
  /** 已完成步骤的索引数组 */
  completedSteps: number[];
  /** 能量条进度 0-1（per D-06 时间驱动）*/
  energyProgress: number;
  /** 会话开始 Unix 时间戳 */
  sessionStartTime: number | null;
  /** 当前步骤开始 Unix 时间戳 */
  currentStepStartedAt: number | null;
  /** 当前碎片活动（per D-15）*/
  fragmentActivity: ADHDActivity | null;
  /** 场景筛选标签（per D-03 换一换）*/
  sceneFilter: string | null;
  /** 用户直接输入的任务描述（per IXTN-03 直接输入模式）*/
  directInputContent: string | null;

  // --- Actions ---
  /** 时间选择后启动会话，phase 转 "recommending" */
  startSession: (choice: "long" | "short") => void;
  /** 直接输入任务描述，跳过 time_choice，phase 转 "decomposing" */
  setDirectInput: (content: string, task?: TaskRecord | null) => void;
  /** 设置推荐任务，phase 转 "task_preview" */
  setRecommendedTask: (task: TaskRecord | null) => void;
  /** 设置 AI 拆解结果，phase 转 "steps_overview" */
  setSteps: (steps: string[], estimatedMinutes: number) => void;
  /** 开始工作，phase 转 "working"，记录开始时间 */
  startWorking: () => void;
  /** 开始碎片工作，记录开始时间 */
  startFragmentWorking: () => void;
  /** 完成一步，添加到 completedSteps，phase 短暂转 "step_complete"
   * 防御：只在 phase === "working" 时生效（per Research Pitfall 4）*/
  completeStep: (stepIndex: number) => void;
  /** 全部完成，phase 转 "all_complete" */
  completeAll: () => void;
  /** 通用 phase setter */
  setPhase: (phase: WorkPhase) => void;
  /** 设置当前碎片活动 */
  setFragmentActivity: (activity: ADHDActivity | null) => void;
  /** 设置场景筛选标签 */
  setSceneFilter: (scene: string | null) => void;
  /** 设置能量条进度 */
  setEnergyProgress: (progress: number) => void;
  /** 重置为初始状态（关闭 Overlay 时调用，per captureStore reset 模式）*/
  reset: () => void;
}

const initialState = {
  phase: "idle" as WorkPhase,
  timeChoice: null as "long" | "short" | null,
  recommendedTask: null as TaskRecord | null,
  steps: [] as string[],
  estimatedMinutes: 0,
  currentStep: 0,
  stepDurations: [] as number[],
  completedSteps: [] as number[],
  energyProgress: 0,
  sessionStartTime: null as number | null,
  currentStepStartedAt: null as number | null,
  fragmentActivity: null as ADHDActivity | null,
  sceneFilter: null as string | null,
  directInputContent: null as string | null,
};

export const useWorkStore = create<WorkState>((set) => ({
  ...initialState,

  startSession: (choice) =>
    set({ timeChoice: choice, phase: "recommending" }),

  setDirectInput: (content, task) =>
    set({ directInputContent: content, timeChoice: "long", phase: "decomposing", recommendedTask: task ?? null }),

  setRecommendedTask: (task) =>
    set({ recommendedTask: task, phase: "task_preview" }),

  setSteps: (steps, estimatedMinutes) =>
    set({
      steps,
      estimatedMinutes,
      stepDurations: distributeStepDurations(steps, estimatedMinutes),
      phase: "steps_overview",
    }),

  startWorking: () =>
    set({
      phase: "working",
      sessionStartTime: Date.now(),
      currentStepStartedAt: Date.now(),
    }),

  startFragmentWorking: () =>
    set({
      phase: "fragment_working",
      sessionStartTime: Date.now(),
      currentStepStartedAt: Date.now(),
      energyProgress: 0,
      currentStep: 0,
      completedSteps: [],
    }),

  completeStep: (stepIndex) =>
    set((state) => {
      // 防御：只在工作中状态下响应（per Research Pitfall 4）
      if (state.phase !== "working") return state;
      const completedSteps = [...state.completedSteps, stepIndex];
      return {
        completedSteps,
        currentStep: stepIndex + 1,
        currentStepStartedAt: Date.now(),
        phase: "step_complete",
      };
    }),

  completeAll: () => set({ phase: "all_complete" }),

  setPhase: (phase) => set({ phase }),

  setFragmentActivity: (activity) => set({ fragmentActivity: activity }),

  setSceneFilter: (scene) => set({ sceneFilter: scene }),

  setEnergyProgress: (progress) => set({ energyProgress: progress }),

  reset: () => set({ ...initialState }),
}));

function distributeStepDurations(steps: string[], estimatedMinutes: number): number[] {
  const stepCount = steps.length;
  if (stepCount <= 0) return [];

  const safeTotal = Math.max(stepCount, estimatedMinutes || stepCount * 5);
  const weights = steps.map(getStepDifficultyWeight);
  const totalWeight = weights.reduce((sum, value) => sum + value, 0) || stepCount;

  const rawDurations = weights.map((weight) =>
    Math.max(1, Math.round((safeTotal * weight) / totalWeight))
  );

  let allocated = rawDurations.reduce((sum, value) => sum + value, 0);

  while (allocated < safeTotal) {
    const index = getIndexToAdjust(rawDurations, weights, "grow");
    rawDurations[index] += 1;
    allocated += 1;
  }

  while (allocated > safeTotal) {
    const index = getIndexToAdjust(rawDurations, weights, "shrink");
    if (rawDurations[index] <= 1) break;
    rawDurations[index] -= 1;
    allocated -= 1;
  }

  return rawDurations;
}

function getStepDifficultyWeight(step: string): number {
  const text = step.trim();
  if (!text) return 1;

  let weight = 1;

  if (text.length >= 12) weight += 0.2;
  if (text.length >= 18) weight += 0.18;

  const highEffortPatterns = [
    /写|撰写|输出|整理|归纳|总结|分析|研究|调研|设计|制作|实现|开发|编码|搭建|处理|完成|修改|复盘/,
    /检查|核对|调试|测试|拆解|规划|梳理|学习|阅读|练习|计算|录入/,
  ];
  const lowEffortPatterns = [
    /打开|准备|拿出|找到|定位|新建|启动|进入|选择|确认|查看|浏览|放好|摆好/,
    /喝水|休息|深呼吸|站起来|坐下|清空|收起/,
  ];

  if (highEffortPatterns.some((pattern) => pattern.test(text))) {
    weight += 0.55;
  }

  if (/并|然后|之后|再|同时|分别|逐个|依次/.test(text)) {
    weight += 0.22;
  }

  if (/一遍|一轮|完整|整合|初稿|终稿|全部|整体/.test(text)) {
    weight += 0.22;
  }

  if (lowEffortPatterns.some((pattern) => pattern.test(text))) {
    weight -= 0.28;
  }

  if (/先|先把/.test(text) && text.length <= 10) {
    weight -= 0.12;
  }

  return Math.max(0.7, Math.min(weight, 2.4));
}

function getIndexToAdjust(
  durations: number[],
  weights: number[],
  mode: "grow" | "shrink"
): number {
  let bestIndex = 0;
  let bestScore = mode === "grow" ? Infinity : -Infinity;

  durations.forEach((duration, index) => {
    const score = duration / weights[index];
    if (mode === "grow") {
      if (score < bestScore) {
        bestScore = score;
        bestIndex = index;
      }
      return;
    }

    if (duration <= 1) return;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  return bestIndex;
}
