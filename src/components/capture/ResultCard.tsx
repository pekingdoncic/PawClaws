import { useEffect, useState } from "react";

interface ResultCardProps {
  classification: "idea" | "task";
  content: string;
  catMessage: string;
  size?: "small" | "large";
  onConfirm: () => void;
  onToggleType: () => void;
  onEditContent: (content: string) => void;
}

/**
 * AI 分类结果卡片（per D-05, D-08）
 * Idea 橙色边框 / Task 薰衣草色边框
 */
const SIZE_LABELS: Record<string, string> = {
  small: "碎片任务",
  large: "专注任务",
};

export function ResultCard({
  classification,
  content,
  catMessage,
  size,
  onConfirm,
  onToggleType,
  onEditContent,
}: ResultCardProps) {
  const isIdea = classification === "idea";
  const [editedContent, setEditedContent] = useState(content);

  // D-08: Idea 用 #FFB060 橙色，Task 用 #B8A0E8 薰衣草色
  const accentColor = isIdea ? "#FFB060" : "#B8A0E8";
  const tagBg = isIdea ? "rgba(255, 176, 96, 0.2)" : "rgba(184, 160, 232, 0.2)";
  const tagLabel = isIdea ? "Idea" : (size ? SIZE_LABELS[size] : "Task");
  const toggleLabel = isIdea ? "这是 Task" : "这是 Idea";

  useEffect(() => {
    setEditedContent(content);
  }, [content]);

  const commitEditedContent = () => {
    const trimmed = editedContent.trim();
    if (!trimmed) return;
    if (trimmed !== content) {
      onEditContent(trimmed);
    }
  };

  return (
    <div className="w-full flex flex-col gap-3">
      {/* 猫咪口吻文案 */}
      <p
        className="text-sm font-light text-center"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {catMessage}
      </p>

      {/* 内容卡片 */}
      <div
        className="relative rounded-xl p-4"
        style={{
          background: "rgba(255, 248, 238, 0.72)",
          border: "1px solid rgba(129, 105, 77, 0.1)",
          borderLeft: `3px solid ${accentColor}`,
        }}
      >
        {/* 右上角类型标签 */}
        <div
          className="absolute top-3 right-3 text-xs font-light px-2 py-0.5 rounded-full"
          style={{
            color: accentColor,
            background: tagBg,
          }}
        >
          {tagLabel}
        </div>

        {/* 内容文字 */}
        <p
          className="text-base font-light pr-12 font-display"
          style={{ color: "var(--color-text-primary)" }}
        >
          {editedContent}
        </p>
      </div>

      <div
        className="rounded-xl px-4 py-3"
        style={{
          background: "rgba(255, 248, 238, 0.82)",
          border: "1px solid rgba(129, 105, 77, 0.1)",
        }}
      >
        <p
          className="mb-2 text-xs font-light"
          style={{ color: "var(--color-text-secondary)" }}
        >
          修改文字
        </p>
        <textarea
          value={editedContent}
          onChange={(e) => setEditedContent(e.target.value)}
          rows={2}
          data-ui-interactive="true"
          className="w-full resize-none bg-transparent focus:outline-none text-base font-light font-display"
          style={{
            color: "var(--color-text-primary)",
            lineHeight: "1.6",
            minHeight: 72,
            pointerEvents: "auto",
          }}
        />
      </div>

      {/* 操作按钮区 */}
      <div className="flex flex-col gap-2">
        {/* 主按钮：收下 */}
        <button
          onClick={() => {
            commitEditedContent();
            onConfirm();
          }}
          disabled={!editedContent.trim()}
          className="w-full py-3 rounded-xl font-light transition-colors"
          style={{
            background: editedContent.trim() ? "rgba(255, 248, 238, 0.82)" : "rgba(255, 248, 238, 0.46)",
            color: "var(--color-text-primary)",
            border: "1px solid rgba(129, 105, 77, 0.12)",
            opacity: editedContent.trim() ? 1 : 0.6,
          }}
          onMouseEnter={(e) => {
            if (!editedContent.trim()) return;
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 248, 238, 0.94)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = editedContent.trim()
              ? "rgba(255, 248, 238, 0.82)"
              : "rgba(255, 248, 238, 0.46)";
          }}
        >
          收下
        </button>

        {/* 次要按钮：切换分类 */}
        <button
          onClick={() => {
            commitEditedContent();
            onToggleType();
          }}
          disabled={!editedContent.trim()}
          className="w-full text-sm font-light text-center py-3 select-none rounded-xl transition-colors cursor-pointer"
          style={{
            color: "var(--color-text-secondary)",
            background: editedContent.trim() ? "rgba(255, 244, 233, 0.68)" : "rgba(255, 244, 233, 0.42)",
            border: "1px solid rgba(129, 105, 77, 0.1)",
            minHeight: 44,
            opacity: editedContent.trim() ? 1 : 0.6,
          }}
          onMouseEnter={(e) => {
            if (!editedContent.trim()) return;
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(255, 244, 233, 0.82)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = editedContent.trim()
              ? "rgba(255, 244, 233, 0.68)"
              : "rgba(255, 244, 233, 0.42)";
          }}
        >
          {toggleLabel}
        </button>
      </div>
    </div>
  );
}
