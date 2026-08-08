/**
 * 猫咪占位符组件，支持 6 种姿态 + 2 阶段成长（per D-07/D-12/D-13）
 * 设计师 Lottie 素材就位后直接替换内部实现，接口保持不变
 */

export type CatPose =
  | "idle"
  | "listening"
  | "thinking"
  | "happy"
  | "working"
  | "celebrating";

interface CatCharacterProps {
  onClick?: () => void;
  className?: string;
  pose?: CatPose;
  /** 猫咪成长阶段（per D-13），默认 kitten */
  stage?: "kitten" | "adult";
}

// adult 阶段体型变大 20%（per D-13，Research Pattern 7）
const stageSize = {
  kitten: { width: 160, height: 140 },
  adult: { width: 192, height: 168 },
};

export function CatCharacter({
  onClick,
  className = "",
  pose = "idle",
  stage = "kitten",
}: CatCharacterProps) {
  // 姿态对应的视觉变换
  const poseStyles: Record<CatPose, React.CSSProperties> = {
    idle: {
      transform: "scale(1)",
    },
    listening: {
      transform: "scale(1, 1.1)",
    },
    thinking: {
      transform: "rotate(-5deg)",
    },
    happy: {
      transform: "scale(1.05)",
    },
    working: {
      transform: "scale(0.9, 0.85)",
    },
    celebrating: {
      transform: "scale(1.08, 1.12)",
    },
  };

  // 姿态对应眼睛颜色
  const eyeColors: Record<CatPose, string> = {
    idle: "rgba(100, 180, 255, 0.7)",
    listening: "rgba(255, 176, 96, 0.8)",
    thinking: "rgba(180, 160, 255, 0.8)",
    happy: "rgba(100, 220, 180, 0.8)",
    working: "rgba(180, 200, 255, 0.5)",
    celebrating: "rgba(255, 220, 140, 0.9)",
  };

  // 姿态对应光晕颜色
  const glowColors: Record<CatPose, string> = {
    idle: "rgba(245, 223, 200, 0.3)",
    listening: "rgba(255, 176, 96, 0.4)",
    thinking: "rgba(180, 160, 255, 0.5)",
    happy: "rgba(100, 220, 180, 0.35)",
    working: "rgba(180, 200, 255, 0.2)",
    celebrating: "rgba(255, 200, 100, 0.5)",
  };

  const isClickable = !!onClick;
  const { width, height } = stageSize[stage];

  return (
    <div
      className={`relative ${isClickable ? "cursor-pointer" : ""} focus:outline-none transition-transform duration-300 ${className}`}
      style={poseStyles[pose]}
      onClick={onClick}
      role={isClickable ? "button" : undefined}
      aria-label={isClickable ? "猫咪 — 点击开始工作" : undefined}
      tabIndex={isClickable ? 0 : undefined}
    >
      <div
        className="rounded-full"
        style={{
          width,
          height,
          background: stage === "adult" ? "#e8c9a0" : "var(--color-cat-peach)",
          filter: "blur(12px)",
          opacity: 0.85,
          boxShadow: `0 0 30px ${glowColors[pose]}`,
          transition: "box-shadow 0.3s ease, width 0.5s ease, height 0.5s ease",
        }}
      />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 flex gap-6">
        <div
          className="w-3 h-3 rounded-full transition-colors duration-300"
          style={{ background: eyeColors[pose] }}
        />
        <div
          className="w-3 h-3 rounded-full transition-colors duration-300"
          style={{ background: eyeColors[pose] }}
        />
      </div>
    </div>
  );
}
