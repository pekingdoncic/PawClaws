/**
 * ADHD 碎片时间干预活动预设库（per D-15）
 * 数据来源：reference/ADHD碎片时间菜单.md
 * 按时长分 4 档：1min / 5min / 15min / 25min
 */

export interface ADHDActivity {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  category: "calm" | "move" | "task" | "creative" | "input";
}

export const ADHD_ACTIVITIES: ADHDActivity[] = [
  // --- 1 分钟档 ---
  {
    id: "breathe-3",
    title: "三次深呼吸",
    description: "吸4秒 → 屏4秒 → 呼4秒，重复3次",
    durationMinutes: 1,
    category: "calm",
  },
  {
    id: "stretch",
    title: "伸懒腰",
    description: "双手举过头顶，尽量往上够，保持10秒",
    durationMinutes: 1,
    category: "move",
  },
  {
    id: "neck-roll",
    title: "转转脖子",
    description: "顺时针3圈，逆时针3圈",
    durationMinutes: 1,
    category: "move",
  },
  {
    id: "drink-water",
    title: "喝一大口水",
    description: "站起来去倒水，喝完",
    durationMinutes: 1,
    category: "move",
  },
  {
    id: "look-far",
    title: "看窗外",
    description: "找到最远的一个点，盯着看20秒",
    durationMinutes: 1,
    category: "calm",
  },
  {
    id: "shake-hands",
    title: "甩甩手",
    description: "像甩水一样，甩30下",
    durationMinutes: 1,
    category: "move",
  },

  // --- 5 分钟档 ---
  {
    id: "54321-anchor",
    title: "5-4-3-2-1锚定",
    description: "看5样东西 → 摸4样 → 听3种声音 → 闻2种气味 → 尝1种味道",
    durationMinutes: 5,
    category: "calm",
  },
  {
    id: "box-breathe",
    title: "盒子呼吸",
    description: "吸4秒 → 屏4秒 → 呼4秒 → 屏4秒，循环5轮",
    durationMinutes: 5,
    category: "calm",
  },
  {
    id: "count-colors",
    title: "数颜色",
    description: "环顾四周，数出所有红色的东西（或蓝色/绿色）",
    durationMinutes: 5,
    category: "calm",
  },
  {
    id: "march",
    title: "原地踏步",
    description: "高抬腿踏步100下，约2分钟",
    durationMinutes: 5,
    category: "move",
  },
  {
    id: "wall-squat",
    title: "靠墙深蹲",
    description: "背靠墙蹲下，坚持30秒×3组",
    durationMinutes: 5,
    category: "move",
  },
  {
    id: "jumping-jacks",
    title: "开合跳",
    description: "做20个开合跳",
    durationMinutes: 5,
    category: "move",
  },
  {
    id: "toss-trash",
    title: "扔掉桌上3样垃圾",
    description: "立刻看到变化",
    durationMinutes: 5,
    category: "task",
  },
  {
    id: "reply-msg",
    title: "回复1条消息",
    description: "那条你一直拖着没回的",
    durationMinutes: 5,
    category: "task",
  },
  {
    id: "fold-clothes",
    title: "叠3件衣服",
    description: "不是全部，就3件",
    durationMinutes: 5,
    category: "task",
  },
  {
    id: "wipe-screen",
    title: "擦一下屏幕",
    description: "手机/电脑/眼镜都可以",
    durationMinutes: 5,
    category: "task",
  },

  // --- 15 分钟档 ---
  {
    id: "coloring",
    title: "涂色",
    description: "打开涂色App，随便选一张，涂完一个区域",
    durationMinutes: 15,
    category: "creative",
  },
  {
    id: "zentangle",
    title: "禅绕画",
    description: "拿张纸画重复图案（圆圈/波浪/格子），画满一小块",
    durationMinutes: 15,
    category: "creative",
  },
  {
    id: "origami",
    title: "折纸",
    description: "折一个纸飞机/千纸鹤/幸运星",
    durationMinutes: 15,
    category: "creative",
  },
  {
    id: "listen-song",
    title: "听半首歌",
    description: "打开歌单，闭眼听完一首",
    durationMinutes: 15,
    category: "input",
  },
  {
    id: "read-page",
    title: "读1页书",
    description: "实体书，只读1页",
    durationMinutes: 15,
    category: "input",
  },
  {
    id: "tidy-wallet",
    title: "整理钱包",
    description: "扔掉过期小票/不用的卡",
    durationMinutes: 15,
    category: "task",
  },
  {
    id: "tidy-drawer",
    title: "整理1个抽屉",
    description: "只整理这一个",
    durationMinutes: 15,
    category: "task",
  },
  {
    id: "clear-phone-albums",
    title: "清理手机相册",
    description: "删掉最近10张截图/重复照片",
    durationMinutes: 15,
    category: "task",
  },

  // --- 25 分钟档 ---
  {
    id: "lego",
    title: "拼乐高",
    description: "拆开一包零件，跟着说明书拼，完成一个步骤",
    durationMinutes: 25,
    category: "creative",
  },
  {
    id: "dance",
    title: "跟着视频跳舞",
    description: "搜索5分钟舞蹈视频，跟着跳",
    durationMinutes: 25,
    category: "move",
  },
  {
    id: "stretch-15",
    title: "做拉伸",
    description: "跟着Keep/YouTube拉伸15分钟",
    durationMinutes: 25,
    category: "move",
  },
  {
    id: "brain-dump",
    title: "Brain dump",
    description: "拿张纸，把脑子里想的全写下来，不管格式",
    durationMinutes: 25,
    category: "calm",
  },
  {
    id: "gratitude",
    title: "写3件感谢的事",
    description: "哪怕是'今天咖啡不错'",
    durationMinutes: 25,
    category: "calm",
  },
  {
    id: "wash-dishes",
    title: "清空洗碗池",
    description: "从堆满到空的对比，超爽",
    durationMinutes: 25,
    category: "task",
  },
  {
    id: "plan-tomorrow",
    title: "规划明天",
    description: "写下明天最重要的3件事",
    durationMinutes: 25,
    category: "calm",
  },
];

/**
 * 从 ADHD 活动库中随机抽取一个指定时长内的活动（per D-15）
 * @param maxMinutes 最大时长（分钟），筛选 durationMinutes <= maxMinutes 的条目
 * @returns 随机匹配的活动；无匹配时返回第一个 1 分钟活动作为 fallback
 */
export function pickRandomActivity(maxMinutes: number): ADHDActivity {
  const candidates = ADHD_ACTIVITIES.filter(
    (a) => a.durationMinutes <= maxMinutes
  );

  if (candidates.length === 0) {
    // Fallback：返回第一个 1 分钟活动（不应发生，但防御性处理）
    return ADHD_ACTIVITIES.find((a) => a.durationMinutes === 1) ?? ADHD_ACTIVITIES[0];
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}
