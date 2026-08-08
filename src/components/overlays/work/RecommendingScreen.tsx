import { useEffect } from "react";
import { useWorkStore } from "../../../store/workStore";
import { SpeechBubble } from "../../capture/SpeechBubble";
import { db } from "../../../db/index";
import { pickRandomActivity } from "../../../data/adhd-activities";
import { CatPreview3D } from "../../space/CatPreview3D";
import { useSelectedCatArchetype } from "../../../hooks/useSelectedCatArchetype";

/**
 * 推荐加载屏（per plan 02 must_haves）
 * 在 "recommending" phase 渲染，自动触发 Dexie 查询并推进 phase。
 * 此组件解决 startSession() 后工作流入口断裂问题，确保时间选择后不出现空白。
 */
export function RecommendingScreen() {
  const catArchetype = useSelectedCatArchetype();

  useEffect(() => {
    const recommend = async () => {
      const { timeChoice, setRecommendedTask, setPhase, setFragmentActivity } =
        useWorkStore.getState();

      const filterSize = timeChoice === "long" ? "large" : "small";

      // 查询 Dexie，找到 pending 状态且尺寸匹配的任务
      const tasks = await db.tasks
        .where("status")
        .equals("pending")
        .filter((t) => t.size === filterSize)
        .toArray();

      if (tasks.length > 0) {
        // 随机选一个推荐，setRecommendedTask 内部自动将 phase 推进到 "task_preview"
        const task = tasks[Math.floor(Math.random() * tasks.length)];
        setRecommendedTask(task);
      } else if (timeChoice === "short") {
        // 无 Small Task，fallback 到 ADHD 活动
        const activity = pickRandomActivity(30);
        setFragmentActivity(activity);
        setPhase("fragment_preview");
      } else {
        // 无 Large Task，推进到 task_preview 让 TaskRecommendCard 显示空状态
        setRecommendedTask(null);
      }
    };

    recommend();
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-6">
      {/* 加载提示气泡，thinking 变体显示省略号动画 */}
      <SpeechBubble text="让我看看有什么任务..." variant="thinking" useDisplayFont />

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
    </div>
  );
}
