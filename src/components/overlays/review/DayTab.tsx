import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../../db";
import {
  formatDayLabel,
  getWeekDates,
  isSameDay,
  isToday,
} from "../../../utils/date";
import { TimelineItem } from "./TimelineItem";
import { EmptyState } from "./EmptyState";

interface DayTabProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
}

export function DayTab({ selectedDate, onDateChange }: DayTabProps) {
  const dayItems = useLiveQuery(async () => {
    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);
    const startMs = startOfDay.getTime();
    const endMs = endOfDay.getTime();

    const tasks = await db.tasks
      .where("completedAt")
      .between(startMs, endMs, true, true)
      .toArray();

    const ideas = await db.ideas
      .where("createdAt")
      .between(startMs, endMs, true, true)
      .toArray();

    return [
      ...tasks.map((t) => ({
        id: t.id!,
        type: (t.size === "large" ? "task-large" : "task-small") as "task-small" | "task-large",
        content: t.content,
        timestamp: t.completedAt ?? t.createdAt,
        steps: t.steps,
        fishEarned: t.fishEarned,
        // 时长计算（per D-05/REVW-02）：优先用 estimatedMinutes，
        // 否则从 completedAt - createdAt 近似推算（转为分钟）
        durationMinutes: t.estimatedMinutes
          ?? (t.completedAt ? Math.round((t.completedAt - t.createdAt) / 60000) : undefined),
        photoData: t.photoData,
      })),
      ...ideas.map((i) => ({
        id: i.id!,
        type: "idea" as const,
        content: i.content,
        timestamp: i.createdAt,
        steps: undefined,
        fishEarned: undefined,
        // Idea 无时长概念，不传 durationMinutes
        durationMinutes: undefined,
        photoData: i.photoData,
      })),
    ].sort((a, b) => a.timestamp - b.timestamp); // 日视图按时间正序
  }, [selectedDate.toDateString()]); // 用 toDateString 避免 Date 对象引用变化

  const weekDates = getWeekDates(selectedDate);
  const weekLabels = ["日", "一", "二", "三", "四", "五", "六"];
  const monthCaption = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(selectedDate);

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
        <div>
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
              {formatDayLabel(selectedDate)}
            </h3>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-2">
          {weekDates.map((date, index) => {
            const selected = isSameDay(date, selectedDate);
            const isCurrentDay = isToday(date);
            return (
              <button
                key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`}
                type="button"
                onClick={() => onDateChange(new Date(date))}
                className="rounded-[20px] px-1 py-3 text-center"
                data-ui-interactive="true"
                style={{
                  background: selected
                    ? "linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(252,244,233,0.9) 100%)"
                    : "rgba(255,255,255,0.26)",
                  border: selected
                    ? "1px solid rgba(255, 189, 118, 0.35)"
                    : "1px solid rgba(129, 105, 77, 0.06)",
                  boxShadow: selected
                    ? "0 10px 24px rgba(255, 190, 120, 0.14)"
                    : "none",
                }}
              >
                <div
                  className="text-[11px] font-light"
                  style={{ color: "rgba(116, 98, 81, 0.62)" }}
                >
                  {weekLabels[index]}
                </div>
                <div
                  className="mt-2 text-base font-light"
                  style={{
                    color: selected
                      ? "var(--color-text-primary)"
                      : isCurrentDay
                        ? "rgba(206, 126, 53, 0.92)"
                        : "rgba(72, 58, 45, 0.86)",
                  }}
                >
                  {date.getDate()}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {dayItems === undefined ? null : dayItems.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="flex flex-col gap-3">
          {dayItems.map((item) => (
            <TimelineItem
              key={item.id}
              type={item.type}
              content={item.content}
              timestamp={item.timestamp}
              steps={item.steps}
              fishEarned={item.fishEarned}
              timeFormat="absolute"
              durationMinutes={item.durationMinutes}
              photoData={item.photoData}
            />
          ))}
        </div>
      )}
    </div>
  );
}
