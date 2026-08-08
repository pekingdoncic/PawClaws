import { useState, useRef, useEffect, useCallback } from "react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";

interface CatBubbleMenuProps {
  visible: boolean;
  onChooseLong: () => void;    // "有30分钟以上"
  onChooseShort: () => void;   // "只有一小会儿"
  onDirectInput: (content: string) => void; // 输入提交
}

/**
 * 猫咪气泡菜单组件（per IXTN-01, IXTN-03）
 * 显示三选项菜单，"我已经知道要做什么"触发变形为语音+文字输入模式。
 * 无蒙版，floating 在首屏猫咪正上方。
 */
export function CatBubbleMenu({
  visible,
  onChooseLong,
  onChooseShort,
  onDirectInput,
}: CatBubbleMenuProps) {
  const [mode, setMode] = useState<"menu" | "input">("menu");
  const [inputValue, setInputValue] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // 追踪 listening 是否曾经为 true，避免 startListening 异步导致误判
  const wasListeningRef = useRef(false);

  const {
    transcript: speechTranscript,
    listening,
    browserSupportsSpeechRecognition,
    resetTranscript,
  } = useSpeechRecognition();

  // 同步 listening 状态（处理浏览器自动停止等情况）
  useEffect(() => {
    if (listening) {
      wasListeningRef.current = true;
    }
    // 只在 listening 确实从 true→false 时才处理（startListening 是异步的）
    if (isRecording && !listening && wasListeningRef.current) {
      setIsRecording(false);
      wasListeningRef.current = false;
      if (speechTranscript.trim()) {
        setInputValue((prev) => {
          const combined = prev ? prev + " " + speechTranscript.trim() : speechTranscript.trim();
          return combined;
        });
        resetTranscript();
      }
    }
  }, [listening, isRecording, speechTranscript, resetTranscript]);

  // 录音中实时显示 transcript
  const displayText = isRecording && speechTranscript.trim()
    ? (inputValue ? inputValue + " " + speechTranscript.trim() : speechTranscript.trim())
    : inputValue;

  // 关闭或隐藏时彻底清理
  const cleanup = useCallback(() => {
    SpeechRecognition.stopListening();
    setMode("menu");
    setInputValue("");
    setIsRecording(false);
    wasListeningRef.current = false;
    resetTranscript();
  }, [resetTranscript]);

  useEffect(() => {
    if (visible) {
      // 气泡刚打开时，停掉任何残留的全局语音识别
      SpeechRecognition.stopListening();
      resetTranscript();
    } else {
      cleanup();
    }
  }, [visible, cleanup, resetTranscript]);

  if (!visible) return null;

  const handleModeSwitch = () => {
    SpeechRecognition.stopListening();
    resetTranscript();
    setIsRecording(false);
    wasListeningRef.current = false;
    setMode("input");
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleMicClick = () => {
    if (isRecording) {
      // 停止录音，把内容填入输入框
      SpeechRecognition.stopListening();
      setIsRecording(false);
      if (speechTranscript.trim()) {
        setInputValue((prev) => {
          const combined = prev ? prev + " " + speechTranscript.trim() : speechTranscript.trim();
          return combined;
        });
        resetTranscript();
      }
    } else {
      // 开始录音
      resetTranscript();
      wasListeningRef.current = false;
      SpeechRecognition.startListening({ language: "zh-CN", continuous: true });
      setIsRecording(true);
    }
  };

  const handleSubmit = () => {
    // 如果正在录音，先停止并合并内容
    if (isRecording) {
      SpeechRecognition.stopListening();
      setIsRecording(false);
    }

    const finalText = isRecording && speechTranscript.trim()
      ? (inputValue ? inputValue + " " + speechTranscript.trim() : speechTranscript.trim())
      : inputValue.trim();

    if (!finalText) return;
    onDirectInput(finalText);
    cleanup();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChooseLong = () => {
    cleanup();
    onChooseLong();
  };

  const handleChooseShort = () => {
    cleanup();
    onChooseShort();
  };

  const hasContent = displayText.trim().length > 0;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        animation: "catBubbleFadeIn 300ms ease-out",
        width: mode === "input" ? 300 : 220,
        transition: "width 300ms ease",
        pointerEvents: "auto",
      }}
      data-ui-interactive="true"
    >
      {/* 气泡主体 */}
      <div
        style={{
          background: "rgba(245, 237, 227, 0.44)",
          backdropFilter: "blur(14px)",
          border: "1px solid rgba(255, 255, 255, 0.18)",
          boxShadow: "0 16px 32px rgba(133, 104, 79, 0.14)",
          borderRadius: 16,
          padding: "14px 16px",
          transition: "all 300ms ease",
        }}
      >
        {mode === "menu" ? (
          <>
            {/* 提示文字 */}
            <p
              className="font-display"
              style={{
                fontSize: "0.9rem",
                fontWeight: 300,
                color: "var(--color-text-primary)",
                marginBottom: 12,
                textAlign: "center",
              }}
            >
              你现在有30分钟吗？
            </p>

            {/* 三个选项按钮 */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <BubbleButton onClick={handleChooseLong}>
                有 30 分钟以上
              </BubbleButton>
              <BubbleButton onClick={handleChooseShort}>
                只有一小会儿
              </BubbleButton>
              <BubbleButton onClick={handleModeSwitch}>
                我已经知道要做什么
              </BubbleButton>
            </div>
          </>
        ) : (
          <>
            {/* 提示文字 */}
            <p
              style={{
                fontSize: "0.85rem",
                fontWeight: 300,
                color: "var(--color-text-secondary)",
                marginBottom: 10,
                textAlign: "center",
              }}
            >
              {isRecording ? "我在听呢..." : "说说或写写你想做的事"}
            </p>

            {/* 文字输入区 */}
            <textarea
              ref={textareaRef}
              value={displayText}
              onChange={(e) => {
                setInputValue(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              rows={3}
              placeholder="描述你想做的事..."
              readOnly={isRecording}
              className="resize-none bg-transparent focus:outline-none font-light text-sm"
              style={{
                width: "100%",
                color: isRecording ? "rgba(130, 81, 26, 0.96)" : "var(--color-text-primary)",
                lineHeight: "1.5",
                display: "block",
                marginBottom: 10,
                transition: "color 200ms ease",
              }}
            />

            {/* 底部操作栏：麦克风 + 开始按钮 */}
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {/* 麦克风按钮 */}
              {browserSupportsSpeechRecognition && (
                <button
                  onClick={handleMicClick}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    background: isRecording
                      ? "rgba(255, 188, 122, 0.34)"
                      : "rgba(255, 248, 238, 0.72)",
                    border: isRecording
                      ? "1.5px solid var(--color-accent-warm)"
                      : "1.5px solid rgba(129, 105, 77, 0.12)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    transition: "all 200ms ease",
                    boxShadow: isRecording
                      ? "0 0 12px rgba(255, 176, 96, 0.3)"
                      : "0 6px 14px rgba(154, 129, 103, 0.12)",
                    animation: isRecording ? "bubbleMicPulse 1.5s ease-in-out infinite" : "none",
                  }}
                  aria-label={isRecording ? "停止录音" : "语音输入"}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={isRecording ? "var(--color-accent-warm)" : "rgba(104,82,62,0.72)"}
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
              )}

              {/* 开始按钮 */}
              <button
                onClick={handleSubmit}
                disabled={!hasContent}
                style={{
                  flex: 1,
                  background: "rgba(255, 184, 116, 0.82)",
                  color: "rgba(58, 35, 10, 0.96)",
                  borderRadius: 10,
                  padding: "8px 0",
                  fontSize: "0.85rem",
                  fontWeight: 300,
                  border: "1px solid rgba(195, 138, 61, 0.14)",
                  cursor: hasContent ? "pointer" : "default",
                  opacity: hasContent ? 1 : 0.5,
                  transition: "opacity 200ms ease",
                }}
              >
                开始
              </button>
            </div>
          </>
        )}
      </div>

      {/* 气泡尾角（朝下指向猫咪） */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: "8px solid transparent",
          borderRight: "8px solid transparent",
          borderTop: "8px solid rgba(245, 237, 227, 0.44)",
          marginTop: -1,
          marginLeft: "auto",
          marginRight: "auto",
        }}
      />

      {/* 动画 */}
      <style>{`
        @keyframes catBubbleFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bubbleMicPulse {
          0%, 100% { box-shadow: 0 0 8px rgba(255, 176, 96, 0.2); }
          50% { box-shadow: 0 0 16px rgba(255, 176, 96, 0.4); }
        }
      `}</style>
    </div>
  );
}

/** 气泡内按钮子组件 */
function BubbleButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-ui-interactive="true"
      style={{
        background: hovered ? "rgba(255, 248, 238, 0.9)" : "rgba(255, 248, 238, 0.72)",
        borderRadius: 10,
        padding: "10px 16px",
        fontSize: "0.85rem",
        fontWeight: 300,
        color: "var(--color-text-primary)",
        border: "1px solid rgba(129, 105, 77, 0.1)",
        boxShadow: hovered ? "0 10px 20px rgba(154, 129, 103, 0.12)" : "none",
        cursor: "pointer",
        width: "100%",
        textAlign: "center",
        transition: "background 200ms ease, box-shadow 200ms ease",
      }}
    >
      {children}
    </button>
  );
}
