import { useEffect, useState } from "react";
import { useWorkStore } from "../../../store/workStore";
import { usePetStore, FISH_PER_STEP } from "../../../store/petStore";
import { db } from "../../../db/index";
import { CatPreview3D } from "../../space/CatPreview3D";
import { EnergyBar } from "./EnergyBar";
import { RewardAnimation } from "./RewardAnimation";
import { isOpenClawConfigured, syncOpenClawMemory } from "../../../services/openclaw";
import { useSelectedCatArchetype } from "../../../hooks/useSelectedCatArchetype";

/**
 * WorkingScreen — 工作中界面（per D-07/D-08）
 * 左侧纵向能量条 + 右侧猫咪蜷缩陪伴 + 底部完成按钮
 * 时间驱动能量条缓慢增长，点击完成步骤触发小鱼干飘落
 */
export function WorkingScreen() {
  const steps = useWorkStore((s) => s.steps);
  const stepDurations = useWorkStore((s) => s.stepDurations);
  const currentStep = useWorkStore((s) => s.currentStep);
  const completedSteps = useWorkStore((s) => s.completedSteps);
  const energyProgress = useWorkStore((s) => s.energyProgress);
  const setEnergyProgress = useWorkStore((s) => s.setEnergyProgress);
  const completeStep = useWorkStore((s) => s.completeStep);
  const completeAll = useWorkStore((s) => s.completeAll);
  const recommendedTask = useWorkStore((s) => s.recommendedTask);
  const phase = useWorkStore((s) => s.phase);
  const setPhase = useWorkStore((s) => s.setPhase);
  const currentStepStartedAt = useWorkStore((s) => s.currentStepStartedAt);

  const addFish = usePetStore((s) => s.addFish);
  const [showReward, setShowReward] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [timerReady, setTimerReady] = useState(false);
  const catArchetype = useSelectedCatArchetype();

  const safeCurrentStep = Math.min(currentStep, Math.max(steps.length - 1, 0));
  const currentStepText = steps[safeCurrentStep] ?? "";
  const currentStepMinutes = stepDurations[safeCurrentStep] ?? 0;
  const currentStepSeconds = currentStepMinutes * 60;

  // 时间驱动当前步骤倒计时 + 能量条推进
  useEffect(() => {
    if (phase !== "working" || steps.length === 0 || currentStep >= steps.length) {
      setTimerReady(false);
      return;
    }

    const startedAt = currentStepStartedAt ?? Date.now();
    const totalSteps = steps.length || 1;
    const stepBase = currentStep / totalSteps;
    const stepSpan = 1 / totalSteps;
    const safeDurationSeconds = Math.max(60, currentStepSeconds || 60);

    const tick = () => {
      const elapsedSeconds = Math.max(
        0,
        Math.floor((Date.now() - startedAt) / 1000)
      );
      const remaining = Math.max(0, safeDurationSeconds - elapsedSeconds);
      const stepProgress = Math.min(elapsedSeconds / safeDurationSeconds, 1);
      setRemainingSeconds(remaining);
      setEnergyProgress(stepBase + stepSpan * stepProgress);
      setTimerReady(true);
    };

    tick();
    const interval = setInterval(() => {
      tick();
    }, 1000);

    return () => clearInterval(interval);
  }, [
    currentStep,
    currentStepSeconds,
    currentStepStartedAt,
    phase,
    setEnergyProgress,
    steps.length,
  ]);

  // 当前步骤时间走完后，自动推进到下一步
  useEffect(() => {
    if (phase !== "working" || isCompleting || steps.length === 0 || !timerReady) return;
    if (remainingSeconds > 0) return;
    if (currentStep >= steps.length) return;

    handleCompleteStep();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, phase, isCompleting, currentStep, steps.length, timerReady]);

  // 当 phase 从 step_complete 回到 working 时，取消 isCompleting 锁
  useEffect(() => {
    if (phase === "working") {
      setIsCompleting(false);
    }
  }, [phase]);

  const handleCompleteStep = async () => {
    if (isCompleting) return;
    if (currentStep >= steps.length) return;
    setIsCompleting(true);
    setTimerReady(false);

    // 1. 更新 workStore（phase 短暂转 step_complete）
    completeStep(currentStep);

    // 2. 能量条立即跳到已完成节点位置
    const completedCount = currentStep + 1;
    setEnergyProgress(completedCount / steps.length);
    setRemainingSeconds(0);

    // 3. 给小鱼干
    addFish(FISH_PER_STEP);

    // 4. 显示小鱼干飘落动效
    setShowReward(true);

    // 4. 更新 Dexie — fishEarned 累计
    if (recommendedTask?.id != null) {
      await db.tasks.update(recommendedTask.id, {
        fishEarned: (recommendedTask.fishEarned ?? 0) + FISH_PER_STEP,
      });
    }

    const nextStep = currentStep + 1;
    const isLast = nextStep >= steps.length;

    if (isLast) {
      // 全部完成：更新 Dexie 状态 + 延迟 1.5s 进入庆祝界面
      if (recommendedTask?.id != null) {
        await db.tasks.update(recommendedTask.id, {
          status: "done",
          completedAt: Date.now(),
        });
        if (isOpenClawConfigured()) {
          syncOpenClawMemory({
            type: "task_completed",
            title: recommendedTask.shortLabel ?? recommendedTask.content.slice(0, 8),
            summary: "完成了一个任务",
            detail: recommendedTask.content,
            metadata: {
              taskId: recommendedTask.id,
              source: "working_screen",
              sessionType: "focus",
            },
          });
        }
      }
      setEnergyProgress(1);
      setTimeout(() => {
        completeAll();
      }, 1500);
    } else {
      setTimeout(() => {
        setPhase("working");
      }, 1200);
    }
  };

  const handleRewardComplete = () => {
    setShowReward(false);
  };

  return (
    <div className="relative h-full" style={{ overflow: "hidden" }}>
      {/* 左侧纵向能量条 */}
      <EnergyBar
        totalSteps={steps.length}
        completedSteps={completedSteps}
        progress={energyProgress}
        currentStep={safeCurrentStep}
      />

      {/* 右侧主区域：猫咪陪伴 + 步骤提示 */}
      <div
        className="flex flex-col items-center justify-center h-full"
        style={{ marginLeft: 40, paddingBottom: 80 }}
      >
        <CatPreview3D
          archetype={catArchetype}
          size={190}
          showHint={false}
          cameraY={0.52}
          cameraZ={7.55}
          cameraFov={23}
          diskY={-1.36}
          diskRadius={1.95}
          diskOpacity={0.42}
          catHeight={1.56}
          catY={-0.58}
          catZ={-0.92}
        />

        {/* 当前步骤提示 */}
        {steps.length > 0 && (
          <div
            className="mt-4 text-center px-4"
            style={{
              color: "var(--color-text-secondary)",
              fontSize: "0.85rem",
              fontWeight: 300,
              lineHeight: 1.6,
              maxWidth: 240,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 12px",
                borderRadius: 999,
                background: "rgba(255, 248, 238, 0.72)",
                border: "1px solid rgba(129, 105, 77, 0.1)",
                color: "rgba(104, 82, 62, 0.82)",
                marginBottom: 10,
              }}
            >
              <span style={{ color: "var(--color-accent-warm)", fontSize: "0.75rem" }}>
                步骤 {safeCurrentStep + 1}/{steps.length}
              </span>
              <span style={{ fontSize: "0.75rem" }}>·</span>
              <span style={{ fontSize: "0.75rem" }}>{currentStepMinutes} 分钟</span>
            </div>
            <br />
            <span className="font-display">{currentStepText}</span>
          </div>
        )}
      </div>

      {/* 底部完成按钮 */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 24,
          right: 24,
        }}
      >
        <button
          onClick={handleCompleteStep}
          disabled={isCompleting}
          style={{
            width: "100%",
            borderRadius: 12,
            padding: "12px 0",
            fontWeight: 300,
            fontSize: "0.95rem",
            background: isCompleting
              ? "rgba(255, 184, 116, 0.45)"
              : "rgba(255, 184, 116, 0.86)",
            color: isCompleting
              ? "rgba(54, 35, 12, 0.45)"
              : "rgba(54, 35, 12, 0.88)",
            border: "1px solid rgba(195, 138, 61, 0.14)",
            cursor: isCompleting ? "not-allowed" : "pointer",
            transition: "all 0.2s ease",
          }}
        >
          提前完成，进入下一步
        </button>
      </div>

      {/* 小鱼干飘落动效 */}
      <RewardAnimation
        show={showReward}
        fishCount={FISH_PER_STEP}
        onComplete={handleRewardComplete}
      />
    </div>
  );
}
