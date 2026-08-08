/**
 * GitHub 风格热力图方块组件（per D-08, D-09, D-10）
 * 使用 CSS Grid 7 列按周排列，暖色系色阶
 */

interface HeatmapGridProps {
  year: number;
  month: number; // 0-indexed（JS Date convention）
  dayScores: Map<string, number>; // key = date.toDateString(), value = 加权分数
  onDayClick: (date: Date) => void;
}

// 暖色色阶（5级，per D-10，与 Idea 橙色 #FFB060 一脉相承）
const SCORE_COLORS = [
  "rgba(110,95,78,0.10)",     // 0分：暖灰底（无活动）
  "rgba(255,220,130,0.42)",   // 1-2分：浅黄
  "rgba(255,190,80,0.58)",    // 3-5分：橙黄
  "rgba(255,160,40,0.74)",    // 6-9分：深橙
  "rgba(255,130,20,0.9)",     // 10+分：最深橙
];

function getScoreColor(score: number): string {
  if (score === 0) return SCORE_COLORS[0];
  if (score <= 2) return SCORE_COLORS[1];
  if (score <= 5) return SCORE_COLORS[2];
  if (score <= 9) return SCORE_COLORS[3];
  return SCORE_COLORS[4];
}

export function HeatmapGrid({ year, month, dayScores, onDayClick }: HeatmapGridProps) {
  const firstDayOffset = new Date(year, month, 1).getDay(); // 0=周日
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekLabels = ["日", "一", "二", "三", "四", "五", "六"];

  return (
    <div>
      {/* 星期标签行 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 8,
          marginBottom: 10,
        }}
      >
        {weekLabels.map((label) => (
          <div
            key={label}
            className="text-xs text-center"
            style={{ color: "rgba(116, 98, 81, 0.62)" }}
          >
            {label}
          </div>
        ))}
      </div>

      {/* 方块矩阵 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 8,
        }}
      >
        {/* 月第一天的星期偏移占位 */}
        {Array.from({ length: firstDayOffset }).map((_, i) => (
          <div key={`offset-${i}`} />
        ))}

        {/* 每天一个方块 */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const date = new Date(year, month, i + 1);
          const score = dayScores.get(date.toDateString()) ?? 0;
          return (
            <div
              key={i}
              title={`${date.getMonth() + 1}月${date.getDate()}日：${score > 0 ? `${score}分` : "无活动"}`}
              style={{
                aspectRatio: "1",
                borderRadius: 10,
                background: getScoreColor(score),
                border: score > 0
                  ? "1px solid rgba(255,255,255,0.24)"
                  : "1px solid rgba(129, 105, 77, 0.04)",
                boxShadow: score > 0
                  ? "0 8px 18px rgba(255, 188, 110, 0.1)"
                  : "none",
                cursor: score > 0 ? "pointer" : "default",
                transition: "transform 180ms ease, box-shadow 180ms ease",
              }}
              onClick={() => score > 0 && onDayClick(date)}
            />
          );
        })}
      </div>
    </div>
  );
}
