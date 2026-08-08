import { useState } from "react";
import { useWorkStore } from "../../../store/workStore";
import { useOverlayStore } from "../../../store/overlayStore";
import { SpeechBubble } from "../../capture/SpeechBubble";
import { db } from "../../../db/index";
import { pickRandomActivity } from "../../../data/adhd-activities";

const SCENE_TAGS = ["学习", "工作", "生活", "运动"];

/**
 * 推荐任务卡片（per D-02, D-03）
 * 在 "task_preview" phase 渲染，展示推荐任务，支持换一换 + 场景筛选
 */
export function TaskRecommendCard() {
  const recommendedTask = useWorkStore((s) => s.recommendedTask);
  const timeChoice = useWorkStore((s) => s.timeChoice);
  const sceneFilter = useWorkStore((s) => s.sceneFilter);
  const setPhase = useWorkStore((s) => s.setPhase);
  const setSceneFilter = useWorkStore((s) => s.setSceneFilter);
  const setRecommendedTask = useWorkStore((s) => s.setRecommendedTask);
  const setFragmentActivity = useWorkStore((s) => s.setFragmentActivity);
  const reset = useWorkStore((s) => s.reset);
  const closeOverlay = useOverlayStore((s) => s.closeOverlay);

  const [showSceneTags, setShowSceneTags] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    if (!recommendedTask) return;

    if (timeChoice === "long") {
      // 专注流：转到 AI 拆解阶段
      setPhase("decomposing");
    } else {
      // 碎片流：直接开始，更新任务状态
      await db.tasks.update(recommendedTask.id!, { status: "in_progress" });
      setPhase("fragment_working");
    }
  };

  const handleSwap = () => {
    setShowSceneTags(true);
  };

  const handleSceneSelect = async (scene: string | null) => {
    setSceneFilter(scene);
    setIsLoading(true);

    try {
      const filterSize = timeChoice === "long" ? "large" : "small";

      let query = db.tasks
        .where("status")
        .equals("pending")
        .filter((t) => t.size === filterSize);

      if (scene) {
        query = query.filter((t) => t.scene === scene);
      }

      const tasks = await query.toArray();
      const next = tasks[Math.floor(Math.random() * tasks.length)] ?? null;

      if (!next && timeChoice === "short") {
        // 无 Small Task 且为碎片流，fallback 到 ADHD 活动
        const activity = pickRandomActivity(30);
        setFragmentActivity(activity);
        setPhase("fragment_preview");
      } else {
        setRecommendedTask(next);
      }
    } finally {
      setIsLoading(false);
      setShowSceneTags(false);
    }
  };

  // 空状态：无可推荐任务
  if (!recommendedTask && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 p-6">
        <SpeechBubble text="还没有记录任务哦～ 先去捕捉一些吧" useDisplayFont />
        <button
          onClick={() => {
            reset();
            closeOverlay();
          }}
          className="rounded-xl py-3 px-8 font-light transition-colors"
          style={{
            background: "rgba(255, 248, 238, 0.76)",
            border: "1px solid rgba(129, 105, 77, 0.12)",
            color: "var(--color-text-primary)",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background =
              "rgba(255, 248, 238, 0.92)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background =
              "rgba(255, 248, 238, 0.76)";
          }}
        >
          好的
        </button>
      </div>
    );
  }

  const accentColor = timeChoice === "long" ? "var(--color-accent-warm)" : "#B8A0E8";
  const sizeLabel = timeChoice === "long" ? "大任务" : "小任务";
  const tagBg =
    timeChoice === "long"
      ? "rgba(255, 176, 96, 0.2)"
      : "rgba(184, 160, 232, 0.2)";

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 gap-4">
      <SpeechBubble text="帮你找了一个～" />

      {/* 任务卡片（per ResultCard 设计模式）*/}
      {recommendedTask && (
        <div className="w-full relative rounded-xl p-4" style={{
          background: "rgba(255, 248, 238, 0.68)",
          borderTop: "1px solid rgba(129, 105, 77, 0.12)",
          borderRight: "1px solid rgba(129, 105, 77, 0.12)",
          borderBottom: "1px solid rgba(129, 105, 77, 0.12)",
          borderLeft: `3px solid ${accentColor}`,
        }}>
          {/* 右上角 size 标签 */}
          <div
            className="absolute top-3 right-3 text-xs font-light px-2 py-0.5 rounded-full"
            style={{ color: accentColor, background: tagBg }}
          >
            {sizeLabel}
          </div>

          <p
            className="text-base font-light pr-12 font-display"
            style={{ color: "var(--color-text-primary)" }}
          >
            {recommendedTask.content}
          </p>

          {/* 场景标签（如果有）*/}
          {recommendedTask.scene && (
            <p
              className="text-xs mt-2"
              style={{ color: "var(--color-text-secondary)" }}
            >
              #{recommendedTask.scene}
            </p>
          )}
        </div>
      )}

      {/* 场景筛选标签行（换一换展开）*/}
      {showSceneTags && (
        <div className="w-full">
          <p
            className="text-xs mb-2 text-center"
            style={{ color: "var(--color-text-secondary)" }}
          >
            想做哪类的呢～
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {SCENE_TAGS.map((tag) => {
              const isActive = sceneFilter === tag;
              const baseBg = isActive ? "rgba(255, 176, 96, 0.2)" : "rgba(255, 248, 238, 0.72)";
              const hoverBg = isActive ? "rgba(255, 176, 96, 0.35)" : "rgba(255, 248, 238, 0.9)";
              return (
                <button
                  key={tag}
                  onClick={() => handleSceneSelect(tag)}
                  className="rounded-full px-4 py-2 text-sm font-light transition-colors cursor-pointer select-none"
                  style={{
                    background: baseBg,
                    color: isActive ? "var(--color-accent-warm)" : "var(--color-text-secondary)",
                    border: "1px solid rgba(129, 105, 77, 0.12)",
                    minHeight: 36,
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = hoverBg; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = baseBg; }}
                >
                  {tag}
                </button>
              );
            })}
            <button
              onClick={() => handleSceneSelect(null)}
              className="rounded-full px-4 py-2 text-sm font-light transition-colors cursor-pointer select-none"
              style={{
                background: "rgba(255, 248, 238, 0.72)",
                color: "var(--color-text-secondary)",
                border: "1px solid rgba(129, 105, 77, 0.12)",
                minHeight: 36,
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 248, 238, 0.9)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 248, 238, 0.72)"; }}
            >
              随便
            </button>
          </div>
        </div>
      )}

      {/* 操作按钮区 */}
      {!showSceneTags && (
        <div className="flex flex-col gap-2 w-full">
          <button
            onClick={handleConfirm}
            className="w-full rounded-xl py-3 font-light transition-colors"
            style={{
              background: "rgba(255, 248, 238, 0.76)",
              border: "1px solid rgba(129, 105, 77, 0.12)",
              color: "var(--color-text-primary)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.92)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.76)";
            }}
          >
            就做这个
          </button>

          <button
            onClick={handleSwap}
            className="w-full text-sm font-light text-center py-3 select-none rounded-xl transition-colors cursor-pointer"
            style={{
              color: "var(--color-text-secondary)",
              background: "rgba(255, 248, 238, 0.72)",
              border: "1px solid rgba(129, 105, 77, 0.12)",
              minHeight: 44,
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 248, 238, 0.9)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 248, 238, 0.72)"; }}
          >
            换一换
          </button>
        </div>
      )}
    </div>
  );
}
