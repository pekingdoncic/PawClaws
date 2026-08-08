interface DiaryCardProps {
  text: string;
  weekLabel: string; // e.g. "2026年第14周"
  isGenerating?: boolean;
  progress?: number;
}

/**
 * 猫咪周记信件卡片（per D-06, REV-03）
 * 以信件/日记本风格呈现，不使用 SpeechBubble（per D-06 明确约束）
 * isGenerating 为 true 时展示省略号动画，正文区域隐藏
 */
export function DiaryCard({ text, weekLabel, isGenerating = false, progress = 0 }: DiaryCardProps) {
  return (
    <div
      className="rounded-2xl p-6"
      style={{
        background: "rgba(255, 248, 238, 0.62)",
        border: "1px solid rgba(129, 105, 77, 0.12)",
      }}
    >
      {/* 顶部日期行 */}
      <p
        className="text-xs"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {weekLabel}
      </p>

      {isGenerating ? (
        /* 生成中状态：省略号动画 */
        <div className="mt-3">
          <div className="flex items-center gap-1">
            <span
              className="text-sm font-light"
              style={{ color: "var(--color-text-secondary)" }}
            >
              在写日记中
            </span>
            <span className="inline-flex items-end gap-0.5">
              <span className="diary-dot" style={{ animationDelay: "0s" }}>.</span>
              <span className="diary-dot" style={{ animationDelay: "0.3s" }}>.</span>
              <span className="diary-dot" style={{ animationDelay: "0.6s" }}>.</span>
            </span>
          </div>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full"
            style={{ background: "rgba(129, 105, 77, 0.12)" }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-500 ease-out"
              style={{
                width: `${Math.max(8, Math.min(progress, 100))}%`,
                background: "linear-gradient(90deg, rgba(255, 204, 136, 0.95) 0%, rgba(255, 170, 84, 0.95) 100%)",
                boxShadow: "0 0 14px rgba(255, 179, 96, 0.28)",
              }}
            />
          </div>
          <p className="mt-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
            正在整理这一周的任务、灵感和小鱼干
          </p>
          <style>{`
            @keyframes diary-dots {
              0%, 60%, 100% { opacity: 0.2; }
              30% { opacity: 1; }
            }
            .diary-dot {
              opacity: 0.2;
              animation: diary-dots 1.2s infinite;
              font-size: 1rem;
              line-height: 1;
              color: var(--color-text-secondary);
            }
          `}</style>
        </div>
      ) : (
        <>
          {/* 称谓行 */}
          <p
            className="text-sm mt-3"
            style={{ color: "var(--color-text-primary)" }}
          >
            亲爱的主人：
          </p>

          {/* 正文 */}
          <p
            className="text-sm leading-relaxed font-light mt-2 whitespace-pre-wrap font-display"
            style={{ color: "var(--color-text-primary)" }}
          >
            {text}
          </p>

          {/* 签名 */}
          <p
            className="text-xs text-right mt-4"
            style={{ color: "var(--color-text-secondary)" }}
          >
            —— 你的猫咪 🐾
          </p>
        </>
      )}
    </div>
  );
}
