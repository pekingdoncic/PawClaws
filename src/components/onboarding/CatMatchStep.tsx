import { useEffect, useState } from "react";
import {
  getArchetypeLabel,
  type CatArchetype,
} from "../../services/catProfile";
import { archetypeDescriptions } from "./onboardingData";
import { OnboardingCatPreview } from "./OnboardingCatPreview";

const ALL_ARCHETYPES: CatArchetype[] = [
  "quiet_guardian",
  "gentle_nudger",
  "warm_empath",
];

const CAT_NAMES: Record<CatArchetype, string> = {
  quiet_guardian: "月见",
  gentle_nudger: "泡芙",
  warm_empath: "棉花",
};

const CAT_EMOJI: Record<CatArchetype, string> = {
  quiet_guardian: "🌙",
  gentle_nudger: "🍮",
  warm_empath: "☁️",
};

interface CatMatchStepProps {
  /** 系统根据问卷推荐的 archetype */
  archetype: CatArchetype;
  /** 用户最终选择的 archetype，传给上层 */
  onSelect: (selected: CatArchetype) => void;
}

export function CatMatchStep({ archetype, onSelect }: CatMatchStepProps) {
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState<CatArchetype>(archetype);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const handleConfirm = () => {
    onSelect(selected);
  };

  return (
    <div
      className="absolute inset-0 flex flex-col items-center px-6 pt-16 pb-8"
      style={{
        background:
          "linear-gradient(180deg, rgba(245, 236, 220, 0.14) 0%, rgba(236, 225, 208, 0.1) 100%)",
        opacity: visible ? 1 : 0,
        transition: "opacity 600ms ease",
      }}
    >
      {/* 标题 */}
      <p
        className="text-xl font-light tracking-wide mb-2"
        style={{ color: "var(--color-text-primary)" }}
      >
        为你匹配了一只猫咪
      </p>
      <p
        className="text-xs font-light mb-8"
        style={{ color: "var(--color-text-secondary)" }}
      >
        也可以选择你更喜欢的
      </p>

      {/* 三只猫咪卡片 */}
      <div className="flex gap-4 w-full justify-center mb-6">
        {ALL_ARCHETYPES.map((at) => {
          const isRecommended = at === archetype;
          const isSelected = at === selected;

          return (
            <button
              key={at}
              type="button"
              onClick={() => setSelected(at)}
              className="flex flex-col items-center rounded-2xl p-3 transition-all duration-300 relative"
              style={{
                flex: "0 0 100px",
                background: isSelected
                  ? "rgba(255, 176, 96, 0.15)"
                  : "rgba(255, 255, 255, 0.06)",
                border: isSelected
                  ? "2px solid rgba(255, 176, 96, 0.6)"
                  : "2px solid rgba(255, 255, 255, 0.08)",
                transform: isSelected ? "scale(1.05)" : "scale(1)",
              }}
            >
              {/* 推荐标记 */}
              {isRecommended && (
                <span
                  className="absolute -top-2 left-1/2 -translate-x-1/2 text-[10px] font-light px-2 py-0.5 rounded-full whitespace-nowrap"
                  style={{
                    background: "rgba(255, 176, 96, 0.25)",
                    color: "var(--color-accent-warm)",
                    border: "1px solid rgba(255, 176, 96, 0.4)",
                  }}
                >
                  推荐
                </span>
              )}

              {/* 猫咪占位 */}
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mb-2 mt-1"
                style={{
                  background: isSelected
                    ? "rgba(255, 176, 96, 0.12)"
                    : "rgba(255, 255, 255, 0.04)",
                  fontSize: "2rem",
                }}
              >
                {CAT_EMOJI[at]}
              </div>

              {/* 猫咪名字 */}
              <span
                className="text-sm font-light"
                style={{
                  color: isSelected
                    ? "var(--color-accent-warm)"
                    : "var(--color-text-secondary)",
                }}
              >
                {CAT_NAMES[at]}
              </span>

              {/* 类型标签 */}
              <span
                className="text-[10px] font-light mt-1"
                style={{
                  color: isSelected
                    ? "rgba(255, 176, 96, 0.8)"
                    : "rgba(255, 255, 255, 0.3)",
                }}
              >
                {getArchetypeLabel(at)}
              </span>
            </button>
          );
        })}
      </div>

      {/* 选中猫咪的详细展示 */}
      <div
        className="flex flex-col items-center flex-1 justify-center"
        key={selected}
        style={{
          animation: "catMatchFadeIn 400ms ease forwards",
        }}
      >
        <OnboardingCatPreview archetype={selected} />

        <p
          className="mt-4 text-2xl font-light tracking-wide font-display"
          style={{ color: "var(--color-text-primary)" }}
        >
          {CAT_NAMES[selected]}
        </p>

        <span
          className="mt-2 inline-block rounded-full px-4 py-1.5 text-xs font-light tracking-wider"
          style={{
            background: "rgba(255,176,96,0.15)",
            color: "var(--color-accent-warm)",
            border: "1px solid rgba(255,176,96,0.3)",
          }}
        >
          {getArchetypeLabel(selected)}
        </span>

        <p
          className="mt-4 max-w-[260px] text-center text-sm font-light leading-7"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {archetypeDescriptions[selected]}
        </p>
      </div>

      {/* 确认按钮 */}
      <button
        type="button"
        onClick={handleConfirm}
        className="w-full rounded-full py-3 text-sm font-light tracking-wider transition-all duration-300"
        style={{
          background: "var(--color-accent-warm)",
          color: "#12255f",
        }}
      >
        就是你了！
      </button>

      <style>{`
        @keyframes catMatchFadeIn {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
