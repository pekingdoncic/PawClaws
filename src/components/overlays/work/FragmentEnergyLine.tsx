interface FragmentEnergyLineProps {
  progress: number;
}

export function FragmentEnergyLine({ progress }: FragmentEnergyLineProps) {
  const clamped = Math.max(0, Math.min(progress, 1));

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
      <div
        style={{
          position: "absolute",
          bottom: 0,
          width: "100%",
          borderRadius: 2,
          background: "rgba(255, 188, 118, 0.96)",
          height: `${clamped * 100}%`,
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
    </div>
  );
}
