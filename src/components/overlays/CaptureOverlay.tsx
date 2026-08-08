import { useEffect, useRef, useState } from "react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";
import { OverlayBase } from "./OverlayBase";
import { LazyCatPreview3D } from "../space/LazyCatPreview3D";
import { MicButton } from "../capture/MicButton";
import { TextInput } from "../capture/TextInput";
import { SpeechBubble } from "../capture/SpeechBubble";
import { ResultCard } from "../capture/ResultCard";
import { IconButton } from "../ui/IconButton";
import { useCaptureStore } from "../../store/captureStore";
import { useOverlayStore } from "../../store/overlayStore";
import { classifyCapture, isAIConfigured } from "../../services/ai";
import {
  isOpenClawConfigured,
  syncOpenClawMemory,
  triggerOpenClawResearch,
} from "../../services/openclaw";
import { db } from "../../db";
import { getCatProfileState, type CatArchetype } from "../../services/catProfile";

/**
 * 飞入动效：创建临时圆点从 ResultCard 位置飞向灵感池入口（per D-09, D-10）
 * 使用 Web Animations API（iOS 13.4+ 支持）
 */
function triggerFlyAnimation(
  type: "idea" | "task",
  size?: "small" | "large"
) {
  const cardEl = document.querySelector("[data-result-card]") as HTMLElement;
  const targetEl = document.querySelector("[data-inspiration-pool-btn]") as HTMLElement;
  if (!cardEl || !targetEl) return;

  const from = cardEl.getBoundingClientRect();
  const to = targetEl.getBoundingClientRect();

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  // 碎片任务粉色 #F0A0C0（与橙色/薰衣草三色区分）
  const color = type === "idea" ? "#FFB060" : size === "large" ? "#B8A0E8" : "#F0A0C0";

  const dot = document.createElement("div");
  dot.style.cssText = `
    position: fixed;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: ${color};
    left: ${from.left + from.width / 2 - 6}px;
    top: ${from.top + from.height / 2 - 6}px;
    z-index: 9999;
    pointer-events: none;
  `;
  document.body.appendChild(dot);

  dot.animate([
    { transform: "translate(0, 0) scale(1)", opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(0.7)`, opacity: 0.9 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0 },
  ], {
    duration: 400,
    easing: "cubic-bezier(0.4, 0, 0.2, 1)",
    fill: "forwards",
  });

  setTimeout(() => dot.remove(), 450);
}

interface CaptureOverlayProps {
  isOpen: boolean;
}

export function CaptureOverlay({ isOpen }: CaptureOverlayProps) {
  const {
    phase,
    transcript,
    draft,
    errorMessage,
    setPhase,
    setTranscript,
    setDraft,
    setErrorMessage,
    reset: resetStore,
  } = useCaptureStore();

  const closeOverlay = useOverlayStore((s) => s.closeOverlay);
  const openOverlay = useOverlayStore((s) => s.openOverlay);

  const {
    transcript: speechTranscript,
    listening,
    browserSupportsSpeechRecognition,
    resetTranscript,
  } = useSpeechRecognition();

  const [textInputExpanded, setTextInputExpanded] = useState(false);
  const [catArchetype, setCatArchetype] = useState<CatArchetype>(() => getCatProfileState().cat.archetype);

  // 防止录音停止 effect 重复触发（per Research Pitfall 1）
  const didProcessRef = useRef(false);
  // 追踪 listening 是否曾经为 true，避免 startListening 异步导致的误触发
  const wasListeningRef = useRef(false);

  // --- Effect 1: 追踪 listening 状态 + 录音停止 → 进入 thinking ---
  useEffect(() => {
    if (listening) {
      wasListeningRef.current = true;
    }

    // 只在 listening 从 true→false 时处理（确认录音确实发生过）
    if (phase === "recording" && !listening && wasListeningRef.current) {
      if (didProcessRef.current) return;
      didProcessRef.current = true;

      const text = speechTranscript.trim();
      if (text) {
        setTranscript(text);
        setPhase("thinking");
        runClassify(text);
      } else {
        // 空内容静默回退 idle
        setPhase("idle");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, phase]);

  // --- Effect 2: overlay 关闭时 reset（per Research Pitfall 7）---
  const prevIsOpenRef = useRef(isOpen);
  useEffect(() => {
    if (prevIsOpenRef.current && !isOpen) {
      // 从 open → close
      SpeechRecognition.stopListening();
      resetStore();
      resetTranscript();
      setTextInputExpanded(false);
      didProcessRef.current = false;
      wasListeningRef.current = false;
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, resetStore, resetTranscript]);

  useEffect(() => {
    if (isOpen) {
      setCatArchetype(getCatProfileState().cat.archetype);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ cat: { archetype: CatArchetype } }>;
      setCatArchetype(customEvent.detail.cat.archetype);
    };

    window.addEventListener("iflow-cat-profile-updated", handleProfileUpdate);
    return () => window.removeEventListener("iflow-cat-profile-updated", handleProfileUpdate);
  }, []);

  // --- AI 分类核心逻辑 ---
  async function runClassify(text: string) {
    if (!isAIConfigured()) {
      setErrorMessage("还没配好大模型呢，先去设置看看？");
      setPhase("error");
      return;
    }

    try {
      const result = await classifyCapture(text);
      setDraft({
        content: result.content,
        classification: result.type,
        size: result.size,
        importance: result.importance,
        urgency: result.urgency,
        shortLabel: result.shortLabel,
      });
      setPhase("result");
    } catch {
      setErrorMessage("呵呵，我没听懂...先帮你存下来吧！");
      setPhase("error");
    }
  }

  // --- 麦克风按钮点击 ---
  const handleMicClick = () => {
    if (phase === "recording") {
      SpeechRecognition.stopListening();
    } else if (phase === "idle") {
      didProcessRef.current = false;
      wasListeningRef.current = false;
      resetTranscript();
      SpeechRecognition.startListening({ language: "zh-CN", continuous: true });
      setPhase("recording");
    }
  };

  // --- 文字输入提交 ---
  const handleTextSubmit = (text: string) => {
    setTranscript(text);
    setPhase("thinking");
    runClassify(text);
  };

  // --- 收下按钮（result → saved）---
  const handleConfirm = async () => {
    if (!draft) return;

    if (draft.classification === "idea") {
      const shouldTriggerOpenClaw = isOpenClawConfigured();
      const ideaId = await db.ideas.add({
        content: draft.content,
        rawTranscript: transcript,
        createdAt: Date.now(),
        status: "active",
        openclawResearchStatus: shouldTriggerOpenClaw ? "pending" : "skipped",
        importance: draft.importance ?? 0.5,
        urgency: draft.urgency ?? 0.5,
        shortLabel: draft.shortLabel ?? draft.content.slice(0, 5),
      });
      if (shouldTriggerOpenClaw) {
        // fire-and-forget: 触发 OpenClaw 调研（per CAPT-04）
        triggerOpenClawResearch(ideaId as number, draft.content);
        syncOpenClawMemory({
          type: "idea_captured",
          title: draft.shortLabel ?? "新灵感",
          summary: "记录了一条灵感",
          detail: draft.content,
          metadata: {
            ideaId,
            source: "capture_overlay",
          },
        });
      }
    } else {
      await db.tasks.add({
        content: draft.content,
        rawTranscript: transcript,
        size: draft.size ?? "small",
        createdAt: Date.now(),
        status: "pending",
        importance: draft.importance ?? 0.5,
        urgency: draft.urgency ?? 0.5,
        shortLabel: draft.shortLabel ?? draft.content.slice(0, 5),
      });
    }

    // 先触发飞入动效（ResultCard 仍在 DOM 中，可获取位置）per D-09
    triggerFlyAnimation(draft.classification, draft.size);

    setPhase("saved");
    // 动效 400ms + 缓冲 100ms = 500ms 后关闭 per D-10
    setTimeout(() => {
      closeOverlay();
    }, 500);
  };

  // --- 切换分类（result 页次要操作）---
  const handleToggleType = () => {
    if (!draft) return;
    setDraft({
      ...draft,
      classification: draft.classification === "idea" ? "task" : "idea",
    });
  };

  const handleEditDraftContent = (content: string) => {
    if (!draft) return;
    setDraft({
      ...draft,
      content,
      shortLabel: content.slice(0, 5),
    });
  };

  // --- 错误页"先存下来"---
  const handleSaveError = async () => {
    await db.ideas.add({
      content: transcript,
      rawTranscript: transcript,
      createdAt: Date.now(),
      status: "active",
      openclawResearchStatus: "skipped",
    });
    setPhase("saved");
    setTimeout(() => {
      closeOverlay();
    }, 500);
  };

  // --- SpeechBubble 文案映射 ---
  const bubbleText = (() => {
    switch (phase) {
      case "idle":
        return "有什么想告诉我的吗？";
      case "recording": {
        const live = speechTranscript.trim();
        return live || "我在听呢...";
      }
      case "thinking":
        return "让我想想...";
      case "result":
        if (draft?.classification === "idea") return "这听起来是个 Idea 呢！";
        if (draft?.size === "large") return "这是个专注任务呢～ 需要好好拆解一下";
        return "这是个碎片任务～ 很快就能搞定";
      case "error":
        return errorMessage || "呵呵，出了点问题...";
      case "saved":
        return "收到啦！";
      default:
        return "...";
    }
  })();

  const bubbleVariant = (() => {
    if (phase === "thinking") return "thinking";
    if (phase === "recording" && speechTranscript.trim()) return "transcript";
    return "default";
  })();

  const showMicButton = browserSupportsSpeechRecognition;
  const isRecording = phase === "recording";

  return (
    <OverlayBase isOpen={isOpen}>
      {/* 左下：灵感池入口 */}
      <div className="absolute bottom-4 left-4 z-20" data-inspiration-pool-btn>
        <IconButton label="灵感池" onClick={() => openOverlay("inspirationPool")} />
      </div>
      <div className="flex flex-col items-center h-full px-6 pt-10 pb-6 gap-4">

        {/* 顶部：SpeechBubble 对话气泡 */}
        <div className="w-full flex justify-center">
          <SpeechBubble
            text={bubbleText}
            variant={bubbleVariant}
            useDisplayFont={phase !== "result"}
          />
        </div>

        {/* 中间：真实 3D 猫预览 */}
        <div className="flex-shrink-0 pointer-events-none">
          <LazyCatPreview3D
            archetype={catArchetype}
            size={220}
            showHint={false}
            cameraY={0.5}
            cameraZ={7.6}
            cameraFov={23}
            diskY={-1.36}
            diskRadius={2}
            catHeight={1.58}
            catY={-0.58}
            catZ={-0.92}
          />
        </div>

        {/* 操作区：根据 phase 显示不同内容 */}
        <div className="relative z-10 flex-1 w-full flex flex-col items-center justify-center gap-4">

          {/* idle / recording: MicButton + TextInput */}
          {(phase === "idle" || phase === "recording") && (
            <>
              {showMicButton && (
                <MicButton
                  isListening={isRecording}
                  onClick={handleMicClick}
                  disabled={false}
                />
              )}

              {/* 文字 fallback（录音中隐藏，或不支持语音时主入口）*/}
              {!isRecording && (
                <div className="w-full max-w-xs">
                  <TextInput
                    onSubmit={handleTextSubmit}
                    isExpanded={textInputExpanded || !showMicButton}
                    onToggle={() => setTextInputExpanded((v) => !v)}
                  />
                </div>
              )}
            </>
          )}

          {/* thinking: 猫咪已在上方，无额外操作 */}
          {phase === "thinking" && (
            <p
              className="text-xs font-light"
              style={{ color: "var(--color-text-secondary)" }}
            >
              AI 分析中...
            </p>
          )}

          {/* result: ResultCard */}
          {phase === "result" && draft && (
            <div className="relative z-20 w-full max-w-xs" data-result-card>
              <ResultCard
                classification={draft.classification}
                content={draft.content}
                catMessage={bubbleText}
              size={draft.size}
              onConfirm={handleConfirm}
              onToggleType={handleToggleType}
              onEditContent={handleEditDraftContent}
            />
          </div>
        )}

          {/* error: 安慰提示 + 操作按钮 */}
          {phase === "error" && (
            <div className="w-full max-w-xs flex flex-col gap-3">
              <button
                onClick={handleSaveError}
                className="w-full py-3 rounded-xl font-light"
                style={{
                  background: "rgba(255, 255, 255, 0.12)",
                  color: "var(--color-text-primary)",
                }}
              >
                先帮你存下来
              </button>
              <button
                onClick={() => {
                  setPhase("idle");
                  resetTranscript();
                }}
                className="w-full text-xs font-light text-center py-2 select-none rounded-lg transition-colors cursor-pointer"
                style={{ color: "var(--color-text-secondary)" }}
              >
                再试一次
              </button>
            </div>
          )}

          {/* saved: 收到啦！气泡已在顶部，无额外操作 */}
          {phase === "saved" && null}

        </div>
      </div>
    </OverlayBase>
  );
}
