import { useState } from "react";
import { OverlayBase } from "./OverlayBase";
import { TabBar, type TabType } from "./review/TabBar";
import { DayTab } from "./review/DayTab";
import { WeekTab } from "./review/WeekTab";
import { MonthTab } from "./review/MonthTab";

interface ReviewOverlayProps {
  isOpen: boolean;
}

/**
 * 回顾 Overlay Tab 容器（per REVW-01, D-01, D-03, D-04）
 * 日/周/月三个 Tab，默认显示日 Tab
 */
export function ReviewOverlay({ isOpen }: ReviewOverlayProps) {
  const [activeTab, setActiveTab] = useState<TabType>("week"); // 默认展示周 Tab
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  if (!isOpen) {
    return null;
  }

  // 日月联动：月 Tab 点击方块时跳转日 Tab（per D-11）
  const handleHeatmapDayClick = (date: Date) => {
    setSelectedDate(date);
    setActiveTab("day");
  };

  return (
    <OverlayBase isOpen={isOpen}>
      <div className="flex flex-col h-full pt-12">
        <div
          className="relative z-50 shrink-0"
          data-ui-interactive="true"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          style={{
            pointerEvents: "auto",
            isolation: "isolate",
          }}
        >
          <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
        </div>
        <div className="relative z-10 flex-1 overflow-y-auto p-6">
          {activeTab === "day" && (
            <DayTab selectedDate={selectedDate} onDateChange={setSelectedDate} />
          )}
          {activeTab === "week" && (
            <WeekTab onDayClick={handleHeatmapDayClick} />
          )}
          {activeTab === "month" && <MonthTab onDayClick={handleHeatmapDayClick} />}
        </div>
      </div>
    </OverlayBase>
  );
}

// 保留给未来 MonthTab 使用
export type { ReviewOverlayProps };
