import { useWorkStore } from "../../../store/workStore";
import { SpeechBubble } from "../../capture/SpeechBubble";

/**
 * 步骤总览屏（per D-04）
 * 在 "steps_overview" phase 渲染，展示 AI 拆解的步骤列表，用户确认后开始工作。
 */
export function StepsOverviewScreen() {
  const steps = useWorkStore((s) => s.steps);
  const estimatedMinutes = useWorkStore((s) => s.estimatedMinutes);
  const stepDurations = useWorkStore((s) => s.stepDurations);
  const startWorking = useWorkStore((s) => s.startWorking);

  return (
    <div className="flex flex-col h-full p-6">
      {/* 顶部气泡（per D-04）*/}
      <div className="flex justify-center mt-4 mb-4">
        <SpeechBubble text="帮你拆好啦～" useDisplayFont />
      </div>

      {/* 步骤列表 */}
      <div className="flex flex-col gap-3 flex-1 overflow-y-auto mt-2">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 rounded-lg p-3"
            style={{
              background: "rgba(255, 248, 238, 0.76)",
              border: "1px solid rgba(129, 105, 77, 0.1)",
            }}
          >
            {/* 步骤序号圆点 */}
            <div
              className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-light"
              style={{
                background: "rgba(255, 180, 108, 0.28)",
                color: "rgba(111, 77, 32, 0.92)",
                marginTop: "1px",
              }}
            >
              {idx + 1}
            </div>

            {/* 步骤文字 */}
            <p
              className="text-sm font-light leading-relaxed"
              style={{ color: "var(--color-text-primary)" }}
            >
              {step}
            </p>

            <span
              className="ml-auto text-[11px] font-light whitespace-nowrap"
              style={{ color: "rgba(104, 82, 62, 0.68)" }}
            >
              {stepDurations[idx] ?? 0} 分钟
            </span>
          </div>
        ))}
      </div>

      {/* 底部预估时间 */}
      {estimatedMinutes > 0 && (
        <p
          className="text-xs text-center mt-3 mb-2"
          style={{ color: "var(--color-text-secondary)" }}
        >
          预计 {estimatedMinutes} 分钟
        </p>
      )}

      {/* 开始按钮（per D-04）*/}
      <button
        onClick={startWorking}
        className="w-full rounded-xl py-3 font-light transition-colors mt-2"
        style={{
          background: "rgba(255, 184, 116, 0.86)",
          color: "rgba(54, 35, 12, 0.88)",
          border: "1px solid rgba(195, 138, 61, 0.14)",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background =
            "rgba(255, 184, 116, 0.96)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background =
            "rgba(255, 184, 116, 0.86)";
        }}
      >
        开始做吧～
      </button>
    </div>
  );
}
