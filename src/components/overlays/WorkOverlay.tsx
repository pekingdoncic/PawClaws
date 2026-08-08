import { useWorkStore } from "../../store/workStore";
import { useOverlayStore } from "../../store/overlayStore";

// Task 1 子屏幕
import { TimeChoiceScreen } from "./work/TimeChoiceScreen";
import { RecommendingScreen } from "./work/RecommendingScreen";
import { ExitConfirmDialog } from "./work/ExitConfirmDialog";

// Task 2 子屏幕（在此 import，文件由 Task 2 创建）
import { TaskRecommendCard } from "./work/TaskRecommendCard";
import { DecomposeScreen } from "./work/DecomposeScreen";
import { StepsOverviewScreen } from "./work/StepsOverviewScreen";

// Task 3 子屏幕
import { FragmentCard } from "./work/FragmentCard";

// Plan 03 实现的真实组件（替换原占位符）
import { WorkingScreen } from "./work/WorkingScreen";
import { CelebrationScreen } from "./work/CelebrationScreen";
import { FragmentWorkingScreen } from "./work/FragmentWorkingScreen";
import { FragmentCompleteScreen } from "./work/FragmentCompleteScreen";

interface WorkOverlayProps {
  isOpen: boolean;
}

/**
 * WorkOverlay 主编排器（per plan 02）
 * 不使用 OverlayBase（per Research Pitfall 1），自管理关闭逻辑。
 * 根据 workStore.phase 渲染对应子屏幕，覆盖全部 13 个阶段。
 */
export function WorkOverlay({ isOpen }: WorkOverlayProps) {
  const phase = useWorkStore((s) => s.phase);
  const reset = useWorkStore((s) => s.reset);
  const setPhase = useWorkStore((s) => s.setPhase);
  const closeOverlay = useOverlayStore((s) => s.closeOverlay);

  // 不再自动 setPhase("time_choice")：HomeSpace 的 handler 通过
  // startSession/setDirectInput 在打开 Overlay 前已设置正确 phase（per 05-01）

  /**
   * 关闭处理（per D-09）：
   * - 工作中 / 碎片工作中 → 转到退出确认 phase
   * - 其他 phase → 直接 reset + 关闭
   */
  const handleClose = () => {
    if (phase === "working" || phase === "fragment_working") {
      setPhase("exit_confirm");
    } else {
      reset();
      closeOverlay();
    }
  };

  const renderPhaseContent = () => {
    if (phase === "time_choice") return <TimeChoiceScreen />;
    if (phase === "recommending") return <RecommendingScreen />;
    if (phase === "task_preview") return <TaskRecommendCard />;
    if (phase === "decomposing") return <DecomposeScreen />;
    if (phase === "steps_overview") return <StepsOverviewScreen />;
    if (phase === "working" || phase === "step_complete") return <WorkingScreen />;
    if (phase === "all_complete") return <CelebrationScreen />;
    if (phase === "fragment_preview") return <FragmentCard />;
    if (phase === "fragment_working") return <FragmentWorkingScreen />;
    if (phase === "fragment_complete") return <FragmentCompleteScreen />;
    if (phase === "exit_confirm") return <ExitConfirmDialog />;

    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
        <p
          className="text-base font-light font-display"
          style={{ color: "var(--color-text-primary)" }}
        >
          我们刚刚有点走神了，先回到任务入口吧。
        </p>
        <button
          type="button"
          onClick={() => {
            reset();
            closeOverlay();
          }}
          className="rounded-xl px-6 py-3 font-light"
          style={{
            background: "rgba(255, 248, 238, 0.82)",
            border: "1px solid rgba(129, 105, 77, 0.12)",
            color: "var(--color-text-primary)",
          }}
        >
          回到空间
        </button>
      </div>
    );
  };

  return (
    <div
      className="absolute inset-0 z-50 transition-opacity"
      data-ui-overlay="true"
      style={{
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? "auto" : "none",
        transitionDuration: "var(--duration-overlay)",
        transitionTimingFunction: "var(--ease-overlay)",
      }}
    >
      {/* 半透明 backdrop，点击关闭 */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(92, 74, 56, 0.14)" }}
        onClick={handleClose}
        data-ui-interactive="true"
      />

      {/* 内容区 */}
      <div
        className="absolute inset-x-4 top-20 bottom-8 z-10 rounded-2xl overflow-hidden"
        data-ui-interactive="true"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            "linear-gradient(180deg, rgba(244, 235, 220, 0.82) 0%, rgba(236, 226, 212, 0.78) 100%)",
          border: "1px solid rgba(120, 96, 72, 0.14)",
          boxShadow: "0 18px 50px rgba(83, 59, 33, 0.14)",
          backdropFilter: "blur(18px)",
        }}
      >
        {/* 关闭按钮（per OverlayBase 相同样式）*/}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 z-20 transition-colors"
          style={{ color: "var(--color-text-secondary)" }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color =
              "var(--color-text-primary)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color =
              "var(--color-text-secondary)";
          }}
          aria-label="关闭"
          data-ui-interactive="true"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {renderPhaseContent()}
      </div>
    </div>
  );
}
