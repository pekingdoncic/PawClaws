import { db } from "../db";
import { getWeekKey, getWeekLabel } from "../utils/date";

/**
 * 注入 Demo 数据——让回顾/周记/OpenClaw 推送功能在演示时有内容可展示
 * 调用入口：浏览器 console 执行 window.__iflowInjectDemo()
 */
export async function injectDemoData(): Promise<void> {
  const now = Date.now();
  const day = 86400000;

  await db.tasks.bulkAdd([
    // 专注任务
    {
      content: "写财务管理作业",
      size: "large" as const,
      status: "done" as const,
      steps: ["复习课堂笔记", "整理数据", "完成报告"],
      estimatedMinutes: 60,
      createdAt: now - 3 * day,
      completedAt: now - 3 * day + 3600000,
      fishEarned: 3,
    },
    {
      content: "阅读研究 harness 工程博客",
      size: "large" as const,
      status: "done" as const,
      steps: ["浏览文章列表", "精读核心文章", "记录要点"],
      estimatedMinutes: 45,
      createdAt: now - 2 * day,
      completedAt: now - 2 * day + 2700000,
      fishEarned: 3,
    },
    {
      content: "vibecoding 我的产品 demo",
      size: "large" as const,
      status: "done" as const,
      steps: ["搭建项目框架", "实现核心功能", "调试优化"],
      estimatedMinutes: 90,
      createdAt: now - 1 * day,
      completedAt: now - 1 * day + 5400000,
      fishEarned: 3,
    },
    // 碎片任务
    {
      content: "听一期短播客",
      size: "small" as const,
      status: "done" as const,
      createdAt: now - 3 * day,
      completedAt: now - 3 * day + 900000,
      fishEarned: 1,
    },
    {
      content: "闭目冥想",
      size: "small" as const,
      status: "done" as const,
      createdAt: now - 2 * day,
      completedAt: now - 2 * day + 600000,
      fishEarned: 1,
    },
    {
      content: "上淘宝买洗衣液",
      size: "small" as const,
      status: "done" as const,
      createdAt: now - 1 * day,
      completedAt: now - 1 * day + 300000,
      fishEarned: 1,
    },
    {
      content: "整理书桌",
      size: "small" as const,
      status: "done" as const,
      createdAt: now - 1 * day,
      completedAt: now - 1 * day + 1200000,
      fishEarned: 1,
    },
  ]);

  await db.ideas.bulkAdd([
    {
      content: "我要做一款知识检索软件",
      createdAt: now - 4 * day,
      status: "active" as const,
      openclawResearchStatus: "done" as const,
      openclawResult:
        "调研发现：现有知识管理工具（Notion、Obsidian）侧重存储而非检索。核心痛点在于：跨平台信息碎片化、语义搜索能力弱、缺乏个人知识图谱。建议聚焦 AI 语义检索 + 自动标签 + 多源聚合的核心闭环，从个人笔记和收藏夹的统一检索切入。",
    },
  ]);

  // 注入本周周记（基于 demo 任务和灵感）
  await db.diaries.put({
    weekKey: getWeekKey(0),
    weekLabel: getWeekLabel(0),
    text: `喵~ 这周主人好忙呀，但每件事都做得好认真呢！

主人写完了财务管理作业，还花了好久研究 harness 的工程博客，看得好专注，我在旁边打了好几个盹儿。最让我开心的是看主人 vibecoding 自己的产品 demo，眼睛里亮亮的，我也跟着兴奋地甩尾巴~

碎片时间里主人也没闲着，听了播客、冥想了一会儿（我陪主人一起闭眼假装冥想了），还去淘宝买了洗衣液，顺手把书桌也整理干净了，现在桌面好清爽呀！

主人还冒出了一个超棒的灵感——要做一款知识检索软件！听起来好厉害，我虽然不太懂，但我相信主人一定能做出来的！

我们一共攒了 13 条小鱼干，我的小鱼罐越来越满了，嘿嘿~ 下周也要一起加油哦，主人！`,
    generatedAt: Date.now(),
  });

  // 更新小鱼干计数让周记有数据
  const currentFish = parseInt(localStorage.getItem("iflow_total_fish") ?? "0");
  if (currentFish < 13) {
    localStorage.setItem("iflow_total_fish", "13");
  }

  // 清除已推送标记，让推送气泡能展示
  localStorage.removeItem("iflow_openclaw_pushed_ids");
  // 清除已生成周记，让周记功能能重新触发
  const weekKeys = Object.keys(localStorage).filter((k) => k.startsWith("iflow_diary_week_"));
  weekKeys.forEach((k) => localStorage.removeItem(k));

  console.log("[iFlow Demo] 数据注入完成！刷新页面查看效果。");
}

/**
 * 清除 Demo 数据（清空 Dexie 所有表 + 相关 localStorage）
 */
export async function clearDemoData(): Promise<void> {
  await db.tasks.clear();
  await db.ideas.clear();
  await db.diaries.clear();
  localStorage.removeItem("iflow_total_fish");
  localStorage.removeItem("iflow_openclaw_pushed_ids");
  const weekKeys = Object.keys(localStorage).filter((k) => k.startsWith("iflow_diary_week_"));
  weekKeys.forEach((k) => localStorage.removeItem(k));
  console.log("[iFlow Demo] 数据已清除！刷新页面查看效果。");
}

// 挂载到 window 供 console 调用
if (typeof window !== "undefined") {
  (window as any).__iflowInjectDemo = injectDemoData;
  (window as any).__iflowClearDemo = clearDemoData;

  // 每次刷新自动重置 demo 数据（用事务避免 live query 竞态）
  db.transaction("rw", db.tasks, db.ideas, db.diaries, async () => {
    await db.tasks.clear();
    await db.ideas.clear();
    await db.diaries.clear();
    await injectDemoData();
  }).catch((err) => console.warn("[iFlow Demo] 重置失败:", err));
}
