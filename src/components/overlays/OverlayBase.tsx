import { useOverlayStore } from "../../store/overlayStore";

interface OverlayBaseProps {
  children: React.ReactNode;
  isOpen: boolean;
}

export function OverlayBase({ children, isOpen }: OverlayBaseProps) {
  const closeOverlay = useOverlayStore((s) => s.closeOverlay);

  return (
    <div
      className="absolute inset-0 z-50 transition-opacity"
      data-ui-overlay="true"
      style={{
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? "auto" : "none",
        transitionDuration: "var(--duration-overlay)",
        transitionTimingFunction: "var(--ease-overlay)",
      }}
    >
      {/* 半透明 backdrop，点击关闭 */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(92, 74, 56, 0.14)" }}
        onClick={closeOverlay}
        data-ui-interactive="true"
      />
      {/* Overlay 内容区域 */}
      <div
        className="absolute inset-x-4 top-20 bottom-8 z-10 rounded-2xl overflow-hidden"
        data-ui-interactive="true"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            "linear-gradient(180deg, rgba(244, 235, 220, 0.82) 0%, rgba(236, 226, 212, 0.78) 100%)",
          border: "1px solid rgba(120, 96, 72, 0.14)",
          boxShadow: "0 18px 50px rgba(83, 59, 33, 0.14)",
          backdropFilter: "blur(18px)",
        }}
      >
        {/* 关闭按钮 */}
        <button
          type="button"
          onClick={closeOverlay}
          className="absolute top-4 right-4 z-20 text-text-secondary hover:text-text-primary transition-colors"
          aria-label="关闭"
          data-ui-interactive="true"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        {children}
      </div>
    </div>
  );
}
