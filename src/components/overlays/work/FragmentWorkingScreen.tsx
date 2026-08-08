import { useWorkStore } from "../../../store/workStore";
import { CatPreview3D } from "../../space/CatPreview3D";
import { useSelectedCatArchetype } from "../../../hooks/useSelectedCatArchetype";
import { useEffect } from "react";
import { FragmentEnergyLine } from "./FragmentEnergyLine";

/**
 * FragmentWorkingScreen — 碎片任务工作中界面
 * 比专注流简单：无能量条、无步骤追踪，猫咪安静陪伴
 */
export function FragmentWorkingScreen() {
  const recommendedTask = useWorkStore((s) => s.recommendedTask);
  const fragmentActivity = useWorkStore((s) => s.fragmentActivity);
  const setPhase = useWorkStore((s) => s.setPhase);
  const sessionStartTime = useWorkStore((s) => s.sessionStartTime);
  const energyProgress = useWorkStore((s) => s.energyProgress);
  const setEnergyProgress = useWorkStore((s) => s.setEnergyProgress);
  const catArchetype = useSelectedCatArchetype();

  // 显示任务内容：推荐任务优先，否则显示碎片活动
  const taskTitle = recommendedTask?.content ?? fragmentActivity?.title ?? "";
  const taskDescription = recommendedTask ? null : fragmentActivity?.description;
  const sessionMinutes = Math.max(
    1,
    recommendedTask?.estimatedMinutes ?? fragmentActivity?.durationMinutes ?? 10
  );

  useEffect(() => {
    const startedAt = sessionStartTime ?? Date.now();
    const safeDurationSeconds = Math.max(60, sessionMinutes * 60);

    const tick = () => {
      const elapsedSeconds = Math.max(
        0,
        Math.floor((Date.now() - startedAt) / 1000)
      );
      const nextProgress = Math.min(elapsedSeconds / safeDurationSeconds, 1);
      setEnergyProgress(nextProgress);
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [sessionMinutes, sessionStartTime, setEnergyProgress]);

  const handleDone = () => {
    setPhase("fragment_complete");
  };

  return (
    <div className="relative h-full flex flex-col items-center justify-center">
      <FragmentEnergyLine progress={energyProgress} />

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

      {/* 任务内容 */}
      <div
        className="mt-6 text-center px-8"
        style={{
          color: "var(--color-text-secondary)",
          fontWeight: 300,
          lineHeight: 1.6,
        }}
      >
        {taskTitle && (
          <p
            className="font-display"
            style={{
              color: "var(--color-text-primary)",
              fontSize: "0.95rem",
              marginBottom: taskDescription ? 8 : 0,
            }}
          >
            {taskTitle}
          </p>
        )}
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
            fontSize: "0.75rem",
          }}
        >
          <span style={{ color: "var(--color-accent-warm)" }}>碎片时段</span>
          <span>·</span>
          <span>{sessionMinutes} 分钟</span>
        </div>
        {taskDescription && (
          <p style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
            {taskDescription}
          </p>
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
          onClick={handleDone}
          style={{
            width: "100%",
            borderRadius: 12,
            padding: "12px 0",
            fontWeight: 300,
            fontSize: "0.95rem",
            background: "rgba(255, 184, 116, 0.86)",
            color: "rgba(54, 35, 12, 0.88)",
            border: "1px solid rgba(195, 138, 61, 0.14)",
            cursor: "pointer",
          }}
        >
          完成了
        </button>
      </div>
    </div>
  );
}
