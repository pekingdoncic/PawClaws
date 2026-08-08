type TabType = "day" | "week" | "month";

interface TabBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const TAB_ITEMS: { key: TabType; label: string }[] = [
  { key: "day", label: "日" },
  { key: "week", label: "周" },
  { key: "month", label: "月" },
];

export function TabBar({ activeTab, onTabChange }: TabBarProps) {
  return (
    <div
      className="relative z-30 mx-6 mt-4 grid grid-cols-3 rounded-full p-1.5"
      data-ui-interactive="true"
      style={{
        background: "rgba(255, 248, 238, 0.82)",
        border: "1px solid rgba(129, 105, 77, 0.1)",
        boxShadow: "0 14px 30px rgba(167, 143, 112, 0.08)",
        pointerEvents: "auto",
        isolation: "isolate",
        touchAction: "manipulation",
      }}
    >
      {TAB_ITEMS.map(({ key, label }) => (
        <button
          type="button"
          key={key}
          className="relative z-10 flex h-12 min-w-0 w-full items-center justify-center rounded-full text-sm font-light"
          data-ui-interactive="true"
          aria-pressed={activeTab === key}
          onClick={(e) => {
            e.stopPropagation();
            onTabChange(key);
          }}
          style={{
            background:
              activeTab === key
                ? "linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(252,244,233,0.9) 100%)"
                : "transparent",
            color:
              activeTab === key
                ? "var(--color-text-primary)"
                : "var(--color-text-secondary)",
            boxShadow: activeTab === key ? "0 8px 20px rgba(255, 190, 120, 0.08)" : "none",
            transition: "none",
            pointerEvents: "auto",
            touchAction: "manipulation",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export type { TabType };
