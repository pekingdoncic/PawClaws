import { useCallback, useRef, useState } from "react";
import { QuestionStep } from "./QuestionStep";
import { CatMatchStep } from "./CatMatchStep";
import { FeatureShowcase } from "./FeatureShowcase";
import {
  matchCatArchetype,
  questions,
  type OnboardingAnswers,
} from "./onboardingData";
import {
  markOnboardingComplete,
  saveOnboardingAnswers,
} from "../../services/onboarding";
import type { CatArchetype } from "../../services/catProfile";

interface OnboardingFlowProps {
  onComplete: () => void;
}

/** 引导流程：4 步问卷 → 猫咪匹配 → 功能展示 → 进入首页 */
export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>({
    interest: "",
    mbti: "",
    currentFocus: "",
    gender: "",
  });
  const [archetype, setArchetype] = useState<CatArchetype>("quiet_guardian");

  // 用于防止快速重复触发
  const advancingRef = useRef(false);

  // 步骤切换动画
  const [animDir, setAnimDir] = useState<"enter" | "exit">("enter");
  const [animKey, setAnimKey] = useState(0);

  const advanceStep = useCallback(
    (nextStep: number) => {
      if (advancingRef.current) return;
      advancingRef.current = true;

      setAnimDir("exit");

      setTimeout(() => {
        // 在进入匹配页时计算 archetype
        if (nextStep === 4) {
          const result = matchCatArchetype(answers);
          setArchetype(result);
        }
        setStep(nextStep);
        setAnimDir("enter");
        setAnimKey((k) => k + 1);
        advancingRef.current = false;
      }, 300);
    },
    [answers]
  );

  const handleAnswer = useCallback(
    (questionId: keyof OnboardingAnswers, value: string) => {
      setAnswers((prev) => ({ ...prev, [questionId]: value }));

      // 选中后延迟 400ms 自动前进
      setTimeout(() => {
        advanceStep(step + 1);
      }, 400);
    },
    [step, advanceStep]
  );

  const handleComplete = useCallback(() => {
    saveOnboardingAnswers(answers, archetype);
    markOnboardingComplete();
    onComplete();
  }, [answers, archetype, onComplete]);

  // 动画样式
  const slideStyle: React.CSSProperties = {
    transition: "opacity 300ms ease, transform 300ms ease",
    opacity: animDir === "enter" ? 1 : 0,
    transform:
      animDir === "enter" ? "translateX(0)" : "translateX(-30px)",
  };

  return (
    <div
      className="absolute inset-0 z-[100]"
      style={{
        background:
          "linear-gradient(135deg, rgba(226, 247, 244, 0.94) 0%, rgba(231, 240, 255, 0.9) 22%, rgba(255, 242, 223, 0.88) 48%, rgba(255, 221, 231, 0.9) 72%, rgba(232, 225, 255, 0.92) 100%)",
        backdropFilter: "blur(20px)",
      }}
    >
      <div key={animKey} style={slideStyle} className="absolute inset-0">
        {step < 4 && (
          <QuestionStep
            question={questions[step]}
            value={answers[questions[step].id]}
            onChange={(val) => handleAnswer(questions[step].id, val)}
            stepIndex={step}
            totalSteps={4}
          />
        )}

        {step === 4 && (
          <CatMatchStep
            archetype={archetype}
            onSelect={(selected) => {
              setArchetype(selected);
              advanceStep(5);
            }}
          />
        )}

        {step === 5 && <FeatureShowcase onComplete={handleComplete} />}
      </div>
    </div>
  );
}
