import { getOpenClawConfig, saveOpenClawConfig, type OpenClawConfig } from "./openclaw";

const CAT_PROFILE_KEY = "iflow_cat_profile_state";

export type CatArchetype =
  | "quiet_guardian"
  | "gentle_nudger"
  | "warm_empath";

export type CatLifeStage =
  | "adaptation"
  | "familiar"
  | "attached"
  | "attuned";

export type CatMood =
  | "calm"
  | "curious"
  | "sleepy"
  | "soft_concern"
  | "content";

export type CatBodyState =
  | "curled"
  | "sitting"
  | "leaning"
  | "stretching"
  | "dozing";

export type PreferredCatTone = "quiet" | "gentle" | "playful_soft";
export type InteractionTolerance = "low" | "medium" | "high";
export type CatRuntimeStateName =
  | "idle"
  | "observing"
  | "inviting"
  | "pre_focus"
  | "co_focusing"
  | "micro_checkin"
  | "celebrating"
  | "comforting"
  | "intimate"
  | "sleeping"
  | "reflecting";
export type ConnectionStatus =
  | "connected"
  | "disconnected"
  | "auth_error"
  | "guest_mode";
export type CompanionMode = "companion" | "focus_guard" | "gentle_push";
export type InterventionLevel = "low" | "medium" | "high";
export type SilencePreference = "prefer_quiet" | "balanced" | "more_active";

export interface CatTraits {
  security: number;
  affectionDrive: number;
  focusResonance: number;
  curiosity: number;
  sensitivity: number;
  stability: number;
  expressiveness: number;
  recovery: number;
}

export interface CatGrowth {
  bodyGrowth: number;
  bondGrowth: number;
  routineGrowth: number;
  focusGrowth: number;
}

export interface AffectionCharge {
  current: number;
  max: number;
  restoreEveryHours: number;
  lastRestoredAt: string;
}

export interface CatRuntimeState {
  currentState: CatRuntimeStateName;
  energyLevel: number;
  sleepiness: number;
  closenessLevel: number;
  focusSyncLevel: number;
}

export interface CatUnlocks {
  roomDecor: string[];
  intimacyActions: string[];
  voiceStyles: string[];
  supportAbilities: string[];
}

export interface CatHiddenState {
  traits: CatTraits;
  growth: CatGrowth;
  affectionCharge: AffectionCharge;
  runtime: CatRuntimeState;
  unlocks: CatUnlocks;
}

export interface CatProfileState {
  cat: {
    catId: string;
    name: string;
    callPreference: string;
    archetype: CatArchetype;
    visualVariant: string;
    lifeStage: CatLifeStage;
    mood: CatMood;
    bodyState: CatBodyState;
    hidden: CatHiddenState;
  };
  user: {
    interest: string;
    mbti: string;
    currentFocus: string;
    gender: string;
    preferredCatTone: PreferredCatTone;
    interactionTolerance: InteractionTolerance;
  };
  openclaw: OpenClawConfig & {
    connectionStatus: ConnectionStatus;
    workspaceId: string;
    mode: CompanionMode;
    interventionLevel: InterventionLevel;
    silencePreference: SilencePreference;
    microTaskEnabled: boolean;
    sootheEnabled: boolean;
    animationProtocolVersion: string;
    lastVerifiedAt: number | null;
    lastVerificationNote: string;
  };
}

const DEFAULT_STATE: CatProfileState = {
  cat: {
    catId: "pawclaw-default",
    name: "泡芙",
    callPreference: "轻轻叫我就好",
    archetype: "quiet_guardian",
    visualVariant: "peach-soft",
    lifeStage: "adaptation",
    mood: "calm",
    bodyState: "curled",
    hidden: createHiddenState("quiet_guardian"),
  },
  user: {
    interest: "AI 产品 / 内容创作",
    mbti: "INTJ",
    currentFocus: "把灵感变成能真正开始的小动作",
    gender: "未设定",
    preferredCatTone: "quiet",
    interactionTolerance: "low",
  },
  openclaw: {
    baseUrl: "",
    apiKey: "",
    connectionStatus: "guest_mode",
    workspaceId: "",
    mode: "companion",
    interventionLevel: "low",
    silencePreference: "prefer_quiet",
    microTaskEnabled: true,
    sootheEnabled: true,
    animationProtocolVersion: "v0.1",
    lastVerifiedAt: null,
    lastVerificationNote: "还没有测试过连接。",
  },
};

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function createTraitPreset(archetype: CatArchetype): CatTraits {
  if (archetype === "gentle_nudger") {
    return {
      security: 64,
      affectionDrive: 70,
      focusResonance: 76,
      curiosity: 58,
      sensitivity: 55,
      stability: 68,
      expressiveness: 44,
      recovery: 72,
    };
  }

  if (archetype === "warm_empath") {
    return {
      security: 60,
      affectionDrive: 80,
      focusResonance: 62,
      curiosity: 52,
      sensitivity: 76,
      stability: 61,
      expressiveness: 58,
      recovery: 78,
    };
  }

  return {
    security: 78,
    affectionDrive: 54,
    focusResonance: 81,
    curiosity: 45,
    sensitivity: 49,
    stability: 85,
    expressiveness: 26,
    recovery: 74,
  };
}

