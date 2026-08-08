/** 获取指定偏移周的 weekKey（0=本周，-1=上周），格式 "2026-14" */
export function getWeekKey(offset: number = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + offset * 7);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(
    ((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
  );
  return `${now.getFullYear()}-${weekNum}`;
}

/** 获取指定偏移周的可读标签，例如 "2026年第14周" */
export function getWeekLabel(offset: number = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + offset * 7);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(
    ((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
  );
  return `${now.getFullYear()}年第${weekNum}周`;
}

/** 将 Unix ms 时间戳转为 HH:MM 格式（日 Tab 绝对时间） */
export function formatAbsoluteTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/** 格式化日期为"4月5日 周六"格式（日 Tab 标题） */
export function formatDayLabel(date: Date): string {
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekdays[date.getDay()]}`;
}

/** 判断日期是否为今天 */
export function isToday(date: Date): boolean {
  const today = new Date();
  return date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate();
}

/** 格式化时长（分钟）为可读字符串，如 "23分钟"、"1小时12分钟"（per D-05, REVW-02） */
export function formatDuration(minutes: number): string {
  if (minutes < 1) return "<1分钟";
  if (minutes < 60) return `${Math.round(minutes)}分钟`;
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`;
}

/** 判断两个日期是否是同一天 */
export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

/** 获取某个日期所在周的 7 天（周日开始） */
export function getWeekDates(baseDate: Date): Date[] {
  const anchor = new Date(baseDate);
  const start = new Date(anchor);
  start.setDate(anchor.getDate() - anchor.getDay());
  return Array.from({ length: 7 }, (_, index) => {
    const next = new Date(start);
    next.setDate(start.getDate() + index);
    return next;
  });
}

/** 格式化为 "2026年4月" */
export function formatMonthTitle(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}
