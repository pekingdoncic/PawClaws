import { db } from "../db";
import { useOpenClawStore } from "../store/openclawStore";

const OPENCLAW_KEY = "iflow_openclaw_config";
const CAT_PROFILE_KEY = "iflow_cat_profile_state";
const OPENCLAW_TOKEN_MIGRATION_KEY = "iflow_openclaw_token_owner_migration_v1";
const GATEWAY_PROTOCOL_VERSION = 3;
const GATEWAY_SCOPES = [
  "operator",
  "operator.admin",
  "operator.read",
  "operator.write",
  "operator.approvals",
  "operator.pairing",
] as const;
const OPENCLAW_RESEARCH_PROMPT = `你是 iFlow 的后台调研助手。用户刚记录了一个灵感，请直接输出一份适合移动端展示的中文初步调研，结构尽量清晰但不要太长。

请按下面格式输出：
1. 一句话判断：这个想法值不值得继续看
2. 为什么现在值得做 / 不值得做
3. 3 个最关键的风险或未知点
4. 3 个下一步建议

用户灵感：`;
const OPENCLAW_RESEARCH_TIMEOUT_MS = 180_000;
const OPENCLAW_RESEARCH_RETRY_DELAY_MS = 8_000;
const OPENCLAW_MEMORY_TIMEOUT_MS = 180_000;
const OPENCLAW_MEMORY_RETRY_DELAY_MS = 5_000;
const OPENCLAW_MEMORY_MAX_RETRIES = 2;

export interface OpenClawConfig {
  baseUrl: string;
  apiKey: string;
}

export interface OpenClawMessageResult {
  result: string;
  transport: "rest" | "gateway";
}

interface OpenClawMessageOptions {
  preferTransport?: "gateway" | "rest";
  timeoutMs?: number;
}

export interface OpenClawMemoryEvent {
  type: "idea_captured" | "conversation" | "task_completed";
  title: string;
  summary: string;
  detail?: string;
  metadata?: Record<string, unknown>;
  happenedAt?: number;
}

let memorySyncQueue: Promise<void> = Promise.resolve();

function runOpenClawTokenOwnershipMigration(): void {
  if (localStorage.getItem(OPENCLAW_TOKEN_MIGRATION_KEY) === "done") {
    return;
  }

  const rawConfig = localStorage.getItem(OPENCLAW_KEY);
  if (rawConfig) {
    try {
      const parsed = JSON.parse(rawConfig) as OpenClawConfig;
      localStorage.setItem(
        OPENCLAW_KEY,
        JSON.stringify({
          ...parsed,
          apiKey: "",
        })
      );
    } catch {
      localStorage.removeItem(OPENCLAW_KEY);
    }
  }

  const rawProfile = localStorage.getItem(CAT_PROFILE_KEY);
  if (rawProfile) {
    try {
      const parsed = JSON.parse(rawProfile) as {
        openclaw?: Record<string, unknown>;
      };
      localStorage.setItem(
        CAT_PROFILE_KEY,
        JSON.stringify({
          ...parsed,
          openclaw: {
            ...(parsed.openclaw ?? {}),
            apiKey: "",
          },
        })
      );
    } catch {
      localStorage.removeItem(CAT_PROFILE_KEY);
    }
  }

  localStorage.setItem(OPENCLAW_TOKEN_MIGRATION_KEY, "done");
}

export function getOpenClawConfig(): OpenClawConfig | null {
  runOpenClawTokenOwnershipMigration();
  const raw = localStorage.getItem(OPENCLAW_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as OpenClawConfig;
  } catch {
    return null;
  }
}

export function saveOpenClawConfig(config: OpenClawConfig): void {
  runOpenClawTokenOwnershipMigration();
  localStorage.setItem(OPENCLAW_KEY, JSON.stringify(config));
}

