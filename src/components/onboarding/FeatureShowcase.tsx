import { useCallback, useEffect, useRef, useState } from "react";
import { featureShowcaseData } from "./onboardingData";

interface FeatureShowcaseProps {
  onComplete: () => void;
}

export function FeatureShowcase({ onComplete }: FeatureShowcaseProps) {
  const total = featureShowcaseData.length;
  const [currentIndex, setCurrentIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const isLast = currentIndex === total - 1;

  /* 监听滚动位置更新 currentIndex */
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const scrollLeft = el.scrollLeft;
    const slideWidth = el.clientWidth;
    const idx = Math.round(scrollLeft / slideWidth);
    setCurrentIndex(Math.min(idx, total - 1));
  }, [total]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{
        background:
          "linear-gradient(180deg, rgba(245, 236, 220, 0.14) 0%, rgba(236, 225, 208, 0.1) 100%)",
      }}
    >
      {/* 滑动区域 */}
      <div
        ref={containerRef}
        className="flex-1 flex overflow-x-auto"
        style={{
          scrollSnapType: "x mandatory",
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
        }}
      >
        {featureShowcaseData.map((slide, i) => (
          <div
            key={i}
            className="flex-shrink-0 flex flex-col items-center justify-center px-10"
            style={{
              width: "100%",
              scrollSnapAlign: "center",
            }}
          >
            <span className="text-6xl">{slide.icon}</span>
            <h2
              className="mt-8 text-xl font-light tracking-wide font-display"
              style={{ color: "var(--color-text-primary)" }}
            >
              {slide.title}
            </h2>
            <p
              className="mt-3 max-w-[280px] text-center text-sm font-light leading-6"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {slide.description}
            </p>
          </div>
        ))}
      </div>

      {/* 底部区域 */}
      <div className="flex flex-col items-center pb-16 pt-4 gap-5">
        {/* 页面指示器 */}
        <div className="flex items-center gap-2">
          {featureShowcaseData.map((_, i) => (
            <span
              key={i}
              className="rounded-full transition-all duration-300"
              style={{
                width: i === currentIndex ? 24 : 8,
                height: 8,
                background:
                  i === currentIndex
                    ? "var(--color-accent-warm)"
                    : "rgba(255,255,255,0.2)",
              }}
            />
          ))}
        </div>

        {/* 最后一页：开始使用 / 其他页：跳过 */}
        {isLast ? (
          <button
            type="button"
            onClick={onComplete}
            className="rounded-full px-10 py-3 text-sm font-light tracking-wider"
            style={{
              background: "var(--color-accent-warm)",
              color: "#12255f",
            }}
          >
            开始使用
          </button>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            className="text-xs font-light"
            style={{ color: "var(--color-text-secondary)" }}
          >
            跳过
          </button>
        )}
      </div>
    </div>
  );
}
