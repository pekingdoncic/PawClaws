import Dexie, { type EntityTable } from "dexie";

export interface IdeaRecord {
  id?: number;
  content: string;
  rawTranscript?: string; // 原始语音转写，润色后的在 content
  createdAt: number; // Unix timestamp ms
  status: "active" | "archived";
  openclawResearchStatus?: "pending" | "done" | "skipped";
  openclawResult?: string; // Phase 4: OpenClaw 调研结果
  importance?: number;   // Phase 6: 0-1 浮点，AI 返回的重要度
  urgency?: number;      // Phase 6: 0-1 浮点，AI 返回的紧急度
  shortLabel?: string;   // Phase 6: AI 精简标签，灵感池圆点文字
  photoData?: string;    // Quick md9: base64 data URL 照片
}

export interface TaskRecord {
  id?: number;
  content: string;
  rawTranscript?: string;
  size: "small" | "large"; // Phase 3: 碎片时间推送需要
  status: "pending" | "in_progress" | "done" | "archived";
  steps?: string[]; // Phase 3: AI 拆解步骤
  estimatedMinutes?: number; // Phase 3: 预估时间
  scene?: string; // Phase 3: 场景化推送（未来）
  createdAt: number;
  completedAt?: number; // Phase 4: 归档/周记
  fishEarned?: number; // Phase 3: 获得的小鱼干数
  importance?: number;   // Phase 6: 0-1 浮点
  urgency?: number;      // Phase 6: 0-1 浮点
  shortLabel?: string;   // Phase 6: AI 精简标签
  photoData?: string;    // Quick md9: base64 data URL 照片
}

export interface DiaryRecord {
  id?: number;
  weekKey: string;      // "2026-14" format (year-weekNum), unique index
  weekLabel: string;    // "2026年第14周"
  text: string;         // diary body
  generatedAt: number;  // Unix ms
}

class IFlowDB extends Dexie {
  ideas!: EntityTable<IdeaRecord, "id">;
  tasks!: EntityTable<TaskRecord, "id">;
  diaries!: EntityTable<DiaryRecord, "id">;

  constructor() {
    super("iflow");
    this.version(1).stores({
      ideas: "++id, createdAt, status, openclawResearchStatus",
      tasks: "++id, createdAt, status, size, scene",
    });
    // Phase 6: 新增 importance/urgency/shortLabel 字段（不需要索引，仅递增版本号）
    this.version(2).stores({
      ideas: "++id, createdAt, status, openclawResearchStatus",
      tasks: "++id, createdAt, status, size, scene",
    });
    // Phase 7: 新增 diaries 表 + tasks completedAt 索引
    this.version(3).stores({
      ideas: "++id, createdAt, status, openclawResearchStatus",
      tasks: "++id, createdAt, completedAt, status, size, scene",
      diaries: "++id, &weekKey, generatedAt",
    });
    // Quick md9: 新增 photoData 字段（不需要索引，仅递增版本号）
    this.version(4).stores({
      ideas: "++id, createdAt, status, openclawResearchStatus",
      tasks: "++id, createdAt, completedAt, status, size, scene",
      diaries: "++id, &weekKey, generatedAt",
    });
  }
}

// 模块级单例，避免 React Strict Mode 双重初始化（Pitfall 3）
export const db = new IFlowDB();
