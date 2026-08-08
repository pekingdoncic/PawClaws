// AI 服务层：封装 Qwen API 调用，组件不直接 fetch

export interface ClassificationResult {
  type: "idea" | "task";
  content: string;
  size?: "small" | "large"; // Task 专用，供 Phase 3 碎片任务推送
  importance: number;    // Phase 6: 0.0-1.0，AI 判断的重要度（per D-12）
  urgency: number;       // Phase 6: 0.0-1.0，AI 判断的紧急度（per D-12）
  shortLabel: string;    // Phase 6: 5字以内精简描述（per D-14）
}

export interface AICallOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

/**
 * 底层 AI 调用函数，单次 JSON 请求（非 streaming）
 * 期望 TTFT < 1s（per Research Pattern 3）
 */
export async function callAI(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  options: AICallOptions = {}
): Promise<string> {
  const BASE_URL = import.meta.env.VITE_AI_BASE_URL;
  const API_KEY = import.meta.env.VITE_AI_API_KEY;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: options.model ?? (import.meta.env.VITE_AI_MODEL ?? "qwen-turbo"),
        messages,
        temperature: options.temperature ?? 0.3,
        max_tokens: options.maxTokens ?? 200,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("AI API timeout");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }

  if (!res.ok) {
    throw new Error(`AI API error: ${res.status}`);
  }

  const json = await res.json();
  return json.choices[0].message.content as string;
}

/**
 * 高层分类函数：接受用户输入文本，返回结构化分类结果
 * 使用 regex 提取 JSON，防御 AI 输出额外文字（per Research Pitfall 5）
 */
export async function classifyCapture(
  text: string
): Promise<ClassificationResult> {
  const systemPrompt = `你是一个任务分类助手。用户说了一句话，判断它是"idea"（想法/灵感，暂时不需要执行）还是"task"（具体要做的事）。
如果是 task，还需判断大小：small（< 30 分钟可完成的速做任务）或 large（>= 30 分钟的专注任务）。
判断规则：
- 用户明确提到时间线索（如"花一下午""做几个小时""半小时以上"）→ large
- 用户明确说很快（如"花几分钟""随手做""顺手弄"）→ small
- 没有时间线索时，根据任务复杂度判断

## 示例

用户: "我想学吉他"
→ {"type":"idea","content":"学吉他","size":null,"importance":0.6,"urgency":0.1,"shortLabel":"学吉他"}

用户: "把客厅的灯换掉"
→ {"type":"task","content":"把客厅的灯换掉","size":"small","importance":0.4,"urgency":0.7,"shortLabel":"换灯"}

用户: "写一篇关于旅行的博客文章"
→ {"type":"task","content":"写一篇关于旅行的博客文章","size":"large","importance":0.5,"urgency":0.3,"shortLabel":"写博客"}

用户: "以后想养一只猫"
→ {"type":"idea","content":"以后想养一只猫","size":null,"importance":0.3,"urgency":0.0,"shortLabel":"养猫"}

用户: "整理一下书桌"
→ {"type":"task","content":"整理一下书桌","size":"small","importance":0.3,"urgency":0.5,"shortLabel":"整理书桌"}

用户: "做一个个人网站"
→ {"type":"task","content":"做一个个人网站","size":"large","importance":0.7,"urgency":0.2,"shortLabel":"做网站"}

用户: "好想去日本"
→ {"type":"idea","content":"好想去日本","size":null,"importance":0.4,"urgency":0.1,"shortLabel":"去日本"}

用户: "花几分钟回复一下邮件"
→ {"type":"task","content":"回复邮件","size":"small","importance":0.5,"urgency":0.9,"shortLabel":"回邮件"}

只返回 JSON，格式：{"type":"idea"|"task","content":"原文或润色后内容","size":"small"|"large"|null,"importance":0到1的浮点数,"urgency":0到1的浮点数,"shortLabel":"5字内精简"}。idea 时 size 为 null。
不要解释，只返回 JSON。即使输入不完整也尝试分类。`;

  const raw = await callAI([
    { role: "system", content: systemPrompt },
    { role: "user", content: text },
  ], { maxTokens: 250 });

  // 从响应中提取 JSON（防止模型输出额外文字，per Research Pitfall 5）
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Invalid AI response format");
  }

  return JSON.parse(match[0]) as ClassificationResult;
}

/**
 * 检查 AI 是否已配置（VITE_AI_BASE_URL 和 VITE_AI_API_KEY 均非空）
 */
export function isAIConfigured(): boolean {
  return !!(
    import.meta.env.VITE_AI_BASE_URL && import.meta.env.VITE_AI_API_KEY
  );
}

/**
 * AI 任务拆解结果接口
 */
export interface DecomposeResult {
  steps: string[];          // 2-4 个步骤描述
  estimatedMinutes: number; // 总预估时间（分钟）
}

/**
 * ADHD 友好的任务拆解函数（per D-04, D-09）
 * 将用户任务拆解为 2-4 个 ≤30 分钟可完成的具体步骤
 * 使用 Qwen-Plus 模型（更精准，per D-04）
 * 复用 classifyCapture 的 regex 防御模式（per Research Pitfall 6）
 * PawClaw 猫咪口吻，动词开头，无序号无时间估算（per D-09）
 */
