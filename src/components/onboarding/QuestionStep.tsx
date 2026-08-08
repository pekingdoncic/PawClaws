import { useState } from "react";
import type { QuestionConfig } from "./onboardingData";
import { mbtiDimensions } from "./onboardingData";

interface QuestionStepProps {
  question: QuestionConfig;
  value: string;
  onChange: (value: string) => void;
  stepIndex: number;
  totalSteps: number;
}

export function QuestionStep({
  question,
  value,
  onChange,
  stepIndex,
  totalSteps,
}: QuestionStepProps) {
  const isMbti = question.mbtiDimensions;
  const [dims, setDims] = useState<Record<number, string>>({});

  const handleDimSelect = (dimIndex: number, val: string) => {
    const newDims = { ...dims, [dimIndex]: val };
    setDims(newDims);
    // 四个维度都选完后自动组合并触发 onChange
    if (Object.keys(newDims).length === 4) {
      const mbti = [newDims[0], newDims[1], newDims[2], newDims[3]].join("");
      setTimeout(() => onChange(mbti), 400);
    }
  };

  const isCompact = question.compact;

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{
        background:
          "linear-gradient(180deg, rgba(245, 236, 220, 0.14) 0%, rgba(236, 225, 208, 0.1) 100%)",
      }}
    >
      {/* 进度指示器 */}
      <div className="flex items-center justify-center gap-2 pt-16 pb-6">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <span
            key={i}
            className="rounded-full transition-all duration-300"
            style={{
              width: i === stepIndex ? 24 : 8,
              height: 8,
              background:
                i === stepIndex
                  ? "var(--color-accent-warm)"
                  : "rgba(255,255,255,0.2)",
            }}
          />
        ))}
      </div>

      {/* 问题文字 */}
      <div className="px-8 pb-6">
        <h1
          className="text-2xl font-light tracking-wide font-display"
          style={{ color: "var(--color-text-primary)" }}
        >
          {question.title}
        </h1>
        <p
          className="mt-2 text-sm font-light"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {question.subtitle}
        </p>
      </div>

      {/* 选项区域 */}
      <div className="flex-1 overflow-y-auto px-6 pb-12">
        {isMbti ? (
          /* MBTI 四维度，每维度二选一，竖排 */
          <div className="flex flex-col gap-5">
            {mbtiDimensions.map((dim, dimIdx) => (
              <div key={dim.label}>
                <p
                  className="text-xs font-light mb-2 ml-1"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  {dim.label}
                </p>
                <div className="flex gap-3">
                  {dim.options.map((opt) => {
                    const active = dims[dimIdx] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleDimSelect(dimIdx, opt.value)}
                        className="flex-1 flex flex-col items-center gap-1 rounded-2xl px-3 py-4 transition-all duration-200"
                        style={{
                          background: active
                            ? "rgba(255,176,96,0.15)"
                            : "rgba(255,255,255,0.06)",
                          border: active
                            ? "2px solid rgba(255,176,96,0.5)"
                            : "2px solid rgba(255,255,255,0.08)",
                          color: active
                            ? "rgba(112, 71, 22, 0.94)"
                            : "var(--color-text-primary)",
                          transform: active ? "scale(1.03)" : "scale(1)",
                        }}
                      >
                        <span className="text-base font-light">{opt.label}</span>
                        <span
                          className="text-[11px] font-light"
                          style={{
                            color: active
                              ? "rgba(151, 97, 38, 0.88)"
                              : "var(--color-text-secondary)",
                          }}
                        >
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : isCompact ? (
          /* 紧凑网格（备用） */
          <div className="grid grid-cols-4 gap-2">
            {question.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange(opt.value)}
                className="rounded-xl px-2 py-2.5 text-sm font-light"
                style={{
                  background: value === opt.value ? "rgba(255,176,96,0.15)" : "rgba(255,255,255,0.06)",
                  border: value === opt.value ? "1px solid rgba(255,176,96,0.4)" : "1px solid rgba(255,255,255,0.08)",
                  color: value === opt.value ? "rgba(112, 71, 22, 0.94)" : "var(--color-text-primary)",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : (
          /* 普通 2 列网格 */
          <div className="grid grid-cols-2 gap-3">
            {question.options.map((opt) => {
              const active = value === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange(opt.value)}
                  className="flex items-center gap-3 rounded-2xl px-4 py-4 text-left transition-all duration-200"
                  style={{
                    background: active
                      ? "rgba(255,176,96,0.15)"
                      : "rgba(255,255,255,0.06)",
                    border: active
                      ? "1px solid rgba(255,176,96,0.4)"
                      : "1px solid rgba(255,255,255,0.08)",
                    color: active
                      ? "rgba(112, 71, 22, 0.94)"
                      : "var(--color-text-primary)",
                    transform: active ? "scale(1.02)" : "scale(1)",
                  }}
                >
                  <span className="text-lg">{opt.emoji}</span>
                  <span className="text-sm font-light">{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
