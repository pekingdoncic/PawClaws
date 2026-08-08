import { useState } from "react";
import { createPortal } from "react-dom";
import { formatAbsoluteTime, formatDuration } from "../../../utils/date";

interface TimelineItemProps {
  type: "task-small" | "task-large" | "idea";
  content: string;
  timestamp: number; // completedAt or createdAt (Unix ms)
  steps?: string[]; // 大任务显示步骤数
  fishEarned?: number;
  timeFormat?: "relative" | "absolute"; // per D-05: 日 Tab 用绝对时间，默认相对
  durationMinutes?: number; // per D-05/REVW-02: 事项时长（分钟）
  photoData?: string; // Quick md9: base64 照片
}

/** 将 Unix ms 时间戳转为相对时间描述 */
function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "刚刚";
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffHour < 24) return `${diffHour}小时前`;
  if (diffDay < 7) return `${diffDay}天前`;

  const date = new Date(timestamp);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

const TYPE_CONFIG = {
  "task-small": {
    icon: "🧩",
    borderColor: "rgba(124, 207, 180, 0.6)",
    label: "碎片任务",
  },
  "task-large": {
    icon: "🫧",
    borderColor: "rgba(147, 130, 220, 0.6)",
    label: "专注任务",
  },
  idea: {
    icon: "✨",
    borderColor: "rgba(255, 210, 120, 0.6)",
    label: "灵感",
  },
} as const;

/**
 * 单条归档记录组件（per D-01, REV-02）
 * 三类记录通过颜色/图标区分：碎片任务（薄荷绿）、大任务（薰衣草紫）、灵感（暖黄）
 */
export function TimelineItem({
  type,
  content,
  timestamp,
  steps,
  fishEarned,
  timeFormat = "relative",
  durationMinutes,
  photoData,
}: TimelineItemProps) {
  const config = TYPE_CONFIG[type];
  const [showFullPhoto, setShowFullPhoto] = useState(false);

  return (
    <div
      className="rounded-xl p-4 border-l-4"
      style={{
        borderLeftColor: config.borderColor,
        background: "rgba(255, 248, 238, 0.56)",
        borderTop: "1px solid rgba(129, 105, 77, 0.08)",
        borderRight: "1px solid rgba(129, 105, 77, 0.08)",
        borderBottom: "1px solid rgba(129, 105, 77, 0.08)",
      }}
    >
      <div className="flex items-start gap-3">
        {/* 类型图标 */}
        <span className="text-lg leading-none mt-0.5 select-none">
          {config.icon}
        </span>

        {/* 内容区域 */}
        <div className="flex-1 min-w-0">
          <p
            className="text-sm font-light leading-relaxed"
            style={{ color: "var(--color-text-primary)" }}
          >
            {content}
          </p>

          {/* 大任务显示步骤数 */}
          {type === "task-large" && steps && steps.length > 0 && (
            <p
              className="text-xs mt-1"
              style={{ color: "var(--color-text-secondary)" }}
            >
              共 {steps.length} 个步骤
            </p>
          )}

          {/* 缩略图（有照片时展示） */}
          {photoData && (
            <div className="mt-2">
              <img
                src={photoData}
                alt="记录照片"
                onClick={() => setShowFullPhoto(true)}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 8,
                  objectFit: "cover",
                  cursor: "pointer",
                  border: "1px solid rgba(255,255,255,0.1)",
                  background: "rgba(255, 248, 238, 0.2)",
                }}
              />
            </div>
          )}

          {/* 底部：时间 + 时长 + 小鱼干 */}
          <div className="flex items-center gap-3 mt-2">
            <span
              className="text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {timeFormat === "absolute" ? formatAbsoluteTime(timestamp) : formatRelativeTime(timestamp)}
            </span>

            {durationMinutes != null && durationMinutes > 0 && (
              <span style={{ color: "var(--color-text-secondary)" }} className="text-xs">
                {formatDuration(durationMinutes)}
              </span>
            )}

            {fishEarned !== undefined && fishEarned > 0 && (
              <span
                className="text-xs"
                style={{ color: "var(--color-text-secondary)" }}
              >
                +{fishEarned} 🐟
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 全屏大图查看 overlay（portal 到 body 避免 overflow 裁剪） */}
      {showFullPhoto && photoData && createPortal(
        <div
          onClick={() => setShowFullPhoto(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          {/* 关闭按钮 */}
          <button
            onClick={() => setShowFullPhoto(false)}
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "none",
              background: "rgba(255,255,255,0.15)",
              color: "#fff",
              fontSize: "1.1rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 101,
            }}
            aria-label="关闭大图"
          >
            ✕
          </button>
          <img
            src={photoData}
            alt="大图查看"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "90vw",
              maxHeight: "80vh",
              objectFit: "contain",
              borderRadius: 8,
            }}
          />
        </div>,
        document.body,
      )}
    </div>
  );
}
