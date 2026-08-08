import { getCatProfileState, saveCatProfilePatch, type CatArchetype } from "./catProfile";
import {
  matchCatArchetype,
  type OnboardingAnswers,
} from "../components/onboarding/onboardingData";

const ONBOARDING_KEY = "iflow_onboarding_complete";

/** 判断用户是否已完成引导流程 */
export function isOnboardingComplete(): boolean {
  return localStorage.getItem(ONBOARDING_KEY) === "true";
}

/** 标记引导流程为已完成 */
export function markOnboardingComplete(): void {
  localStorage.setItem(ONBOARDING_KEY, "true");
}

/** 重置引导流程（开发调试用），浏览器控制台输入 resetOnboarding() 即可 */
export function resetOnboarding(): void {
  localStorage.removeItem(ONBOARDING_KEY);
  location.reload();
}

// 挂到 window 上方便控制台调用
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).resetOnboarding = resetOnboarding;
}

/** 将问卷结果写入 CatProfile（user 字段 + cat.archetype） */
export function saveOnboardingAnswers(answers: OnboardingAnswers, selectedArchetype?: CatArchetype): void {
  const archetype = selectedArchetype ?? matchCatArchetype(answers);
  const current = getCatProfileState();

  saveCatProfilePatch({
    user: {
      ...current.user,
      interest: answers.interest,
      mbti: answers.mbti,
      currentFocus: answers.currentFocus,
      gender: answers.gender,
    },
    cat: {
      ...current.cat,
      archetype,
    },
  });
}
