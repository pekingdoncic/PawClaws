import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../../db";
import { formatMonthTitle, getWeekDates, getWeekKey, getWeekLabel } from "../../../utils/date";
import { generateWeeklyDiary, isAIConfigured } from "../../../services/ai";
import { usePetStore } from "../../../store/petStore";
import { DiaryCard } from "./DiaryCard";

interface WeekDayCell {
  date: Date;
  label: string;
  dayNumber: number;
  score: number;
  taskCount: number;
  ideaCount: number;
}

interface WeekTabProps {
  onDayClick: (date: Date) => void;
}

function buildWeeklySummary(params: {
  weekLabel: string;
  taskCount: number;
  ideaCount: number;
  totalFish: number;
  busiestLabel?: string;
  latestLabel?: string;
}) {
  const { weekLabel, taskCount, ideaCount, totalFish, busiestLabel, latestLabel } = params;
  if (taskCount === 0 && ideaCount === 0) {
    return `${weekLabel} 还没有记录。先从一点点开始也没关系，我会陪着你。`;
  }

  const activityPart = [`${taskCount} 个任务`, `${ideaCount} 条灵感`].join("，");
  const focusPart = busiestLabel ? `我记得 ${busiestLabel} 最忙一点。` : "";
  const latestPart = latestLabel ? `最近一次是在 ${latestLabel}。` : "";

  return [
    `这周我们一起完成了 ${activityPart}，攒下了 ${totalFish} 条小鱼干。`,
    focusPart,
    latestPart,
    "慢慢来，能继续往前就很棒了。",
  ]
    .filter(Boolean)
    .join(" ");
}

