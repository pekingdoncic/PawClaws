import { lazy, Suspense } from "react";
import type { CatArchetype } from "../../services/catProfile";

const CatPreview3D = lazy(async () => {
  const module = await import("./CatPreview3D");
  return { default: module.CatPreview3D };
});

interface LazyCatPreview3DProps {
  archetype: CatArchetype;
  size?: number;
  className?: string;
  showHint?: boolean;
  cameraY?: number;
  cameraZ?: number;
  cameraFov?: number;
  diskY?: number;
  diskRadius?: number;
  diskOpacity?: number;
  catHeight?: number;
  catY?: number;
  catZ?: number;
}

function CatPreviewFallback({
  size = 260,
  className = "",
}: Pick<LazyCatPreview3DProps, "size" | "className">) {
  return (
    <div
      className={`relative overflow-hidden rounded-[36px] ${className}`.trim()}
      style={{
        width: size,
        height: size,
        background:
          "radial-gradient(circle at 50% 38%, rgba(255, 228, 197, 0.62) 0%, rgba(255, 235, 214, 0.28) 30%, rgba(255,255,255,0.02) 72%)",
      }}
    >
      <div className="absolute inset-x-0 bottom-4 text-center text-[11px] font-light tracking-[0.18em] text-[rgba(115,100,86,0.6)]">
        猫咪正在轻轻出现
      </div>
    </div>
  );
}

export function LazyCatPreview3D(props: LazyCatPreview3DProps) {
  return (
    <Suspense
      fallback={<CatPreviewFallback size={props.size} className={props.className} />}
    >
      <CatPreview3D {...props} />
    </Suspense>
  );
}