function createHiddenState(archetype: CatArchetype): CatHiddenState {
  return {
    traits: createTraitPreset(archetype),
    growth: {
      bodyGrowth: 8,
      bondGrowth: 10,
      routineGrowth: 6,
      focusGrowth: 8,
    },
    affectionCharge: {
      current: 3,
      max: 3,
      restoreEveryHours: 6,
      lastRestoredAt: new Date().toISOString(),
    },
    runtime: {
      currentState: "idle",
      energyLevel: 62,
      sleepiness: 34,
      closenessLevel: 18,
      focusSyncLevel: 16,
    },
    unlocks: {
      roomDecor: [],
      intimacyActions: [],
      voiceStyles: [],
      supportAbilities: [],
    },
  };
}

function restoreAffectionCharge(charge: AffectionCharge): AffectionCharge {
  const restoreMs = charge.restoreEveryHours * 60 * 60 * 1000;
  const lastRestoredAt = new Date(charge.lastRestoredAt).getTime();
  if (!Number.isFinite(lastRestoredAt)) {
    return {
      ...charge,
      current: charge.max,
      lastRestoredAt: new Date().toISOString(),
    };
  }

  const elapsed = Date.now() - lastRestoredAt;
  const recovered = Math.floor(elapsed / restoreMs);
  if (recovered <= 0) return charge;

  return {
    ...charge,
    current: Math.min(charge.max, charge.current + recovered),
    lastRestoredAt: new Date(lastRestoredAt + recovered * restoreMs).toISOString(),
  };
}

function normalizeHiddenState(
  state: CatProfileState,
  totalFish: number
): CatHiddenState {
  const baseHidden = state.cat.hidden ?? createHiddenState(state.cat.archetype);
  const preset = createTraitPreset(state.cat.archetype);
  const focusBias = state.openclaw.mode === "focus_guard" ? 8 : state.openclaw.mode === "gentle_push" ? 4 : 2;
  const quietBias = state.user.preferredCatTone === "quiet" ? 8 : state.user.preferredCatTone === "gentle" ? 4 : 0;
  const bodyGrowth = clamp(totalFish * 5 + preset.stability * 0.08);
  const bondGrowth = clamp(totalFish * 4 + preset.affectionDrive * 0.18 + quietBias);
  const routineGrowth = clamp(totalFish * 2 + (state.user.currentFocus ? 18 : 8));
  const focusGrowth = clamp(totalFish * 3 + preset.focusResonance * 0.18 + focusBias);
  const closenessLevel = clamp((bondGrowth + preset.affectionDrive) / 2);
  const focusSyncLevel = clamp((focusGrowth + preset.focusResonance) / 2);
  const energyLevel = clamp(42 + (100 - baseHidden.runtime.sleepiness) * 0.32 + focusGrowth * 0.2);
  const sleepiness = clamp(72 - bodyGrowth * 0.28 - routineGrowth * 0.16);

  const unlocks: CatUnlocks = {
    roomDecor: bodyGrowth >= 22 ? ["window-sunbeam"] : [],
    intimacyActions: bondGrowth >= 28 ? ["nuzzle"] : [],
    voiceStyles: state.user.preferredCatTone === "quiet" ? ["soft_grounding"] : ["gentle_invite"],
    supportAbilities: focusGrowth >= 26 ? ["micro_task_hint"] : [],
  };

  let currentState: CatRuntimeStateName = "idle";
  if (state.openclaw.connectionStatus === "disconnected" || state.openclaw.connectionStatus === "auth_error") {
    currentState = "comforting";
  } else if (state.openclaw.mode === "focus_guard") {
    currentState = "co_focusing";
  } else if (closenessLevel >= 62) {
    currentState = "intimate";
  } else if (sleepiness >= 64) {
    currentState = "sleeping";
  } else if (focusSyncLevel >= 54) {
    currentState = "observing";
  }

  return {
    traits: {
      security: clamp((preset.security + bondGrowth * 0.25 + routineGrowth * 0.15) / 1.4),
      affectionDrive: clamp((preset.affectionDrive + bondGrowth * 0.18) / 1.18),
      focusResonance: clamp((preset.focusResonance + focusGrowth * 0.24) / 1.24),
      curiosity: clamp((preset.curiosity + bodyGrowth * 0.12) / 1.12),
      sensitivity: clamp((preset.sensitivity + (state.openclaw.sootheEnabled ? 8 : 0)) / 1.08),
      stability: clamp((preset.stability + routineGrowth * 0.22) / 1.22),
      expressiveness: clamp((preset.expressiveness + closenessLevel * 0.12) / 1.12),
      recovery: clamp((preset.recovery + bondGrowth * 0.16 + routineGrowth * 0.16) / 1.2),
    },
    growth: {
      bodyGrowth,
      bondGrowth,
      routineGrowth,
      focusGrowth,
    },
    affectionCharge: restoreAffectionCharge(baseHidden.affectionCharge),
    runtime: {
      currentState,
      energyLevel,
      sleepiness,
      closenessLevel,
      focusSyncLevel,
    },
    unlocks,
  };
}

