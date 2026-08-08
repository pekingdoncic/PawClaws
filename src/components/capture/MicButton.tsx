interface MicButtonProps {
  isListening: boolean;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * 麦克风按钮 + 脉冲波纹 + 暖色发光边框（per D-01, D-03）
 */
export function MicButton({ isListening, onClick, disabled = false }: MicButtonProps) {
  return (
    <div className="relative flex items-center justify-center" style={{ width: 80, height: 80 }}>
      {/* 脉冲波纹环（录音中显示） */}
      {isListening && (
        <>
          <div
            className="absolute rounded-full"
            style={{
              width: 80,
              height: 80,
              border: `2px solid var(--color-accent-warm)`,
              animation: "pulse-ring 1.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) infinite",
              opacity: 0,
            }}
          />
          <div
            className="absolute rounded-full"
            style={{
              width: 80,
              height: 80,
              border: `2px solid var(--color-accent-warm)`,
              animation: "pulse-ring 1.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.5s infinite",
              opacity: 0,
            }}
          />
        </>
      )}

      {/* 主按钮 */}
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={isListening ? "停止录音" : "开始录音"}
        style={{
          width: 64,
          height: 64,
          borderRadius: "50%",
          background: isListening
            ? "rgba(255, 176, 96, 0.15)"
            : "rgba(255, 255, 255, 0.1)",
          border: isListening
            ? "2px solid var(--color-accent-warm)"
            : "2px solid rgba(255, 255, 255, 0.2)",
          boxShadow: isListening
            ? "0 0 20px rgba(255, 176, 96, 0.4)"
            : "none",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.4 : 1,
          pointerEvents: disabled ? "none" : "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "all 0.3s ease",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* 麦克风 SVG 图标 */}
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke={isListening ? "var(--color-accent-warm)" : "white"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
      </button>

      {/* CSS 动画 keyframes（注入 style 标签） */}
      <style>{`
        @keyframes pulse-ring {
          0% {
            transform: scale(1);
            opacity: 0.8;
          }
          100% {
            transform: scale(1.8);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
