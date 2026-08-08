import { SpeechBubble } from "../../capture/SpeechBubble";
import { CatPreview3D } from "../../space/CatPreview3D";
import { useSelectedCatArchetype } from "../../../hooks/useSelectedCatArchetype";

/**
 * 回顾页空状态组件（per D-03）
 * 猫咪口吻引导文字，告诉用户还没有完成记录
 */
export function EmptyState() {
  const catArchetype = useSelectedCatArchetype();

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12">
      <CatPreview3D
        archetype={catArchetype}
        size={170}
        showHint={false}
        cameraY={0.52}
        cameraZ={7.55}
        cameraFov={23}
        diskY={-1.36}
        diskRadius={1.9}
        diskOpacity={0.38}
        catHeight={1.5}
        catY={-0.58}
        catZ={-0.92}
      />

      {/* 猫咪口吻引导文字 */}
      <SpeechBubble
        text="还没有完成记录呢~ 去做点什么吧！"
        variant="default"
        useDisplayFont
      />
    </div>
  );
}