function safeParse(raw: string | null): Partial<CatProfileState> | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Partial<CatProfileState>;
  } catch {
    return null;
  }
}

function mergeState(partial: Partial<CatProfileState> | null): CatProfileState {
  const config = getOpenClawConfig();
  const totalFish = parseInt(localStorage.getItem("iflow_total_fish") ?? "0", 10) || 0;
  const merged: CatProfileState = {
    cat: {
      ...DEFAULT_STATE.cat,
      ...(partial?.cat ?? {}),
    },
    user: {
      ...DEFAULT_STATE.user,
      ...(partial?.user ?? {}),
    },
    openclaw: {
      ...DEFAULT_STATE.openclaw,
      ...(partial?.openclaw ?? {}),
      baseUrl: config?.baseUrl ?? partial?.openclaw?.baseUrl ?? DEFAULT_STATE.openclaw.baseUrl,
      apiKey: config?.apiKey ?? partial?.openclaw?.apiKey ?? DEFAULT_STATE.openclaw.apiKey,
    },
  };

  return {
    ...merged,
    cat: {
      ...merged.cat,
      hidden: normalizeHiddenState(merged, totalFish),
    },
  };
}

export function getCatProfileState(): CatProfileState {
  return mergeState(safeParse(localStorage.getItem(CAT_PROFILE_KEY)));
}

export function saveCatProfileState(next: CatProfileState): void {
  const totalFish = parseInt(localStorage.getItem("iflow_total_fish") ?? "0", 10) || 0;
  const normalized = {
    ...next,
    cat: {
      ...next.cat,
      hidden: normalizeHiddenState(next, totalFish),
    },
  };
  localStorage.setItem(CAT_PROFILE_KEY, JSON.stringify(normalized));
  saveOpenClawConfig({
    baseUrl: normalized.openclaw.baseUrl,
    apiKey: normalized.openclaw.apiKey,
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("iflow-cat-profile-updated", {
        detail: next,
      })
    );
  }
}

export function saveCatProfilePatch(
  patch: Partial<CatProfileState>
): CatProfileState {
  const current = getCatProfileState();
  const next: CatProfileState = {
    cat: {
      ...current.cat,
      ...(patch.cat ?? {}),
    },
    user: {
      ...current.user,
      ...(patch.user ?? {}),
    },
    openclaw: {
      ...current.openclaw,
      ...(patch.openclaw ?? {}),
    },
  };

  saveCatProfileState(next);
  return next;
}

export function deriveLifeStage(totalFish: number): CatLifeStage {
  const hiddenBodyGrowth =
    getCatProfileState().cat.hidden?.growth.bodyGrowth ?? 0;
  const growthSignal = Math.max(totalFish * 5, hiddenBodyGrowth);
  if (growthSignal >= 72) return "attuned";
  if (growthSignal >= 48) return "attached";
  if (growthSignal >= 22) return "familiar";
  if (totalFish >= 16) return "attuned";
  if (totalFish >= 10) return "attached";
  if (totalFish >= 4) return "familiar";
  return "adaptation";
}

