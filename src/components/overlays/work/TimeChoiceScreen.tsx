import { useWorkStore } from "../../../store/workStore";
import { SpeechBubble } from "../../capture/SpeechBubble";

/**
 * 时间询问分流屏（per D-01）
 * 显示猫咪气泡询问时间，两个按钮分流到专注流或碎片流
 */
export function TimeChoiceScreen() {
  const startSession = useWorkStore((s) => s.startSession);

  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 p-6">
      {/* 猫咪气泡询问 */}
      <SpeechBubble text="今天有多少时间呢～" useDisplayFont />

      {/* 分流按钮组（per D-01，每屏最多 2 个选项）*/}
      <div className="flex flex-col gap-3 w-56">
        <button
          onClick={() => startSession("long")}
          className="rounded-xl py-3 font-light transition-colors"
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
          有 30 分钟以上
        </button>

        <button
          onClick={() => startSession("short")}
          className="rounded-xl py-3 font-light transition-colors"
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
          只有一小会儿
        </button>
      </div>
    </div>
  );
}
