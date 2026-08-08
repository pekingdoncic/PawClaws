import { useState, type MouseEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../../db/index";
import { formatMonthTitle } from "../../../utils/date";
import { HeatmapGrid } from "./HeatmapGrid";

/**
 * 月 Tab：GitHub 风格热力图展示每天活跃情况（per REVW-04, D-08, D-09, D-11）
 * 点击有活动的方块跳转日 Tab 查看详情
 */

interface MonthTabProps {
  onDayClick: (date: Date) => void;
}

export function MonthTab({ onDayClick }: MonthTabProps) {
  const now = new Date();

  // 用年月数值管理状态，避免 Date 对象引用问题（per Pitfall 4）
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const isCurrentMonth =
    year === now.getFullYear() && month === now.getMonth();

  const monthLabel = formatMonthTitle(new Date(year, month, 1));
  const monthCaption = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month, 1));

  function navigateMonth(offset: number) {
    let newMonth = month + offset;
    let newYear = year;
    if (newMonth < 0) {
      newMonth = 11;
      newYear--;
    }
    if (newMonth > 11) {
      newMonth = 0;
      newYear++;
    }
    setYear(newYear);
    setMonth(newMonth);
  }

  const handleNavigateMonth = (offset: number) => (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (offset > 0 && isCurrentMonth) return;
    navigateMonth(offset);
  };

  // Dexie 月数据聚合查询（per D-09 加权算法）
  const dayScores = useLiveQuery(async () => {
    const startMs = new Date(year, month, 1).getTime();
    const endMs = new Date(year, month + 1, 0, 23, 59, 59, 999).getTime();

    const tasks = await db.tasks
      .where("completedAt")
      .between(startMs, endMs, true, true)
      .toArray();

    const ideas = await db.ideas
      .where("createdAt")
      .between(startMs, endMs, true, true)
      .toArray();

    const scores = new Map<string, number>();

    // 任务加权：小任务 1 分，大任务 3 分（per D-09）
    tasks.forEach((t) => {
      if (!t.completedAt) return;
      const key = new Date(t.completedAt).toDateString();
      const score = t.size === "large" ? 3 : 1;
      scores.set(key, (scores.get(key) ?? 0) + score);
    });

    // Idea 1 分（per D-09）
    ideas.forEach((i) => {
      const key = new Date(i.createdAt).toDateString();
      scores.set(key, (scores.get(key) ?? 0) + 1);
    });

    return scores;
  }, [year, month]); // 用数值作依赖，避免 Date 对象引用变化

  // Loading 状态：dayScores 为 undefined 时不渲染
  if (dayScores === undefined) {
    return null;
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        className="rounded-[32px] px-5 py-5"
        style={{
          background: "rgba(255, 248, 239, 0.64)",
          border: "1px solid rgba(129, 105, 77, 0.08)",
          boxShadow: "0 16px 40px rgba(168, 145, 117, 0.08)",
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className="text-[11px] uppercase tracking-[0.24em]"
              style={{ color: "rgba(116, 98, 81, 0.56)" }}
            >
              {monthCaption}
            </p>
            <h3
              className="mt-2 text-[28px] font-light leading-none font-display"
              style={{ color: "var(--color-text-primary)" }}
            >
              {monthLabel}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNavigateMonth(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-full"
              data-ui-interactive="true"
              style={{
                background: "rgba(255,255,255,0.56)",
                color: "var(--color-text-secondary)",
                border: "1px solid rgba(129, 105, 77, 0.08)",
              }}
              aria-label="上个月"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleNavigateMonth(1)}
              disabled={isCurrentMonth}
              className="flex h-9 w-9 items-center justify-center rounded-full"
              data-ui-interactive="true"
              style={{
                background: "rgba(255,255,255,0.56)",
                color: "var(--color-text-secondary)",
                border: "1px solid rgba(129, 105, 77, 0.08)",
                opacity: isCurrentMonth ? 0.35 : 1,
                cursor: isCurrentMonth ? "default" : "pointer",
              }}
              aria-label="下个月"
              aria-disabled={isCurrentMonth}
            >
              ›
            </button>
          </div>
        </div>

        <div className="mt-5">
          <HeatmapGrid
            year={year}
            month={month}
            dayScores={dayScores}
            onDayClick={onDayClick}
          />
        </div>
      </div>

      <div className="flex items-center justify-center">
        <div className="flex items-center gap-3">
          <span
            className="text-[11px] uppercase tracking-[0.18em]"
            style={{ color: "rgba(116, 98, 81, 0.56)" }}
          >
            less
          </span>
          <div className="relative h-3 w-36 overflow-hidden rounded-full bg-[rgba(255,255,255,0.3)]">
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                height: "100%",
                width: "25%",
                background: "rgba(255, 243, 211, 0.95)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "25%",
                top: 0,
                height: "100%",
                width: "25%",
                background: "rgba(255, 218, 155, 0.98)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 0,
                height: "100%",
                width: "25%",
                background: "rgba(255, 190, 98, 0.98)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "75%",
                top: 0,
                height: "100%",
                width: "25%",
                background: "rgba(255, 149, 54, 0.98)",
              }}
            />
            <div
              style={{
                position: "absolute",
                right: -1,
                top: 0,
                width: 16,
                height: 12,
                clipPath: "polygon(0 0, 100% 50%, 0 100%)",
                background: "rgba(255, 144, 48, 0.98)",
              }}
            />
          </div>
          <span
            className="text-[11px] uppercase tracking-[0.18em]"
            style={{ color: "rgba(116, 98, 81, 0.56)" }}
          >
            more
          </span>
        </div>
      </div>
    </div>
  );
}