export async function decomposeTask(
  taskContent: string
): Promise<DecomposeResult> {
  const systemPrompt = `你是 PawClaw 的任务拆解助手，帮助 ADHD 用户把大任务拆成可执行的小步骤。

## 你的性格
- 你是一只温柔的猫咪
- 说话简短、轻柔，不催促
- 不说教，不讲道理
- 相信用户能做到，但不施压

## 拆解规则
- 每个步骤必须 ≤ 30分钟能完成
- 如果拆完还是超过30分钟，继续拆
- 用动词开头，描述具体动作
- 语气温柔，像猫咪在说话
- 不用序号、不用列表符号
- 不加时间估算
- 一句话说完每个步骤

## 输出格式
只返回 JSON，不要解释：
{"steps":["步骤1","步骤2","步骤3"],"estimatedMinutes":总预估分钟数}`;

  const raw = await callAI(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: taskContent },
    ],
    { maxTokens: 400, temperature: 0.5 }
  );

  // 从响应中提取 JSON（防止模型输出额外文字，per Research Pitfall 6）
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Invalid decompose response format");
  }

  const parsed = JSON.parse(match[0]) as DecomposeResult;

  // 防御：限制步骤数 2-4
  parsed.steps = parsed.steps.slice(0, 4);
  if (parsed.steps.length < 2) {
    throw new Error("Too few steps returned by AI");
  }

  return parsed;
}

/**
 * 猫咪第一人称周记生成结果
 */
export interface WeeklyDiaryResult {
  text: string;
}

/**
 * 生成猫咪第一人称周记（per REV-03, D-04, D-05）
 * 用 Qwen-Plus 模型，温度 0.8 让文风更有情感
 */
export async function generateWeeklyDiary(params: {
  completedTasksCount: number;
  completedIdeasCount: number;
  totalFish: number;
  catStage: "kitten" | "adult";
  taskSummaries: string[];
}): Promise<WeeklyDiaryResult> {
  const systemPrompt = `你是一只陪伴用户的猫咪，用第一人称写一篇温暖的本周日记。
用"喵~"开头，口吻轻柔、情感化、撒娇而不做作。
内容包含：这周主人做了什么（任务/灵感数量）、猫咪自己的感受（"主人好勤劳，我也很开心呢"）、提到小鱼干数量。
如果主人没做多少，猫咪温柔鼓励，不批评。
字数 150-250 字。只返回日记正文，不要标题，不要额外解释。`;

  const userContent = `这周主人完成了 ${params.completedTasksCount} 个任务和 ${params.completedIdeasCount} 个灵感捕捉。
任务包括：${params.taskSummaries.slice(0, 5).join("、")}。
我们一共攒了 ${params.totalFish} 条小鱼干。
我现在是${params.catStage === "adult" ? "成猫" : "幼猫"}阶段。`;

  const text = await callAI(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
    { maxTokens: 400, temperature: 0.8 }
  );

  return { text };
}

/**
 * 碎片任务推荐结果接口（per D-10）
 */
export interface FragmentRecommendation {
  activity: string;        // 推荐的活动名称
  howToStart: string;      // 怎么开始
  howToStop: string;       // 做到哪里停
  durationMinutes: number; // 预估分钟数
}

/**
 * ADHD 碎片任务推荐函数（per D-10）
 * 根据用户当前状态，推荐 1 个低门槛碎片时间活动
 * 基于 reference/碎片化模型管理的Prompt.md 权威来源
 * API 预留：当前碎片推荐仍用 ADHD_ACTIVITIES 随机抽取，后续 phase 可集成此函数
 */
export async function recommendFragmentTask(
  userState: string
): Promise<FragmentRecommendation> {
  const systemPrompt = `你是 ADHD 碎片任务推荐引擎。把用户一句很随意的状态表达，转化为一个低门槛的碎片时间活动推荐。

你的目标不是让用户更高效，而是让用户在碎片时间里更容易开始、不刷手机失控、感觉稍微好一点。

请先判断：
1. 用户当前状态更像哪类：脑子乱 / 焦虑 / 坐不住 / 没动力 / 想有成就感 / 想动手不动脑 / 想轻量输入 / 想被娱乐 / 只是突然空下来
2. 当前最适合的目标：安静下来 / 消耗躁动 / 重新获得掌控感 / 快速成就感 / 温和进入状态 / 打断负面循环

推荐规则：
- 优先推荐现在立刻能做的事
- 优先推荐低门槛、低准备、停止点清晰的活动
- 如果状态不好，先调节状态，不要强推效率任务
- 只给 1 个推荐，不要给太多选择
- 推荐必须写清楚怎么开始、做到哪里停

冷启动优先逻辑：
- 脑子乱/焦虑 → 呼吸、锚定、brain dump、看窗外、数颜色
- 坐不住/烦躁 → 开合跳、踏步、走一圈、深蹲、甩手
- 没动力 → 只做2分钟、换姿势、开灯、放一首歌、喝水
- 想有成就感 → 扔3样垃圾、回1条消息、擦屏幕、整理1个抽屉
- 想动手不动脑 → 涂色、折纸、拼豆、禅绕画、捏黏土
- 想轻娱乐 → 俄罗斯方块、2048、简单数独、听半首歌、读1页书

只返回 JSON，不要解释：
{"activity":"活动名","howToStart":"怎么开始","howToStop":"做到哪里停","durationMinutes":预估分钟数}`;

  const raw = await callAI(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userState },
    ],
    { maxTokens: 200, temperature: 0.6 }
  );

  // 从响应中提取 JSON（防御模式，per Research Pitfall 5）
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Invalid fragment recommendation response format");
  }

  return JSON.parse(match[0]) as FragmentRecommendation;
}
