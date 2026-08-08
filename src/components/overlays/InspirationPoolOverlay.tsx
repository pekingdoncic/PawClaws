import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "../../db";
import { OverlayBase } from "./OverlayBase";

interface InspirationPoolOverlayProps {
  isOpen: boolean;
}

function bubbleBackground(type: "idea" | "task", size?: "small" | "large"): string {
  if (type === "idea") {
    return "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.96) 0%, rgba(255,241,252,0.92) 16%, rgba(247,219,255,0.7) 34%, rgba(191,223,255,0.62) 52%, rgba(255,197,222,0.52) 72%, rgba(255,255,255,0.18) 100%)";
  }

  if (size === "large") {
    return "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.94) 0%, rgba(242,236,255,0.92) 20%, rgba(210,188,255,0.76) 42%, rgba(184,160,232,0.7) 62%, rgba(222,214,255,0.22) 100%)";
  }

  return "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.94) 0%, rgba(255,238,246,0.92) 20%, rgba(247,192,221,0.76) 42%, rgba(240,160,192,0.7) 62%, rgba(255,222,235,0.22) 100%)";
}

function bubbleBorder(type: "idea" | "task", size?: "small" | "large"): string {
  if (type === "idea") return "1px solid rgba(255,255,255,0.74)";
  if (size === "large") return "1px solid rgba(224, 210, 255, 0.85)";
  return "1px solid rgba(255, 219, 233, 0.85)";
}

function bubbleShadow(type: "idea" | "task", size?: "small" | "large"): string {
  if (type === "idea") {
    return "0 0 0 3px rgba(255,255,255,0.12), 0 10px 22px rgba(166, 188, 232, 0.18), inset 0 1px 10px rgba(255,255,255,0.45)";
  }

  if (size === "large") {
    return "0 0 0 2px rgba(238, 233, 255, 0.22), 0 8px 18px rgba(154, 135, 205, 0.16), inset 0 1px 8px rgba(255,255,255,0.35)";
  }

  return "0 0 0 2px rgba(255, 237, 244, 0.2), 0 8px 18px rgba(214, 136, 171, 0.14), inset 0 1px 8px rgba(255,255,255,0.35)";
}

// 碰撞偏移算法（per D-07, Claude's Discretion: 简单网格偏移）
interface DotData {
  id: string;
  type: "idea" | "task";
  size?: "small" | "large";
  importance: number;
  urgency: number;
  label: string;
  content: string;
  createdAt: number;
}

// 基于 id 的稳定伪随机
function hashNum(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return h;
}

// 碰撞检测包围盒（含文字区域）
const BOX_W = 14; // % 宽度
const BOX_H = 8;  // % 高度

function applyCollisionOffset(dots: DotData[]): (DotData & { x: number; y: number })[] {
  const placed: { x: number; y: number }[] = [];

  // 螺旋式偏移：多层、多方向，保证总能找到空位
  const offsets: [number, number][] = [];
  for (let ring = 1; ring <= 5; ring++) {
    const d = ring * 7;
    offsets.push([d, 0], [-d, 0], [0, d], [0, -d]);
    offsets.push([d, d * 0.6], [-d, d * 0.6], [d, -d * 0.6], [-d, -d * 0.6]);
  }

  return dots.map((dot) => {
    const h = hashNum(dot.id);
    // ±6% 随机抖动，让相近值散开
    const jx = ((h & 0xff) / 255) * 12 - 6;
    const jy = (((h >> 8) & 0xff) / 255) * 12 - 6;

    const clamp = (v: number) => Math.max(4, Math.min(96, v));
    let x = clamp(dot.urgency * 80 + 10 + jx);
    let y = clamp(dot.importance * 80 + 10 + jy);

    // 尝试找无碰撞位置
    const collides = (tx: number, ty: number) =>
      placed.some((p) => Math.abs(p.x - tx) < BOX_W && Math.abs(p.y - ty) < BOX_H);

    if (collides(x, y)) {
      for (const [ox, oy] of offsets) {
        const nx = clamp(x + ox);
        const ny = clamp(y + oy);
        if (!collides(nx, ny)) { x = nx; y = ny; break; }
      }
    }

    placed.push({ x, y });
    return { ...dot, x, y };
  });
}

