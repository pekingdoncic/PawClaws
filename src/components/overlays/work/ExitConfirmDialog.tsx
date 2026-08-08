import { useWorkStore } from "../../../store/workStore";
import { useOverlayStore } from "../../../store/overlayStore";
import { SpeechBubble } from "../../capture/SpeechBubble";

/**
 * 中途退出确认对话框（per D-09）
 * 在 "exit_confirm" phase 渲染，保留进度，猫咪确认。
 */
export function ExitConfirmDialog() {
  const timeChoice = useWorkStore((s) => s.timeChoice);
  const setPhase = useWorkStore((s) => s.setPhase);
  const closeOverlay = useOverlayStore((s) => s.closeOverlay);

  const handleContinue = () => {
    // 根据 timeChoice 判断返回到哪条流的工作中状态
    if (timeChoice === "long") {
      setPhase("working");
    } else {
      setPhase("fragment_working");
    }
  };

  const handleLeave = () => {
    // 先离开：不 reset workStore，保留进度；只关闭 Overlay
    // 下次打开时 phase 不是 idle，可以恢复继续
    closeOverlay();
  };

  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 p-6">
      {/* 猫咪气泡（per D-09）*/}
      <SpeechBubble text="休息一下吗～ 进度已帮你记好啦" useDisplayFont />

      {/* 操作按钮组 */}
      <div className="flex flex-col gap-3 w-56">
        <button
          onClick={handleContinue}
          className="rounded-xl py-3 font-light transition-colors"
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
          继续工作
        </button>

        <button
          onClick={handleLeave}
          className="rounded-xl py-3 font-light transition-colors"
          style={{
            background: "rgba(255, 244, 233, 0.68)",
            border: "1px solid rgba(129, 105, 77, 0.1)",
            color: "var(--color-text-secondary)",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background =
              "rgba(255, 244, 233, 0.82)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background =
              "rgba(255, 244, 233, 0.68)";
          }}
        >
          先离开
        </button>
      </div>
    </div>
  );
}
