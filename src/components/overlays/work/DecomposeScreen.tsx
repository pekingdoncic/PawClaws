import { useEffect, useState } from "react";
import { useWorkStore } from "../../../store/workStore";
import { SpeechBubble } from "../../capture/SpeechBubble";
import { decomposeTask } from "../../../services/ai";
import { db } from "../../../db/index";
import { LazyCatPreview3D } from "../../space/LazyCatPreview3D";
import { getCatProfileState, type CatArchetype } from "../../../services/catProfile";

type Status = "loading" | "error";

/**
 * AI 拆解中屏幕（per D-04）
 * 在 "decomposing" phase 渲染，自动调用 AI 拆解并推进到 steps_overview。
 */
export function DecomposeScreen() {
  const recommendedTask = useWorkStore((s) => s.recommendedTask);
  const directInputContent = useWorkStore((s) => s.directInputContent);
  const setSteps = useWorkStore((s) => s.setSteps);

  const [status, setStatus] = useState<Status>("loading");
  const [catArchetype, setCatArchetype] = useState<CatArchetype>(() => getCatProfileState().cat.archetype);

  const runDecompose = async () => {
    // 直接输入模式使用 directInputContent，否则使用推荐任务内容
    const content = directInputContent ?? recommendedTask?.content;
    if (!content) return;

    setStatus("loading");
    try {
      const result = await decomposeTask(content);

      // 仅在有 Dexie 记录时更新（直接输入模式无记录）
      if (recommendedTask?.id) {
        await db.tasks.update(recommendedTask.id, {
          steps: result.steps,
          estimatedMinutes: result.estimatedMinutes,
          status: "in_progress",
        });
      }

      // 推进到 steps_overview
      setSteps(result.steps, result.estimatedMinutes);
    } catch {
      setStatus("error");
    }
  };

  const handleSkip = () => {
    // 跳过时用默认步骤（per plan 02 task 2）
    const defaultSteps = ["准备材料和环境", "开始核心部分", "收尾和检查"];
    setSteps(defaultSteps, 45);
  };

  useEffect(() => {
    runDecompose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ cat: { archetype: CatArchetype } }>;
      setCatArchetype(customEvent.detail.cat.archetype);
    };

    window.addEventListener("iflow-cat-profile-updated", handleProfileUpdate);
    return () => window.removeEventListener("iflow-cat-profile-updated", handleProfileUpdate);
  }, []);

  if (status === "error") {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 p-6">
        <SpeechBubble text="抱歉，没拆好...再试一次？" useDisplayFont />

        <div className="flex flex-col gap-3 w-56">
          <button
            onClick={runDecompose}
            className="rounded-xl py-3 font-light transition-colors"
            style={{
              background: "rgba(255, 248, 238, 0.82)",
              border: "1px solid rgba(129, 105, 77, 0.12)",
              color: "var(--color-text-primary)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.94)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 248, 238, 0.82)";
            }}
          >
            再试一次
          </button>

          <button
            onClick={handleSkip}
            className="rounded-xl py-3 font-light transition-colors"
            style={{
              background: "rgba(255, 244, 233, 0.68)",
              border: "1px solid rgba(129, 105, 77, 0.1)",
              color: "var(--color-text-secondary)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 244, 233, 0.82)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255, 244, 233, 0.68)";
            }}
          >
            跳过
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-6">
      {/* thinking 变体显示省略号动画（per plan 02 task 2 acceptance criteria）*/}
      <SpeechBubble text="让我想想怎么拆..." variant="thinking" useDisplayFont />

      <LazyCatPreview3D
        archetype={catArchetype}
        size={170}
        showHint={false}
        cameraY={0.52}
        cameraZ={7.5}
        cameraFov={23}
        diskY={-1.36}
        diskRadius={1.95}
        diskOpacity={0.42}
        catHeight={1.56}
        catY={-0.58}
        catZ={-0.92}
      />
    </div>
  );
}