export function InspirationPoolOverlay({ isOpen }: InspirationPoolOverlayProps) {
  const [selectedDotId, setSelectedDotId] = useState<string | null>(null);
  const ideas = useLiveQuery(() => db.ideas.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.where("status").notEqual("done").toArray(), []) ?? [];
  const sortedIdeas = [...ideas].sort((a, b) => a.createdAt - b.createdAt);
  const sortedLargeTasks = [...tasks]
    .filter((task) => task.size === "large")
    .sort((a, b) => a.createdAt - b.createdAt);
  const sortedSmallTasks = [...tasks]
    .filter((task) => task.size === "small")
    .sort((a, b) => a.createdAt - b.createdAt);

  const dots: DotData[] = [
    ...sortedIdeas.map((idea, index) => ({
      id: `idea-${idea.id}`,
      type: "idea" as const,
      size: undefined,
      importance: idea.importance ?? 0.5,
      urgency: idea.urgency ?? 0.5,
      label: String(index + 1),
      content: idea.content,
      createdAt: idea.createdAt,
    })),
    ...sortedLargeTasks.map((task, index) => ({
      id: `task-${task.id}`,
      type: "task" as const,
      size: "large" as const,
      importance: task.importance ?? 0.5,
      urgency: task.urgency ?? 0.5,
      label: String(index + 1),
      content: task.content,
      createdAt: task.createdAt,
    })),
    ...sortedSmallTasks.map((task, index) => ({
      id: `task-${task.id}`,
      type: "task" as const,
      size: "small" as const,
      importance: task.importance ?? 0.5,
      urgency: task.urgency ?? 0.5,
      label: String(index + 1),
      content: task.content,
      createdAt: task.createdAt,
    })),
  ];

  const positioned = applyCollisionOffset(dots);
  const selectedDot = positioned.find((dot) => dot.id === selectedDotId) ?? null;

  return (
    <OverlayBase isOpen={isOpen}>
      <div className="relative flex flex-col h-full px-6 pt-8 pb-6 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `
              radial-gradient(circle at 16% 14%, rgba(186, 218, 255, 0.34) 0%, transparent 26%),
              radial-gradient(circle at 82% 18%, rgba(255, 215, 236, 0.36) 0%, transparent 28%),
              radial-gradient(circle at 66% 72%, rgba(255, 233, 188, 0.32) 0%, transparent 28%),
              radial-gradient(circle at 34% 82%, rgba(218, 201, 255, 0.24) 0%, transparent 24%),
              linear-gradient(145deg, rgba(245, 240, 231, 0.22) 0%, rgba(255, 255, 255, 0.12) 42%, rgba(244, 225, 239, 0.22) 100%)
            `,
            filter: "blur(3px)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(118deg, transparent 10%, rgba(255,255,255,0.22) 26%, transparent 44%, rgba(255,255,255,0.18) 60%, transparent 78%)",
            opacity: 0.78,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 22% 24%, rgba(255,255,255,0.3) 0%, transparent 12%), radial-gradient(circle at 74% 34%, rgba(255,255,255,0.26) 0%, transparent 10%), radial-gradient(circle at 58% 78%, rgba(255,255,255,0.2) 0%, transparent 9%)",
            filter: "blur(8px)",
            opacity: 0.75,
          }}
        />
        {/* 标题 */}
        <h2
          className="relative text-lg font-light text-center mb-4 font-display"
          style={{ color: "var(--color-text-primary)" }}
        >
          灵感池
        </h2>

        {/* 四象限容器 */}
        <div className="relative h-[54%] min-h-[360px] rounded-[28px] border overflow-hidden"
          style={{
            background: "rgba(255, 250, 243, 0.28)",
            borderColor: "rgba(154, 122, 96, 0.12)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.38), 0 18px 40px rgba(183, 155, 132, 0.08)",
            backdropFilter: "blur(16px)",
          }}
          onClick={() => setSelectedDotId(null)}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at 24% 28%, rgba(187, 220, 255, 0.28) 0%, transparent 24%), radial-gradient(circle at 72% 26%, rgba(255, 214, 234, 0.26) 0%, transparent 24%), radial-gradient(circle at 66% 74%, rgba(255, 240, 203, 0.26) 0%, transparent 26%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(132deg, transparent 16%, rgba(255,255,255,0.16) 30%, transparent 44%, rgba(255,255,255,0.1) 58%, transparent 74%)",
              opacity: 0.8,
            }}
          />
          {/* Y 轴（重要度）— 垂直线居中 per D-03 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "5%",
              bottom: "5%",
              width: 1,
              background: "rgba(230, 158, 176, 0.42)",
            }}
          />
          {/* X 轴（紧急度）— 水平线居中 per D-03 */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "5%",
              right: "5%",
              height: 1,
              background: "rgba(230, 158, 176, 0.42)",
            }}
          />

          {/* 象限标签（Claude's Discretion — 简洁猫咪口吻） */}
          <span
            className="absolute text-xs font-light"
            style={{ top: "2%", left: "50%", transform: "translateX(-50%)", color: "rgba(189, 111, 133, 0.72)" }}
          >
            重要
          </span>
          <span
            className="absolute text-xs font-light"
            style={{ bottom: "1%", left: "50%", transform: "translateX(-50%)", color: "rgba(189, 111, 133, 0.72)" }}
          >
            不重要
          </span>
          <span
            className="absolute text-xs font-light"
            style={{ top: "50%", right: "1%", transform: "translateY(-50%)", color: "rgba(189, 111, 133, 0.72)" }}
          >
            紧急
          </span>
          <span
            className="absolute text-xs font-light"
            style={{ top: "50%", left: "1%", transform: "translateY(-50%)", color: "rgba(189, 111, 133, 0.72)" }}
          >
            不紧急
          </span>

          {/* 圆点散布 per D-04 */}
          {positioned.map((dot) => (
            <button
              type="button"
              key={dot.id}
              data-ui-interactive="true"
              aria-label={dot.content}
              style={{
                position: "absolute",
                left: `${dot.x}%`,
                bottom: `${dot.y}%`,
                transform: "translate(-50%, 0)",
                background: "transparent",
                border: "none",
                padding: 0,
                cursor: "pointer",
              }}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedDotId((current) => (current === dot.id ? null : dot.id));
              }}
            >
              {/* 圆点（Claude's Discretion: 10px 直径） */}
              <div
                style={{
                  width: dot.type === "idea" ? 24 : dot.size === "large" ? 16 : 15,
                  height: dot.type === "idea" ? 24 : dot.size === "large" ? 16 : 15,
                  borderRadius: "50%",
                  background: bubbleBackground(dot.type, dot.size),
                  border: bubbleBorder(dot.type, dot.size),
                  boxShadow: bubbleShadow(dot.type, dot.size),
                  position: "relative",
                }}
              >
                {
                  <>
                    <span
                      style={{
                        position: "absolute",
                        inset: dot.type === "idea" ? 3 : 2.5,
                        borderRadius: "50%",
                        border: "1px solid rgba(255,255,255,0.34)",
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        width: dot.type === "idea" ? 6 : 4.5,
                        height: dot.type === "idea" ? 6 : 4.5,
                        top: dot.type === "idea" ? 3 : 2,
                        left: dot.type === "idea" ? 5 : 3,
                        borderRadius: "50%",
                        background: "rgba(255,255,255,0.75)",
                        filter: "blur(0.2px)",
                      }}
                    />
                  </>
                }
              </div>
              {/* shortLabel 精简文字 per D-06（Claude's Discretion: 9px 字号） */}
              <p
                style={{
                  fontSize: 11,
                  color: "rgba(48, 38, 31, 0.82)",
                  marginTop: 4,
                  whiteSpace: "nowrap",
                  textAlign: "center",
                  textShadow: "0 1px 0 rgba(255,255,255,0.35)",
                  opacity: 0,
                  height: 0,
                  overflow: "hidden",
                }}
              >
                {dot.label}
              </p>
            </button>
          ))}

          {selectedDot && (
            <div
              className="pointer-events-none absolute z-20 max-w-[46vw]"
              style={{
                left: `min(calc(${selectedDot.x}% + 18px), calc(100% - 18px))`,
                bottom: `min(calc(${selectedDot.y}% + 18px), calc(100% - 30px))`,
                transform:
                  selectedDot.x > 68
                    ? "translate(calc(-100% - 22px), 0)"
                    : "translate(0, 0)",
                transition: "transform 180ms ease, opacity 180ms ease",
              }}
            >
              <div
                className="rounded-[18px] px-3 py-2.5"
                style={{
                  background: "rgba(255, 250, 244, 0.72)",
                  border: "1px solid rgba(154, 122, 96, 0.12)",
                  boxShadow: "0 12px 22px rgba(153, 126, 103, 0.1)",
                  backdropFilter: "blur(16px)",
                }}
              >
                <p
                  className="text-xs font-light leading-5"
                  style={{
                    color: "rgba(72, 58, 45, 0.82)",
                    letterSpacing: "0.01em",
                  }}
                >
                  {selectedDot.content}
                </p>
              </div>
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: selectedDot.x > 68 ? "auto" : 12,
                  right: selectedDot.x > 68 ? 12 : "auto",
                  bottom: -6,
                  width: 12,
                  height: 12,
                  borderRadius: 4,
                  background: "rgba(255, 250, 244, 0.72)",
                  borderRight: "1px solid rgba(154, 122, 96, 0.1)",
                  borderBottom: "1px solid rgba(154, 122, 96, 0.1)",
                  transform: "rotate(45deg)",
                  backdropFilter: "blur(16px)",
                }}
              />
            </div>
          )}

          {/* 空状态 */}
          {positioned.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p
                className="text-sm font-light"
                style={{ color: "rgba(76, 61, 48, 0.72)" }}
              >
                还没有灵感呢，去说点什么吧~
              </p>
            </div>
          )}
        </div>

        {/* 图例 */}
        <div className="relative flex justify-center gap-4 mt-4">
          <div className="flex items-center gap-1">
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: bubbleBackground("idea"),
                border: bubbleBorder("idea"),
                boxShadow: bubbleShadow("idea"),
              }}
            />
            <span className="text-xs font-light" style={{ color: "rgba(72, 58, 45, 0.82)" }}>✨ 灵感</span>
          </div>
          <div className="flex items-center gap-1">
            <div style={{ width: 13, height: 13, borderRadius: "50%", background: bubbleBackground("task", "large"), border: bubbleBorder("task", "large"), boxShadow: bubbleShadow("task", "large") }} />
            <span className="text-xs font-light" style={{ color: "rgba(72, 58, 45, 0.82)" }}>🫧 专注</span>
          </div>
          <div className="flex items-center gap-1">
            <div style={{ width: 13, height: 13, borderRadius: "50%", background: bubbleBackground("task", "small"), border: bubbleBorder("task", "small"), boxShadow: bubbleShadow("task", "small") }} />
            <span className="text-xs font-light" style={{ color: "rgba(72, 58, 45, 0.82)" }}>🧩 碎片</span>
          </div>
        </div>
      </div>
    </OverlayBase>
  );
}