export function isOpenClawConfigured(): boolean {
  const config = getOpenClawConfig();
  return !!config && !!config.baseUrl.trim() && !!config.apiKey.trim();
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

function toGatewayUrl(baseUrl: string): string {
  const normalized = normalizeBaseUrl(baseUrl);

  if (normalized.startsWith("ws://") || normalized.startsWith("wss://")) {
    return normalized;
  }

  if (normalized.startsWith("https://")) {
    return `wss://${normalized.slice("https://".length)}`;
  }

  if (normalized.startsWith("http://")) {
    return `ws://${normalized.slice("http://".length)}`;
  }

  return `wss://${normalized}`;
}

function looksLikeRestBridge(baseUrl: string): boolean {
  const normalized = normalizeBaseUrl(baseUrl).toLowerCase();
  return normalized.includes("/v1") || normalized.includes("/api");
}

function createMessageId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `iflow-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function extractGatewayText(message: unknown): string {
  if (!message || typeof message !== "object") return "";

  const record = message as {
    text?: unknown;
    content?: Array<{ type?: unknown; text?: unknown }>;
  };

  if (typeof record.text === "string") {
    return record.text;
  }

  if (!Array.isArray(record.content)) {
    return "";
  }

  return record.content
    .filter(
      (item): item is { type?: unknown; text?: string } =>
        !!item && typeof item === "object" && typeof item.text === "string"
    )
    .map((item) => item.text)
    .join("\n")
    .trim();
}

async function runGatewayMessage(
  config: OpenClawConfig,
  messageText: string,
  options?: {
    timeoutMs?: number;
  }
): Promise<string> {
  const gatewayUrl = toGatewayUrl(config.baseUrl);
  const socket = new WebSocket(gatewayUrl);

  return new Promise<string>((resolve, reject) => {
    const connectRequestId = createMessageId();
    const sendRequestId = createMessageId();
    const runId = createMessageId();
    const timeoutMs = options?.timeoutMs ?? 90_000;
    const timeout = window.setTimeout(() => {
      socket.close();
      reject(new Error("OpenClaw gateway timeout"));
    }, timeoutMs);

    let connected = false;
    let accepted = false;
    let finalText = "";
    let connectSent = false;
    let connectTimer: number | null = null;

    const cleanup = () => {
      window.clearTimeout(timeout);
      if (connectTimer != null) {
        window.clearTimeout(connectTimer);
      }
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
    };

    const sendConnect = () => {
      if (connectSent) return;
      connectSent = true;

      if (connectTimer != null) {
        window.clearTimeout(connectTimer);
        connectTimer = null;
      }

      socket.send(
        JSON.stringify({
          type: "req",
          id: connectRequestId,
          method: "connect",
          params: {
            minProtocol: GATEWAY_PROTOCOL_VERSION,
            maxProtocol: GATEWAY_PROTOCOL_VERSION,
            client: {
              id: "openclaw-control-ui",
              version: "control-ui",
              platform: navigator.platform || "web",
              mode: "webchat",
              instanceId: createMessageId(),
            },
            role: "operator",
            scopes: [...GATEWAY_SCOPES],
            caps: ["tool-events"],
            auth: {
              token: config.apiKey,
            },
            locale: navigator.language,
            userAgent: navigator.userAgent,
          },
        })
      );
    };

    socket.onopen = () => {
      // Mirror the official Control UI behavior:
      // wait briefly for connect.challenge, otherwise send connect directly.
      connectTimer = window.setTimeout(() => {
        sendConnect();
      }, 750);
    };

    socket.onmessage = (event) => {
      let payload: unknown;

      try {
        payload = JSON.parse(String(event.data));
      } catch {
        return;
      }

      if (!payload || typeof payload !== "object") return;

      const message = payload as {
        type?: string;
        id?: string;
        ok?: boolean;
        error?: { message?: string };
        payload?: {
          runId?: string;
          status?: string;
          sessionKey?: string;
          state?: string;
          message?: unknown;
          errorMessage?: string;
        };
        event?: string;
      };

      if (message.type === "event" && message.event === "connect.challenge") {
        sendConnect();
        return;
      }

      if (message.type === "res" && message.id === connectRequestId) {
        if (!message.ok) {
          cleanup();
          socket.close();
          reject(new Error(message.error?.message || "OpenClaw connect failed"));
          return;
        }

        connected = true;
        socket.send(
          JSON.stringify({
            type: "req",
            id: sendRequestId,
            method: "chat.send",
            params: {
              sessionKey: "main",
              message: messageText,
              deliver: false,
              idempotencyKey: runId,
            },
          })
        );
        return;
      }

      if (message.type === "res" && message.id === sendRequestId) {
        if (!message.ok) {
          cleanup();
          socket.close();
          reject(new Error(message.error?.message || "OpenClaw chat.send failed"));
          return;
        }

        accepted = true;
        return;
      }

      if (
        message.type === "event" &&
        message.event === "chat" &&
        message.payload?.runId === runId
      ) {
        const state = message.payload.state;
        const chunk = extractGatewayText(message.payload.message);

        if (state === "delta" && chunk) {
          finalText = chunk;
          return;
        }

        if (state === "final") {
          cleanup();
          socket.close();
          resolve(chunk || finalText || "OpenClaw 已完成调研，但没有返回正文。");
          return;
        }

        if (state === "error" || state === "aborted") {
          cleanup();
          socket.close();
          reject(new Error(message.payload.errorMessage || `OpenClaw ${state}`));
        }
      }
    };

    socket.onerror = () => {
      if (!connected && !accepted) {
        cleanup();
        reject(new Error("OpenClaw gateway connection error"));
      }
    };

    socket.onclose = () => {
      if (!accepted) {
        cleanup();
        reject(new Error("OpenClaw gateway closed before completion"));
      }
    };
  });
}

async function runRestMessage(
  config: OpenClawConfig,
  content: string
): Promise<string> {
  const res = await fetch(`${normalizeBaseUrl(config.baseUrl)}/v1/research`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({ content }),
  });

  if (!res.ok) {
    throw new Error(`OpenClaw error: ${res.status}`);
  }

  const data = await res.json();
  return typeof data.result === "string" ? data.result : JSON.stringify(data);
}

export async function sendOpenClawMessage(
  config: OpenClawConfig,
  messageText: string,
  options?: OpenClawMessageOptions
): Promise<OpenClawMessageResult> {
  const preferRest =
    options?.preferTransport === "rest" || looksLikeRestBridge(config.baseUrl);

  if (!preferRest) {
    try {
      const result = await runGatewayMessage(config, messageText, {
        timeoutMs: options?.timeoutMs,
      });
      return { result, transport: "gateway" };
    } catch (gatewayError) {
      try {
        const result = await runRestMessage(config, messageText);
        return { result, transport: "rest" };
      } catch {
        throw gatewayError;
      }
    }
  }

  try {
    const result = await runRestMessage(config, messageText);
    return { result, transport: "rest" };
  } catch {
    const result = await runGatewayMessage(config, messageText, {
      timeoutMs: options?.timeoutMs,
    });
    return { result, transport: "gateway" };
  }
}

export async function verifyOpenClawConnection(
  config: OpenClawConfig
): Promise<OpenClawMessageResult> {
  return sendOpenClawMessage(
    config,
    "请用中文只回复一句话：OpenClaw 连接成功，已经收到 iFlow 的消息。"
  );
}

function buildMemorySyncPrompt(event: OpenClawMemoryEvent): string {
  const detailLine = event.detail ? `内容：${event.detail}` : "";
  return [
    "你是 iFlow 连接的 OpenClaw 伙伴。",
    "请把下面这条事件写入当前 workspace 的 memory。",
    "完成写入后立刻结束，不要继续解释，不要返回 markdown。",
    "成功时只回复：MEMORY_SYNC_OK: 后面跟一句非常简短的中文摘要。",
    "失败时只回复：MEMORY_SYNC_FAILED: 后面跟一句非常简短的中文原因。",
    "",
    `事件类型：${event.type}`,
    `标题：${event.title}`,
    `摘要：${event.summary}`,
    detailLine,
    `发生时间：${new Date(event.happenedAt ?? Date.now()).toISOString()}`,
    `元数据：${JSON.stringify(event.metadata ?? {}, null, 2)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function parseMemorySyncResult(result: string): {
  status: "success" | "failed";
  note: string;
} {
  if (result.startsWith("MEMORY_SYNC_OK:")) {
    return {
      status: "success",
      note: result.replace("MEMORY_SYNC_OK:", "").trim() || "已经写入 memory。",
    };
  }

  return {
    status: "failed",
    note:
      result.replace("MEMORY_SYNC_FAILED:", "").trim() ||
      "OpenClaw 没能确认这次 memory 同步。",
  };
}

function isConfigErrorMessage(message: string): boolean {
  return /token mismatch|unauthorized|origin not allowed|connect failed/i.test(message);
}

function isTransientGatewayError(message: string): boolean {
  return /gateway connection error|gateway timeout|gateway closed before completion|network|timeout|closed before completion/i.test(
    message
  );
}

function isMeaningfulResearchResult(result: string): boolean {
  const normalized = result.trim();
  if (!normalized) return false;
  if (normalized === "OpenClaw 已完成调研，但没有返回正文。") return false;
  if (/^MEMORY_SYNC_(OK|FAILED):/i.test(normalized)) return false;
  return normalized.length >= 12;
}

export function syncOpenClawMemory(event: OpenClawMemoryEvent): void {
  const config = getOpenClawConfig();
  if (!config || !config.baseUrl.trim() || !config.apiKey.trim()) {
    return;
  }

  const store = useOpenClawStore.getState();
  const shouldNotifySuccess = event.type === "task_completed";
  store.setMemorySync({
    status: "syncing",
    note: `正在把「${event.title}」同步到 OpenClaw memory。`,
  });

  const runSync = (attempt = 0): Promise<void> =>
    sendOpenClawMessage(config, buildMemorySyncPrompt(event), {
      timeoutMs: OPENCLAW_MEMORY_TIMEOUT_MS,
    })
    .then(({ result }) => {
      const parsed = parseMemorySyncResult(result);
      const shouldNotifyFailure = isConfigErrorMessage(parsed.note);
      useOpenClawStore.getState().setMemorySync({
        status: parsed.status,
        note: parsed.note,
      });
      useOpenClawStore.getState().pushMemoryRecord({
        title: event.title,
        note: parsed.note,
        status: parsed.status,
      });
      if (shouldNotifySuccess || shouldNotifyFailure) {
        useOpenClawStore.getState().setBubble({
          text:
            parsed.status === "success"
              ? `已记录${event.title}。`
              : "我现在认不出这个 OpenClaw 设置了，点我去猫咪档案重新确认。",
          variant: parsed.status === "success" ? "default" : "default",
          action: parsed.status === "success" ? "none" : "open_cat_profile",
          ideaId: null,
        });
      }
    })
    .catch((error) => {
      const note =
        error instanceof Error ? error.message : "OpenClaw memory 同步失败。";

      if (isTransientGatewayError(note) && attempt < OPENCLAW_MEMORY_MAX_RETRIES) {
        useOpenClawStore.getState().setMemorySync({
          status: "syncing",
          note: `OpenClaw 正在重新尝试记住「${event.title}」。`,
        });
        return new Promise<void>((resolve) => {
          window.setTimeout(() => {
            resolve(runSync(attempt + 1));
          }, OPENCLAW_MEMORY_RETRY_DELAY_MS);
        });
      }

      const shouldNotifyFailure = isConfigErrorMessage(note);
      useOpenClawStore.getState().setMemorySync({
        status: "failed",
        note,
      });
      useOpenClawStore.getState().pushMemoryRecord({
        title: event.title,
        note,
        status: "failed",
      });
      if (shouldNotifyFailure) {
        useOpenClawStore.getState().setBubble({
          text: "我刚刚想帮你记住这件事，但 OpenClaw 的连接设置需要重新确认。",
          variant: "default",
          action: "open_cat_profile",
          ideaId: null,
        });
      }
    });

  memorySyncQueue = memorySyncQueue
    .catch(() => undefined)
    .then(() => runSync());
}

/**
 * Fire-and-forget: 向 OpenClaw 发送 Idea 调研请求。
 * 成功时更新 idea.openclawResearchStatus = "done" + 存储结果。
 * 失败时静默忽略（不阻断用户流程，per D-13）。
 * Phase 4 将完善结果展示和重试机制。
 * 注意：不 await，调用方无需处理返回值
 */
export function triggerOpenClawResearch(
  ideaId: number,
  content: string,
  attempt = 0
): void {
  const config = getOpenClawConfig();
  if (!config) return; // 未配置则跳过，不报错

  if (attempt === 0) {
    useOpenClawStore.getState().setBubble({
      text: "我正在帮你问问 OpenClaw，看有没有更清晰的线索。",
      variant: "thinking",
      action: "none",
      ideaId,
    });
  }

  // fire-and-forget：不 await，不阻塞调用方
  Promise.resolve()
    .then(() =>
      sendOpenClawMessage(config, `${OPENCLAW_RESEARCH_PROMPT}${content}`, {
        timeoutMs: OPENCLAW_RESEARCH_TIMEOUT_MS,
      })
    )
    .then(({ result }) => {
      if (!isMeaningfulResearchResult(result)) {
        if (attempt < 1) {
          window.setTimeout(() => {
            triggerOpenClawResearch(ideaId, content, attempt + 1);
          }, OPENCLAW_RESEARCH_RETRY_DELAY_MS);
        }
        return;
      }

      // 调研完成，更新 Dexie 记录
      db.ideas.update(ideaId, {
        openclawResearchStatus: "done",
        openclawResult: result,
      });
      useOpenClawStore.getState().setBubble({
        text: "我帮你从 OpenClaw 那边带回了一点新线索，点我看看。",
        variant: "default",
        action: "open_result",
        ideaId,
      });
    })
    .catch((error) => {
      const message =
        error instanceof Error ? error.message : "OpenClaw 调研暂时失败了。";

      if (isConfigErrorMessage(message)) {
        db.ideas.update(ideaId, {
          openclawResearchStatus: "skipped",
          openclawResult: "OpenClaw 调研暂时失败了，稍后可以重新触发。",
        });
        useOpenClawStore.getState().setBubble({
          text:
            /token mismatch|unauthorized/i.test(message)
              ? "我现在认不出这个 OpenClaw token 了，点我去猫咪档案重新确认。"
              : "我刚刚没连上 OpenClaw，点我去猫咪档案看看连接设置。",
          variant: "default",
          action: "open_cat_profile",
          ideaId: null,
        });
        console.warn(
          `[OpenClaw] Research failed for idea ${ideaId} due to configuration issue`
        );
        return;
      }

      if (attempt < 1) {
        window.setTimeout(() => {
          triggerOpenClawResearch(ideaId, content, attempt + 1);
        }, OPENCLAW_RESEARCH_RETRY_DELAY_MS);
        return;
      }

      db.ideas.update(ideaId, {
        openclawResearchStatus: "pending",
      });
      useOpenClawStore.getState().setBubble({
        text: "OpenClaw 还在整理这条线索，等它真的带回正文我再提醒你。",
        variant: "thinking",
        action: "none",
        ideaId,
      });

      console.warn(
        `[OpenClaw] Research still pending for idea ${ideaId}: ${message}`
      );
    });
}
