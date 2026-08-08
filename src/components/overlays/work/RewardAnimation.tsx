import { useEffect, useState } from "react";

/**
 * RewardAnimation — 小鱼干飘落动效（per D-12, Research Pattern 4）
 * 显示 2-3 个小鱼干从上方飘落 + 计数文字
 */

interface RewardAnimationProps {
  show: boolean;
  fishCount?: number;
  onComplete?: () => void;
}

// 小鱼干飘落粒子配置
const FISH_PARTICLES = [
  { delay: 0, left: "40%", rotate: -15 },
  { delay: 0.15, left: "55%", rotate: 10 },
  { delay: 0.3, left: "30%", rotate: -5 },
];

export function RewardAnimation({ show, fishCount = 1, onComplete }: RewardAnimationProps) {
  const [visible, setVisible] = useState(false);
  const [countVisible, setCountVisible] = useState(false);

  useEffect(() => {
    if (show) {
      setVisible(true);
      setCountVisible(false);
      // 计数文字延迟 200ms 出现
      const countTimer = setTimeout(() => setCountVisible(true), 200);
      // 动画 1200ms 后回调并隐藏
      const doneTimer = setTimeout(() => {
        setVisible(false);
        setCountVisible(false);
        onComplete?.();
      }, 1400);
      return () => {
        clearTimeout(countTimer);
        clearTimeout(doneTimer);
      };
    }
  }, [show, onComplete]);

  if (!visible && !countVisible) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      <style>{`
        @keyframes fishFall {
          0%   { opacity: 0; transform: translateY(-20px) rotate(-15deg); }
          20%  { opacity: 1; }
          80%  { opacity: 1; }
          100% { opacity: 0; transform: translateY(60px) rotate(15deg); }
        }
        @keyframes countFadeInOut {
          0%   { opacity: 0; transform: translateY(0); }
          20%  { opacity: 1; }
          70%  { opacity: 1; }
          100% { opacity: 0; transform: translateY(-16px); }
        }
      `}</style>

      {/* 小鱼干飘落粒子 */}
      {visible &&
        FISH_PARTICLES.map((p, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              top: "35%",
              left: p.left,
              fontSize: "1.4rem",
              animation: `fishFall 1.2s ease-in-out ${p.delay}s forwards`,
              willChange: "transform, opacity",
            }}
          >
            🐟
          </div>
        ))}

      {/* 小鱼干计数浮现 */}
      {countVisible && (
        <div
          style={{
            position: "absolute",
            top: "28%",
            left: "50%",
            transform: "translateX(-50%)",
            color: "var(--color-accent-warm)",
            fontSize: "0.9rem",
            fontWeight: 300,
            animation: "countFadeInOut 1.2s ease-in-out forwards",
            whiteSpace: "nowrap",
          }}
        >
          +{fishCount} 条小鱼干
        </div>
      )}
    </div>
  );
}
