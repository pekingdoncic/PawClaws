import { useRef, useState } from "react";

interface TextInputProps {
  onSubmit: (text: string) => void;
  isExpanded: boolean;
  onToggle: () => void;
}

/**
 * 文字输入 fallback（per D-02）
 * 收起时显示"或打字输入"小字，展开后显示 textarea + 发送按钮
 */
export function TextInput({ onSubmit, isExpanded, onToggle }: TextInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter（非 Shift+Enter）触发提交
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleToggle = () => {
    onToggle();
    // 展开后自动聚焦
    if (!isExpanded) {
      setTimeout(() => textareaRef.current?.focus(), 320);
    }
  };

  return (
    <div className="w-full">
      {/* 收起态：点击展开 */}
      {!isExpanded && (
        <button
          onClick={handleToggle}
          className="w-full text-center transition-opacity hover:opacity-80"
          style={{
            color: "var(--color-text-secondary)",
            fontSize: "0.75rem",
          }}
        >
          或打字输入
        </button>
      )}

      {/* 展开态：textarea + 发送按钮 */}
      <div
        style={{
          maxHeight: isExpanded ? "120px" : "0",
          overflow: "hidden",
          transition: "max-height 300ms cubic-bezier(0.4, 0, 0.2, 1)",
          opacity: isExpanded ? 1 : 0,
        }}
      >
        <div
          className="flex items-end gap-2 mt-2"
          style={{
            background: "rgba(255, 255, 255, 0.08)",
            borderRadius: 12,
            padding: "10px 12px",
          }}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            placeholder="输入你的想法..."
            className="flex-1 resize-none bg-transparent focus:outline-none font-light text-sm"
            style={{
              color: "var(--color-text-primary)",
              lineHeight: "1.5",
            }}
          />
          {/* 发送按钮 */}
          <button
            onClick={handleSubmit}
            disabled={!value.trim()}
            className="shrink-0 transition-opacity"
            style={{
              opacity: value.trim() ? 1 : 0.4,
              color: "var(--color-accent-warm)",
              cursor: value.trim() ? "pointer" : "default",
            }}
            aria-label="发送"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