export function deriveMood(
  totalFish: number,
  connectionStatus: ConnectionStatus
): CatMood {
  const hidden = getCatProfileState().cat.hidden;
  if (connectionStatus === "disconnected" || connectionStatus === "auth_error") {
    return "soft_concern";
  }
  if (hidden.runtime.currentState === "sleeping") return "sleepy";
  if (hidden.runtime.closenessLevel >= 58) return "content";
  if (hidden.traits.curiosity >= 54) return "curious";
  if (totalFish >= 14) return "content";
  if (totalFish >= 8) return "curious";
  if (totalFish <= 1) return "sleepy";
  return "calm";
}

export function deriveBodyState(
  mood: CatMood,
  lifeStage: CatLifeStage
): CatBodyState {
  if (mood === "sleepy") return "dozing";
  if (mood === "soft_concern") return "leaning";
  if (lifeStage === "attuned") return "stretching";
  if (lifeStage === "adaptation") return "curled";
  return "sitting";
}

export function getHeroStatusLine(state: CatProfileState): string {
  const { mood } = state.cat;
  const { mode, connectionStatus } = state.openclaw;
  const { runtime, affectionCharge, unlocks } = state.cat.hidden;

  if (connectionStatus === "guest_mode") {
    return "它先安静陪着你，等你决定什么时候连上 OpenClaw。";
  }

  if (connectionStatus === "disconnected") {
    return "它还在这里，但现在和 OpenClaw 暂时断开了。";
  }

  if (connectionStatus === "auth_error") {
    return "它在等你重新确认 OpenClaw 的 token，连上后就能继续陪你。";
  }

  if (mode === "focus_guard") {
    return "它现在更像一个安静的专注守护者。";
  }

  if (mode === "gentle_push") {
    return "它会在你卡住的时候，轻轻推你一下。";
  }

  if (runtime.currentState === "intimate") {
    return "它最近越来越愿意主动靠近你了。";
  }

  if (affectionCharge.current === 0) {
    return "它今天互动能量快用完了，但还是会轻轻陪着你。";
  }

  if (unlocks.supportAbilities.length > 0) {
    return "它已经学会更自然地帮你把任务拆小一点。";
  }

  switch (mood) {
    case "content":
      return "它今天看起来很放松，也很愿意靠近你。";
    case "curious":
      return "它正安静观察你，等你说想做什么。";
    case "sleepy":
      return "它今天有点困，适合慢慢开始。";
    case "soft_concern":
      return "它感觉到你有点累，所以语气会更轻一点。";
    default:
      return "它现在正安静陪着你。";
  }
}

export function getVisibleStateTags(state: CatProfileState): string[] {
  const tags: string[] = [];
  const { growth, runtime, affectionCharge, unlocks } = state.cat.hidden;

  switch (state.cat.lifeStage) {
    case "adaptation":
      tags.push("刚来到这里，还在熟悉你");
      break;
    case "familiar":
      tags.push("在这里已经挺安心了");
      break;
    case "attached":
      tags.push("已经很习惯陪着你了");
      break;
    case "attuned":
      tags.push("更懂你什么时候需要安静");
      break;
  }

  switch (state.cat.mood) {
    case "content":
      tags.push("看起来很放松");
      break;
    case "curious":
      tags.push("有点好奇你在做什么");
      break;
    case "sleepy":
      tags.push("今天精力一般");
      break;
    case "soft_concern":
      tags.push("今天更愿意靠近一点");
      break;
    default:
      tags.push("今天状态比较平稳");
      break;
  }

  if (state.openclaw.microTaskEnabled) {
    tags.push("会偏向帮你拆小一点");
  }

  if (growth.bondGrowth >= 28) {
    tags.push("越来越懂你的节奏");
  }

  if (runtime.focusSyncLevel >= 50) {
    tags.push("专注时更会安静陪跑");
  }

  if (affectionCharge.current <= 1) {
    tags.push("今天互动电量偏低");
  }

  if (unlocks.intimacyActions.length > 0) {
    tags.push("已经解锁更亲近的互动");
  }

  return tags.slice(0, 3);
}

export function getArchetypeLabel(archetype: CatArchetype): string {
  if (archetype === "gentle_nudger") return "轻推行动型";
  if (archetype === "warm_empath") return "温柔共情型";
  return "安静守护型";
}

export function getConnectionLabel(status: ConnectionStatus): string {
  if (status === "connected") return "已连接 OpenClaw";
  if (status === "auth_error") return "Token 不匹配";
  if (status === "disconnected") return "连接暂时断开";
  return "当前为游客模式";
}
