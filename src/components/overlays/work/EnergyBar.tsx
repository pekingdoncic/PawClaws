/**
 * EnergyBar — 左侧纵向能量条（per D-05/D-06/D-08）
 * 轨道宽 4px，绝对定位于左侧 16px，步骤节点圆点可视反馈
 */

interface EnergyBarProps {
  totalSteps: number;
  completedSteps: number[];
  progress: number; // 0-1
  currentStep?: number;
}

export function EnergyBar({
  totalSteps,
  completedSteps,
  progress,
  currentStep = 0,
}: EnergyBarProps) {
  return (
    <div
      style={{
        position: "absolute",
        left: 16,
        top: "15%",
        bottom: "15%",
        width: 4,
        borderRadius: 2,
        background: "rgba(255, 255, 255, 0.14)",
        overflow: "visible",
      }}
    >
      {/* 填充条 — progress 驱动高度，时间驱动缓慢增长 */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          width: "100%",
          borderRadius: 2,
          background: "rgba(255, 188, 118, 0.96)",
          height: `${progress * 100}%`,
          transition: "height 1s linear",
          boxShadow: "0 0 10px rgba(255, 209, 160, 0.38)",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: -3,
            left: "50%",
            transform: "translateX(-50%)",
            width: 20,
            height: 6,
            borderRadius: 999,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.98) 50%, rgba(255,255,255,0.15) 100%)",
            boxShadow: "0 0 14px rgba(255,255,255,0.72)",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: -8,
            left: "50%",
            transform: "translateX(-50%)",
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.98)",
            boxShadow:
              "0 0 0 4px rgba(255,255,255,0.18), 0 0 18px rgba(255,255,255,0.85)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: "20%",
            background:
              "linear-gradient(to top, rgba(255,255,255,0) 0%, rgba(255, 240, 223, 0.46) 52%, rgba(255,255,255,0.08) 100%)",
            filter: "blur(1px)",
            opacity: 0.55,
          }}
        />
      </div>

      {/* 步骤节点圆点，绝对定位于轨道上 */}
      {Array.from({ length: totalSteps }, (_, i) => {
        const isDone = completedSteps.includes(i);
        const isCurrent = i === currentStep && !isDone;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              bottom: `${((i + 1) / totalSteps) * 100}%`,
              left: "50%",
              transform: `translateX(-50%) ${isDone ? "scale(1.3)" : isCurrent ? "scale(1.35)" : "scale(1)"}`,
              width: isCurrent ? 11 : 8,
              height: isCurrent ? 11 : 8,
              borderRadius: "50%",
              background: isDone
                ? "rgba(255, 187, 111, 0.98)"
                : isCurrent
                  ? "rgba(255, 255, 255, 0.98)"
                  : "rgba(255, 255, 255, 0.52)",
              boxShadow: isCurrent
                ? "0 0 0 4px rgba(255,255,255,0.18), 0 0 16px rgba(255,255,255,0.7)"
                : "none",
              transition: "all 0.3s ease",
              animation: isDone ? "nodeReach 0.6s ease-out" : "none",
            }}
          />
        );
      })}

      <style>{`
        @keyframes nodeReach {
          0% { transform: translateX(-50%) scale(1); }
          50% { transform: translateX(-50%) scale(1.8); }
          100% { transform: translateX(-50%) scale(1.3); }
        }
      `}</style>
    </div>
  );
}
