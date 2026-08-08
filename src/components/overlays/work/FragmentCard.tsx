import { useWorkStore } from "../../../store/workStore";
import { SpeechBubble } from "../../capture/SpeechBubble";
import { db } from "../../../db/index";
import { pickRandomActivity } from "../../../data/adhd-activities";

/**
 * 碎片任务推荐卡片（per D-14, D-15）
 * 在 "fragment_preview" phase 渲染。
 * 展示 RecommendingScreen 已查询好的 recommendedTask（Small Task）或 fragmentActivity（ADHD 活动）。
 * 不重复初始查询，只展示已有数据，支持换一换。
 */
export function FragmentCard() {
  const recommendedTask = useWorkStore((s) => s.recommendedTask);
  const fragmentActivity = useWorkStore((s) => s.fragmentActivity);
  const startFragmentWorking = useWorkStore((s) => s.startFragmentWorking);
  const setFragmentActivity = useWorkStore((s) => s.setFragmentActivity);
  const setRecommendedTask = useWorkStore((s) => s.setRecommendedTask);

  const handleStartTask = async () => {
    if (recommendedTask) {
      await db.tasks.update(recommendedTask.id!, { status: "in_progress" });
    }
    startFragmentWorking();
  };

  const handleStartActivity = () => {
    startFragmentWorking();
  };

  const handleSwapTask = async () => {
    // 重新查询另一个 Small Task，若无则 fallback 到 ADHD 活动
    const tasks = await db.tasks
      .where("status")
      .equals("pending")
      .filter((t) => t.size === "small")
      .toArray();

    if (tasks.length > 0) {
      const next = tasks[Math.floor(Math.random() * tasks.length)];
      setRecommendedTask(next);
    } else {
      // 无更多 Small Task，fallback 到 ADHD 活动
      const activity = pickRandomActivity(30);
      setRecommendedTask(null);
      setFragmentActivity(activity);
    }
  };

  const handleSwapActivity = () => {
    const activity = pickRandomActivity(30);
    setFragmentActivity(activity);
  };

  // Small Task 路径（per D-14）
  if (recommendedTask) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 gap-4">
        <SpeechBubble text="试试这个吧～" />

        {/* 任务卡片（薰衣草色——小任务色）*/}
        <div
          className="w-full rounded-xl p-4"
          style={{
            background: "rgba(255, 248, 238, 0.76)",
            border: "1px solid rgba(129, 105, 77, 0.1)",
            borderLeft: "3px solid #B8A0E8",
          }}
        >
          <p
            className="text-base font-light font-display"
            style={{ color: "var(--color-text-primary)" }}
          >
            {recommendedTask.content}
          </p>

          {recommendedTask.scene && (
            <p
              className="text-xs mt-2"
              style={{ color: "var(--color-text-secondary)" }}
            >
              #{recommendedTask.scene}
            </p>
          )}
        </div>

        {/* 操作按钮区 */}
        <div className="flex flex-col gap-2 w-full">
          <button
            onClick={handleStartTask}
            className="w-full rounded-xl py-3 font-light transition-colors"
            style={{
              background: "rgba(255, 248, 238, 0.82)",
              border: "1px solid rgba(129, 105, 77, 0.12)",
              color: "var(--color-text-primary)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.94)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.82)";
            }}
          >
            开始
          </button>

          <button
            onClick={handleSwapTask}
            className="w-full text-sm font-light text-center py-3 select-none rounded-xl transition-colors cursor-pointer"
            style={{ color: "var(--color-text-secondary)", background: "rgba(255, 244, 233, 0.68)", border: "1px solid rgba(129, 105, 77, 0.1)", minHeight: 44 }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 244, 233, 0.82)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 244, 233, 0.68)"; }}
          >
            换一换
          </button>
        </div>
      </div>
    );
  }

  // ADHD 活动 fallback 路径（per D-15）
  if (fragmentActivity) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 gap-4">
        <SpeechBubble text="没有待办～ 试试这个吧" />

        {/* 活动卡片（绿色——活动色）*/}
        <div
          className="w-full rounded-xl p-4"
          style={{
            background: "rgba(255, 248, 238, 0.76)",
            border: "1px solid rgba(129, 105, 77, 0.1)",
            borderLeft: "3px solid #90D4A0",
          }}
        >
          <div className="flex items-start justify-between">
            <p
              className="text-base font-light font-display"
              style={{ color: "var(--color-text-primary)" }}
            >
              {fragmentActivity.title}
            </p>

            {/* 时长标签 */}
            <span
              className="text-xs font-light px-2 py-0.5 rounded-full flex-shrink-0 ml-2"
              style={{
                background: "rgba(144, 212, 160, 0.22)",
                color: "rgba(55, 112, 73, 0.9)",
              }}
            >
              {fragmentActivity.durationMinutes} 分钟
            </span>
          </div>

          <p
            className="text-sm font-light mt-2 leading-relaxed"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {fragmentActivity.description}
          </p>
        </div>

        {/* 操作按钮区 */}
        <div className="flex flex-col gap-2 w-full">
          <button
            onClick={handleStartActivity}
            className="w-full rounded-xl py-3 font-light transition-colors"
            style={{
              background: "rgba(255, 248, 238, 0.82)",
              border: "1px solid rgba(129, 105, 77, 0.12)",
              color: "var(--color-text-primary)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.94)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.82)";
            }}
          >
            开始
          </button>

          <button
            onClick={handleSwapActivity}
            className="w-full text-sm font-light text-center py-3 select-none rounded-xl transition-colors cursor-pointer"
            style={{ color: "var(--color-text-secondary)", background: "rgba(255, 244, 233, 0.68)", border: "1px solid rgba(129, 105, 77, 0.1)", minHeight: 44 }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 244, 233, 0.82)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 244, 233, 0.68)"; }}
          >
            换一换
          </button>
        </div>
      </div>
    );
  }

  // 两者都为 null 时的兜底状态（不应出现，防御性渲染）
  return (
    <div
      className="flex items-center justify-center h-full"
      style={{ color: "var(--color-text-secondary)" }}
    >
      正在准备...
    </div>
  );
}