export function WeekTab({ onDayClick }: WeekTabProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);

  const catStage = usePetStore((s) => s.catStage);
  const anchorDate = new Date();
  anchorDate.setDate(anchorDate.getDate() + weekOffset * 7);

  const currentWeekKey = getWeekKey(weekOffset);
  const currentWeekLabel = getWeekLabel(weekOffset);
  const monthCaption = formatMonthTitle(anchorDate);
  const weekDates = getWeekDates(anchorDate);
  const weekStart = new Date(weekDates[0]);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekDates[6]);
  weekEnd.setHours(23, 59, 59, 999);

  const persistDiary = async (payload: {
    weekKey: string;
    weekLabel: string;
    text: string;
    generatedAt: number;
  }) => {
    try {
      await db.diaries.put(payload);
    } catch (error) {
      console.warn("[WeekTab] 写入周记失败:", error);
    }
  };

  const diary = useLiveQuery(
    () => db.diaries.where("weekKey").equals(currentWeekKey).first(),
    [currentWeekKey]
  );

  const weekData = useLiveQuery(async () => {
    const [tasks, ideas] = await Promise.all([
      db.tasks.toArray(),
      db.ideas.toArray(),
    ]);

    const startMs = weekStart.getTime();
    const endMs = weekEnd.getTime();

    const finishedTasks = tasks.filter(
      (task) => task.status === "done" || task.status === "archived"
    );

    const weekTasks = finishedTasks.filter((t) => {
      const time = t.completedAt ?? t.createdAt;
      return time >= startMs && time <= endMs;
    });
    const weekIdeas = ideas.filter((i) => i.createdAt >= startMs && i.createdAt <= endMs);

    const dayCells: WeekDayCell[] = weekDates.map((date) => {
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);
      const dayStartMs = dayStart.getTime();
      const dayEndMs = dayEnd.getTime();

      const taskCount = weekTasks.filter((t) => {
        const time = t.completedAt ?? t.createdAt;
        return time >= dayStartMs && time <= dayEndMs;
      }).length;
      const ideaCount = weekIdeas.filter((i) => i.createdAt >= dayStartMs && i.createdAt <= dayEndMs).length;
      const score = taskCount * 2 + ideaCount;

      return {
        date,
        label: ["日", "一", "二", "三", "四", "五", "六"][date.getDay()],
        dayNumber: date.getDate(),
        score,
        taskCount,
        ideaCount,
      };
    });

    const busiestDay = [...dayCells].sort((a, b) => b.score - a.score)[0];
    const latestTask = [...weekTasks].sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt))[0];
    const latestIdea = [...weekIdeas].sort((a, b) => b.createdAt - a.createdAt)[0];
    const latestActivityAt = Math.max(
      latestTask ? (latestTask.completedAt ?? latestTask.createdAt) : 0,
      latestIdea ? latestIdea.createdAt : 0
    );

    const totalFish = weekTasks.reduce((sum, task) => sum + (task.fishEarned ?? 0), 0);
    const taskCount = weekTasks.length;
    const ideaCount = weekIdeas.length;

    return {
      taskCount,
      ideaCount,
      totalFish,
      dayCells,
      summary: buildWeeklySummary({
        weekLabel: currentWeekLabel,
        taskCount,
        ideaCount,
        totalFish,
        busiestLabel: busiestDay && busiestDay.score > 0 ? `${busiestDay.date.getMonth() + 1}月${busiestDay.dayNumber}日` : undefined,
        latestLabel: latestTask
          ? `${new Date(latestTask.completedAt ?? latestTask.createdAt).getMonth() + 1}月${new Date(latestTask.completedAt ?? latestTask.createdAt).getDate()}日`
          : latestIdea
            ? `${new Date(latestIdea.createdAt).getMonth() + 1}月${new Date(latestIdea.createdAt).getDate()}日`
            : undefined,
      }),
      latestActivityAt,
    };
  }, [weekOffset, currentWeekLabel, weekStart.getTime(), weekEnd.getTime(), anchorDate.toDateString()]);

  useEffect(() => {
    let cancelled = false;

    const weekKey = getWeekKey(0);
    const lsKey = `iflow_diary_week_${weekKey}`;
    const stored = localStorage.getItem(lsKey);
    if (!stored) return;

    window.setTimeout(() => {
      db.diaries
        .where("weekKey")
        .equals(weekKey)
        .count()
        .then((count) => {
          if (cancelled) return;
          if (count === 0) {
            return persistDiary({
              weekKey,
              weekLabel: getWeekLabel(0),
              text: stored,
              generatedAt: Date.now(),
            });
          }
          return undefined;
        })
        .finally(() => {
          if (!cancelled) {
            localStorage.removeItem(lsKey);
          }
        });
    }, 0);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isGenerating) {
      setGenerationProgress(0);
      return;
    }

    setGenerationProgress(12);
    const timer = window.setInterval(() => {
      setGenerationProgress((prev) => {
        if (prev >= 88) return prev;
        if (prev < 36) return prev + 8;
        if (prev < 60) return prev + 5;
        if (prev < 78) return prev + 3;
        return prev + 1;
      });
    }, 500);

    return () => {
      window.clearInterval(timer);
    };
  }, [isGenerating]);

  useEffect(() => {
    if (diary === undefined || weekData === undefined || isGenerating) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      void (async () => {
        const { taskCount, ideaCount, latestActivityAt, summary } = weekData;
        const shouldPersistDiary = taskCount > 0 || ideaCount > 0;
        const diaryIsFresh = !!diary && diary.generatedAt >= latestActivityAt;

        if (!shouldPersistDiary) {
          if (diary?.text !== summary) {
            await persistDiary({
              weekKey: currentWeekKey,
              weekLabel: currentWeekLabel,
              text: summary,
              generatedAt: Date.now(),
            });
          }
          return;
        }

        if (diaryIsFresh || cancelled) return;

        if (isAIConfigured()) {
          setIsGenerating(true);
          try {
            const result = await generateWeeklyDiary({
              completedTasksCount: taskCount,
              completedIdeasCount: ideaCount,
              totalFish: weekData.totalFish,
              catStage,
              taskSummaries: weekData.dayCells
                .filter((cell) => cell.score > 0)
                .map((cell) => `${cell.date.getMonth() + 1}月${cell.dayNumber}日：${cell.score}分`),
            });

            if (cancelled) return;

            setGenerationProgress(100);
            await persistDiary({
              weekKey: currentWeekKey,
              weekLabel: currentWeekLabel,
              text: result.text,
              generatedAt: latestActivityAt || Date.now(),
            });
          } catch (error) {
            console.warn("[WeekTab] 周记生成失败，改用本地摘要:", error);
            if (!cancelled) {
              setGenerationProgress(100);
              await persistDiary({
                weekKey: currentWeekKey,
                weekLabel: currentWeekLabel,
                text: summary,
                generatedAt: latestActivityAt || Date.now(),
              });
            }
          } finally {
            if (!cancelled) {
              setIsGenerating(false);
            }
          }
          return;
        }

        if (diary?.text !== summary && !cancelled) {
          await persistDiary({
            weekKey: currentWeekKey,
            weekLabel: currentWeekLabel,
            text: summary,
            generatedAt: latestActivityAt || Date.now(),
          });
        }
      })();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    diary,
    weekData,
    currentWeekKey,
    currentWeekLabel,
    catStage,
    isGenerating,
  ]);

  const navigateWeek = (offset: number) => {
    setWeekOffset((prev) => prev + offset);
  };

  const isCurrentWeek = weekOffset === 0;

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
              {currentWeekLabel}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateWeek(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-full"
              data-ui-interactive="true"
              style={{
                background: "rgba(255,255,255,0.56)",
                color: "var(--color-text-secondary)",
                border: "1px solid rgba(129, 105, 77, 0.08)",
              }}
              aria-label="上一周"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => navigateWeek(1)}
              className="flex h-9 w-9 items-center justify-center rounded-full"
              data-ui-interactive="true"
              style={{
                background: "rgba(255,255,255,0.56)",
                color: "var(--color-text-secondary)",
                border: "1px solid rgba(129, 105, 77, 0.08)",
                opacity: isCurrentWeek ? 0.35 : 1,
                cursor: isCurrentWeek ? "default" : "pointer",
              }}
              disabled={isCurrentWeek}
              aria-label="下一周"
              aria-disabled={isCurrentWeek}
            >
              ›
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-2">
          {weekData?.dayCells.map((cell) => {
            const selected = cell.score > 0;
            return (
              <button
                key={cell.date.toDateString()}
                type="button"
                data-ui-interactive="true"
                onClick={() => onDayClick(cell.date)}
                className="flex flex-col items-center justify-center rounded-[20px] px-1 py-3 text-center"
                style={{
                  minHeight: 86,
                  background: selected
                    ? `rgba(255, 190, 80, ${Math.min(0.25 + cell.score * 0.08, 0.72)})`
                    : "rgba(255, 255, 255, 0.18)",
                  border: `1px solid ${selected ? "rgba(255, 168, 60, 0.22)" : "rgba(129, 105, 77, 0.08)"}`,
                  color: "var(--color-text-primary)",
                }}
              >
                <span className="text-[11px] font-light opacity-70">{cell.label}</span>
                <span className="mt-1 text-base font-medium font-display">{cell.dayNumber}</span>
                <span className="mt-2 text-[10px] opacity-70">
                  {selected ? `${cell.taskCount + cell.ideaCount} 条` : "空"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {weekData === undefined ? null : isGenerating ? (
        <DiaryCard
          text=""
          weekLabel={currentWeekLabel}
          isGenerating
          progress={generationProgress}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <p className="px-1 text-xs tracking-[0.16em]" style={{ color: "var(--color-text-secondary)" }}>
            本周摘要
          </p>
          <DiaryCard
            text={diary?.text ?? weekData.summary}
            weekLabel={diary?.weekLabel ?? currentWeekLabel}
          />
        </div>
      )}
    </div>
  );
}
