import { useEffect, useRef, useState } from "react";
import { useSceneInputStore } from "../../store/sceneInputStore";

interface VirtualStickProps {
  side: "left" | "right";
  label: string;
}

function VirtualStick({ side, label }: VirtualStickProps) {
  const [pressed, setPressed] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const activePointerIdRef = useRef<number | null>(null);
  const setCatStick = useSceneInputStore((s) => s.setCatStick);
  const setCameraStick = useSceneInputStore((s) => s.setCameraStick);
  const resetCatStick = useSceneInputStore((s) => s.resetCatStick);
  const resetCameraStick = useSceneInputStore((s) => s.resetCameraStick);

  useEffect(() => {
    if (!pressed) {
      setOffset({ x: 0, y: 0 });
      if (side === "left") {
        resetCatStick();
      } else {
        resetCameraStick();
      }
    }
  }, [pressed, resetCameraStick, resetCatStick, side]);

  const updateOffset = (clientX: number, clientY: number, rect: DOMRect) => {
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const rawX = clientX - centerX;
    const rawY = clientY - centerY;
    const maxDistance = 22;
    const distance = Math.hypot(rawX, rawY);

    if (distance <= maxDistance) {
      setOffset({ x: rawX, y: rawY });
      const next = { x: rawX / maxDistance, y: rawY / maxDistance };
      if (side === "left") {
        setCatStick(next);
      } else {
        setCameraStick(next);
      }
      return;
    }

    const scale = maxDistance / distance;
    const next = { x: rawX * scale, y: rawY * scale };
    setOffset(next);
    const normalized = { x: next.x / maxDistance, y: next.y / maxDistance };
    if (side === "left") {
      setCatStick(normalized);
    } else {
      setCameraStick(normalized);
    }
  };

  return (
    <div className={`absolute bottom-24 ${side === "left" ? "left-6" : "right-6"} z-30`}>
      <div className="mb-3 px-2 text-[11px] font-light tracking-[0.24em] text-[rgba(35,28,20,0.88)]">
        {label}
      </div>
      <div
        className="relative h-[112px] w-[112px] rounded-full border border-[#bdb6ae]/70 bg-white/10 shadow-[0_20px_36px_rgba(54,44,31,0.08)] backdrop-blur-xl"
        style={{
          touchAction: "none",
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTouchCallout: "none",
        }}
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          activePointerIdRef.current = event.pointerId;
          setPressed(true);
          updateOffset(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!pressed || activePointerIdRef.current !== event.pointerId) return;
          event.preventDefault();
          updateOffset(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
        }}
        onPointerUp={(event) => {
          if (activePointerIdRef.current !== event.pointerId) return;
          activePointerIdRef.current = null;
          setPressed(false);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerCancel={(event) => {
          if (activePointerIdRef.current !== event.pointerId) return;
          activePointerIdRef.current = null;
          setPressed(false);
        }}
        onLostPointerCapture={(event) => {
          if (activePointerIdRef.current !== event.pointerId) return;
          activePointerIdRef.current = null;
          setPressed(false);
        }}
      >
        <div className="absolute inset-[14px] rounded-full border border-[#d5cec7]/65 bg-white/[0.06]" />
        <div className="absolute inset-[36px] rounded-full border border-[#d8d1cb]/50" />
        <div
          className="absolute left-1/2 top-1/2 h-[44px] w-[44px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#b7b0a9]/85 bg-white/24 shadow-[0_8px_22px_rgba(61,50,39,0.14)] backdrop-blur-xl transition-transform duration-150"
          style={{
            transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${pressed ? 1.06 : 1})`,
          }}
        />
      </div>
    </div>
  );
}

interface MobileJoysticksProps {
  visible: boolean;
}

export function MobileJoysticks({ visible }: MobileJoysticksProps) {
  if (!visible) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30"
      style={{
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
      }}
    >
      <div className="pointer-events-auto">
        <VirtualStick side="left" label="CAT" />
      </div>
      <div className="pointer-events-auto">
        <VirtualStick side="right" label="CAM" />
      </div>
    </div>
  );
}
