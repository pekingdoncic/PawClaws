import type { CatArchetype } from "../../services/catProfile";

/* ── 问卷答案类型 ── */
export interface OnboardingAnswers {
  interest: string;
  mbti: string;
  currentFocus: string;
  gender: string;
}

/* ── 问题配置 ── */
export interface QuestionConfig {
  id: keyof OnboardingAnswers;
  title: string;
  subtitle: string;
  options: { value: string; label: string; emoji: string }[];
  /** MBTI 用 4 列紧凑网格 */
  compact?: boolean;
  /** MBTI 四维度二选一模式 */
  mbtiDimensions?: boolean;
}

/** MBTI 四个维度，每个维度两个选项 */
export const mbtiDimensions = [
  {
    label: "精力来源",
    options: [
      { value: "E", label: "E · 外向", desc: "喜欢社交、主动表达" },
      { value: "I", label: "I · 内向", desc: "喜欢独处、深度思考" },
    ],
  },
  {
    label: "信息获取",
    options: [
      { value: "S", label: "S · 实感", desc: "注重细节、脚踏实地" },
      { value: "N", label: "N · 直觉", desc: "关注可能性、想象力丰富" },
    ],
  },
  {
    label: "决策方式",
    options: [
      { value: "T", label: "T · 思考", desc: "理性分析、逻辑优先" },
      { value: "F", label: "F · 情感", desc: "重视感受、共情能力强" },
    ],
  },
  {
    label: "生活态度",
    options: [
      { value: "J", label: "J · 计划", desc: "喜欢规划、按部就班" },
      { value: "P", label: "P · 灵活", desc: "随性自由、随机应变" },
    ],
  },
];

export const questions: QuestionConfig[] = [
  {
    id: "interest",
    title: "你平常喜欢做什么？",
    subtitle: "选一个最接近的就好",
    options: [
      { value: "设计/创意", label: "设计 / 创意", emoji: "🎨" },
      { value: "编程/技术", label: "编程 / 技术", emoji: "💻" },
      { value: "内容创作", label: "内容创作", emoji: "✍️" },
      { value: "学习/研究", label: "学习 / 研究", emoji: "📚" },
      { value: "商业/运营", label: "商业 / 运营", emoji: "📊" },
      { value: "其他", label: "其他", emoji: "🌱" },
    ],
  },
  {
    id: "mbti",
    title: "你的性格倾向是？",
    subtitle: "每行选一个，帮它更了解你",
    mbtiDimensions: true,
    options: [],
  },
  {
    id: "currentFocus",
    title: "最近在忙什么？",
    subtitle: "它会根据这个调整陪伴方式",
    options: [
      { value: "准备考试", label: "准备考试", emoji: "📝" },
      { value: "做项目/作品", label: "做项目 / 作品", emoji: "🛠" },
      { value: "找实习/工作", label: "找实习 / 工作", emoji: "💼" },
      { value: "学新技能", label: "学新技能", emoji: "🧩" },
      { value: "调整状态", label: "调整状态", emoji: "🌿" },
      { value: "随便看看", label: "随便看看", emoji: "👀" },
    ],
  },
  {
    id: "gender",
    title: "怎么称呼你比较舒服？",
    subtitle: "这只影响它叫你的方式",
    options: [
      { value: "他/him", label: "他 / him", emoji: "🙋‍♂️" },
      { value: "她/her", label: "她 / her", emoji: "🙋‍♀️" },
      { value: "Ta/them", label: "Ta / them", emoji: "🙋" },
      { value: "不想说", label: "不想说", emoji: "🤫" },
    ],
  },
];

/* ── 猫咪匹配逻辑 ── */

const FEELING_TYPES = ["INFJ", "INFP", "ENFJ", "ENFP", "ISFJ", "ISFP", "ESFJ", "ESFP"];
const THINKING_TYPES = ["INTJ", "INTP", "ENTJ", "ENTP", "ISTJ", "ISTP", "ESTJ", "ESTP"];

export function matchCatArchetype(answers: OnboardingAnswers): CatArchetype {
  const { mbti, interest } = answers;

  const isFeeling = FEELING_TYPES.includes(mbti);
  const isThinking = THINKING_TYPES.includes(mbti);
  const creativeInterest = interest === "内容创作" || interest === "设计/创意";
  const analyticalInterest = interest === "编程/技术" || interest === "商业/运营";

  if (isFeeling && creativeInterest) return "warm_empath";
  if (isThinking && analyticalInterest) return "gentle_nudger";

  return "quiet_guardian";
}

/* ── Archetype 展示文案 ── */

export const archetypeDescriptions: Record<CatArchetype, string> = {
  quiet_guardian: "它会安静地陪在你身边，不打扰，但一直在。",
  gentle_nudger: "它会在你犹豫的时候，轻轻推你一下。",
  warm_empath: "它特别能感受到你的情绪，会用自己的方式回应你。",
};

/* ── 功能展示 Slide ── */

export interface FeatureSlide {
  title: string;
  description: string;
  icon: string;
}

export const featureShowcaseData: FeatureSlide[] = [
  {
    title: "语音捕捉",
    description: "说出来就好，它会帮你记住",
    icon: "🎙️",
  },
  {
    title: "AI 智能分类",
    description: "想法自动归类，不用自己整理",
    icon: "✨",
  },
  {
    title: "猫咪陪伴",
    description: "它会安静陪你，偶尔轻推一下",
    icon: "🐱",
  },
  {
    title: "灵感池",
    description: "所有灵感汇聚在一起，随时回看",
    icon: "✨",
  },
  {
    title: "回顾系统",
    description: "每天、每周自动帮你回顾",
    icon: "📖",
  },
];
