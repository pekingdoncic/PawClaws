interface SpeechBubbleProps {
  text: string;
  variant?: "default" | "transcript" | "thinking";
  speaker?: "assistant" | "user";
  /** 该屏主文案时使用字悦影印宋（与正文 DM Sans 区分） */
  useDisplayFont?: boolean;
}

/**
 * 猫咪对话气泡（per D-04, Research Pattern 5）
 * variant 控制样式差异，thinking 时显示 CSS 省略号动画
 */
export function SpeechBubble({
  text,
  variant = "default",
  speaker = "assistant",
  useDisplayFont = false,
}: SpeechBubbleProps) {
  const isUser = speaker === "user";

  return (
    <div
      className="relative inline-flex flex-col"
      style={{ alignItems: isUser ? "flex-end" : "center" }}
    >
      {/* 气泡主体 */}
      <div
        className={useDisplayFont ? "font-display" : undefined}
        style={{
          background: isUser ? "rgba(255, 176, 96, 0.18)" : "rgba(255, 255, 255, 0.1)",
          borderRadius: 16,
          padding: "12px 16px",
          maxWidth: 260,
          minWidth: 80,
          color: "var(--color-text-primary)",
          fontWeight: 300,
          fontSize: variant === "transcript" ? "1rem" : "0.9rem",
          lineHeight: "1.5",
          backdropFilter: "blur(8px)",
          border: isUser
            ? "1px solid rgba(255, 176, 96, 0.22)"
            : "1px solid rgba(255, 255, 255, 0.08)",
          position: "relative",
        }}
      >
        {variant === "thinking" ? (
          <span className="inline-flex items-center gap-1" aria-label="思考中">
            <span style={{ opacity: 0, animation: "thinking-dot 1.2s 0s infinite" }}>·</span>
            <span style={{ opacity: 0, animation: "thinking-dot 1.2s 0.3s infinite" }}>·</span>
            <span style={{ opacity: 0, animation: "thinking-dot 1.2s 0.6s infinite" }}>·</span>
            <span className="ml-1">{text}</span>
          </span>
        ) : (
          text
        )}
      </div>

      {/* 气泡尾角（指向下方猫咪方向） */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: "8px solid transparent",
          borderRight: "8px solid transparent",
          borderTop: isUser
            ? "8px solid rgba(255, 176, 96, 0.18)"
            : "8px solid rgba(255, 255, 255, 0.1)",
          marginTop: -1,
        }}
      />

      {/* CSS 动画 */}
      <style>{`
        @keyframes thinking-dot {
          0%, 60%, 100% { opacity: 0; }
          30% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
