import { useState, useCallback, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CatBubbleMenu } from "./CatBubbleMenu";
import { IconButton } from "../ui/IconButton";
import { SpeechBubble } from "../capture/SpeechBubble";
import { useOverlayStore } from "../../store/overlayStore";
import { useWorkStore } from "../../store/workStore";
import { useOpenClawStore } from "../../store/openclawStore";
import { db } from "../../db";
import { isOpenClawConfigured, syncOpenClawMemory } from "../../services/openclaw";

const HOME_BGM_STORAGE_KEY = "iflow_home_bgm_muted";
const HOME_BGM_PATH = "/ui-assets/audio/home-bgm.mp3";

function getPushedIds(): Set<number> {
  const raw = localStorage.getItem("iflow_openclaw_pushed_ids");
  if (!raw) return new Set();
  try {
    return new Set(JSON.parse(raw) as number[]);
  } catch {
    return new Set();
  }
}

function addPushedId(id: number) {
  const ids = getPushedIds();
  ids.add(id);
  localStorage.setItem("iflow_openclaw_pushed_ids", JSON.stringify([...ids]));
}

function getInitialMutedState() {
  return localStorage.getItem(HOME_BGM_STORAGE_KEY) === "true";
}

function PawIcon({ className = "", color = "rgba(108, 94, 84, 0.88)" }: { className?: string; color?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="7" cy="7.2" r="1.95" fill={color} />
      <circle cx="12" cy="5.6" r="2.05" fill={color} />
      <circle cx="17" cy="7.2" r="1.95" fill={color} />
      <circle cx="19.2" cy="11.8" r="1.75" fill={color} />
      <path
        d="M12 10.3C9.3 10.3 7.2 12.1 7.2 14.4C7.2 16.8 9.3 18.8 12 18.8C14.7 18.8 16.8 16.8 16.8 14.4C16.8 12.1 14.7 10.3 12 10.3Z"
        fill={color}
      />
    </svg>
  );
}

export function HomeSpace({ homeReady }: { homeReady: boolean }) {
  const activeOverlay = useOverlayStore((s) => s.activeOverlay);
  const openOverlay = useOverlayStore((s) => s.openOverlay);
  const openOpenClawResult = useOverlayStore((s) => s.openOpenClawResult);
  const startSession = useWorkStore((s) => s.startSession);
  const setDirectInput = useWorkStore((s) => s.setDirectInput);
  const openClawBubble = useOpenClawStore((s) => s.bubble);
  const clearOpenClawBubble = useOpenClawStore((s) => s.clearBubble);

  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [pushedIds, setPushedIds] = useState(() => getPushedIds());
  const [bgmMuted, setBgmMuted] = useState(() => getInitialMutedState());
  const [catPointer, setCatPointer] = useState({ visible: false, x: 0, y: 0 });

  const pendingResult = useLiveQuery(async () => {
    const all = await db.ideas
      .where("openclawResearchStatus")
      .equals("done")
      .toArray();
    return all.find((i) => i.id != null && !pushedIds.has(i.id)) ?? null;
  }, [pushedIds]);

  useEffect(() => {
    if (!openClawBubble || openClawBubble.action !== "none") return;
    const timer = window.setTimeout(() => {
      clearOpenClawBubble();
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [clearOpenClawBubble, openClawBubble]);

  useEffect(() => {
    localStorage.setItem(HOME_BGM_STORAGE_KEY, bgmMuted ? "true" : "false");
  }, [bgmMuted]);

  useEffect(() => {
    const audio = document.getElementById("iflow-home-bgm") as HTMLAudioElement | null;
    if (!audio) return;

    const playAudio = () => {
      if (!homeReady || bgmMuted) return;
      audio.volume = 0.42;
      void audio.play().catch(() => {});
    };

    if (bgmMuted) {
      audio.pause();
      return;
    }

    playAudio();

    const handleHomeEntered = () => {
      playAudio();
    };

    window.addEventListener("iflow-home-entered", handleHomeEntered);
    return () => window.removeEventListener("iflow-home-entered", handleHomeEntered);
  }, [bgmMuted, homeReady]);

  useEffect(() => {
    const handleRealCatClick = () => {
      if (activeOverlay) return;
      setBubbleVisible(true);
    };

    window.addEventListener("iflow-real-cat-click", handleRealCatClick);
    return () => window.removeEventListener("iflow-real-cat-click", handleRealCatClick);
  }, [activeOverlay]);

  useEffect(() => {
    const handleRealCatApproach = () => {
      if (activeOverlay) return;
      setBubbleVisible(false);
    };

    window.addEventListener("iflow-real-cat-approach", handleRealCatApproach);
    return () => window.removeEventListener("iflow-real-cat-approach", handleRealCatApproach);
  }, [activeOverlay]);

  useEffect(() => {
    const handleCatHover = (event: Event) => {
      if (activeOverlay) {
        setCatPointer({ visible: false, x: 0, y: 0 });
        return;
      }
      const detail = (event as CustomEvent<{ visible: boolean; x: number; y: number }>).detail;
      if (!detail) return;
      setCatPointer(detail.visible ? { visible: true, x: detail.x, y: detail.y } : { visible: false, x: 0, y: 0 });
    };

    window.addEventListener("iflow-real-cat-hover", handleCatHover);
    return () => window.removeEventListener("iflow-real-cat-hover", handleCatHover);
  }, [activeOverlay]);

  const handlePushClick = useCallback(() => {
    if (openClawBubble?.action === "open_result" && openClawBubble.ideaId) {
      addPushedId(openClawBubble.ideaId);
      setPushedIds(getPushedIds());
      clearOpenClawBubble();
      openOpenClawResult(openClawBubble.ideaId);
      return;
    }

    if (openClawBubble?.action === "open_cat_profile") {
      clearOpenClawBubble();
      openOverlay("catProfile");
      return;
    }

    if (pendingResult?.id) {
      addPushedId(pendingResult.id);
      setPushedIds(getPushedIds());
      openOpenClawResult(pendingResult.id);
    }
  }, [
    clearOpenClawBubble,
    openClawBubble,
    openOpenClawResult,
    openOverlay,
    pendingResult,
  ]);

  const handleChooseLong = () => {
    setBubbleVisible(false);
    startSession("long");
    openOverlay("work");
  };

  const handleChooseShort = () => {
    setBubbleVisible(false);
    startSession("short");
    openOverlay("work");
  };

  const handleFocusCat = () => {
    window.dispatchEvent(new Event("iflow-focus-cat"));
  };

  const handleDirectInput = async (content: string) => {
    setBubbleVisible(false);
    // 先将任务写入 db.tasks，确保后续完成时有记录可更新
    const id = await db.tasks.add({
      content,
      size: "large",
      createdAt: Date.now(),
      status: "pending",
    });

    if (isOpenClawConfigured()) {
      syncOpenClawMemory({
        type: "conversation",
        title: "猫咪对话",
        summary: "记录了一次猫咪对话输入",
        detail: content,
        metadata: {
          taskId: id,
          source: "cat_bubble_direct_input",
        },
      });
    }

    const task = await db.tasks.get(id);
    setDirectInput(content, task ?? null);
    openOverlay("work");
  };

  const handleCatHotspotEnter = (x: number, y: number) => {
    if (activeOverlay) return;
    setCatPointer({ visible: true, x, y });
  };

  const handleCatHotspotLeave = () => {
    setCatPointer({ visible: false, x: 0, y: 0 });
  };

  const handleCatHotspotClick = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (activeOverlay) return;
    setBubbleVisible(true);
    setCatPointer({
      visible: true,
      x: event.clientX,
      y: event.clientY,
    });
  };

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{
        background:
          "linear-gradient(180deg, rgba(255, 250, 243, 0.1) 0%, rgba(255, 247, 238, 0.02) 22%, rgba(255, 241, 235, 0.08) 100%)",
        pointerEvents: activeOverlay ? "none" : "auto",
      }}
      onClick={() => bubbleVisible && setBubbleVisible(false)}
    >
      {/* 左上：猫咪档案入口 per D-07 */}
      <div className="absolute top-6 left-4 z-20 rounded-[18px] border border-[rgba(190,176,160,0.42)] bg-[rgba(255,250,245,0.42)] px-1 py-1 backdrop-blur-md shadow-[0_10px_30px_rgba(97,79,63,0.08)]">
        <IconButton label="猫咪档案" onClick={() => openOverlay("catProfile")} />
      </div>

      <div className="absolute top-6 right-4 z-20">
        <button
          type="button"
          onClick={() => setBgmMuted((prev) => !prev)}
          data-ui-interactive="true"
          aria-label={bgmMuted ? "开启背景音乐" : "关闭背景音乐"}
          className="flex h-10 w-10 items-center justify-center rounded-[16px] border border-[rgba(190,176,160,0.42)] bg-[rgba(255,250,245,0.42)] backdrop-blur-md shadow-[0_10px_30px_rgba(97,79,63,0.08)] transition-opacity hover:opacity-100"
          style={{ opacity: bgmMuted ? 0.72 : 0.92 }}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 14.5V9.5C5 8.95 5.45 8.5 6 8.5H8.6C8.84 8.5 9.08 8.41 9.26 8.24L12.74 5.01C13.38 4.42 14.4 4.87 14.4 5.74V18.26C14.4 19.13 13.38 19.58 12.74 18.99L9.26 15.76C9.08 15.59 8.84 15.5 8.6 15.5H6C5.45 15.5 5 15.05 5 14.5Z"
              fill="rgba(108, 94, 84, 0.88)"
            />
            {bgmMuted ? (
              <>
                <path
                  d="M17.2 8.2L21 12M21 12L17.2 15.8M21 12H15.8"
                  stroke="rgba(108, 94, 84, 0.88)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            ) : (
              <>
                <path
                  d="M17 9.2C17.93 9.94 18.5 10.95 18.5 12C18.5 13.05 17.93 14.06 17 14.8"
                  stroke="rgba(108, 94, 84, 0.88)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M18.9 7.2C20.35 8.49 21.2 10.2 21.2 12C21.2 13.8 20.35 15.51 18.9 16.8"
                  stroke="rgba(108, 94, 84, 0.62)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </>
            )}
          </svg>
        </button>
      </div>

      <audio id="iflow-home-bgm" src={HOME_BGM_PATH} loop preload="auto" playsInline />

      {/* 上方空白区域 + 今日提示文字（per 设计稿 Screen 1: 大字目标文本） */}
      <div
        className="pointer-events-none flex-1 flex flex-col items-center justify-center z-20 pt-24"
        style={{ opacity: bubbleVisible || activeOverlay === "catProfile" ? 0 : 1 }}
      >
        <div
          className="pointer-events-auto rounded-[28px] border border-[rgba(198,184,169,0.42)] bg-[rgba(255,250,245,0.42)] px-8 py-6 text-center backdrop-blur-md shadow-[0_18px_36px_rgba(88,71,56,0.08)]"
          onClick={(e) => e.stopPropagation()}
            >
              <p className="text-text-primary text-xl font-light tracking-wide font-display">今天想做点什么？</p>
              <div className="mt-2 flex items-center justify-center gap-3">
                <p className="text-text-secondary text-sm font-light">点击猫咪开始</p>
                <button
              type="button"
              onClick={handleFocusCat}
              data-ui-interactive="true"
              aria-label="一键转向猫咪"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(190,176,160,0.42)] bg-[rgba(255,250,245,0.62)] backdrop-blur-md shadow-[0_8px_22px_rgba(97,79,63,0.08)] transition-transform hover:scale-105"
            >
                <PawIcon className="h-4 w-4" color="rgba(108, 94, 84, 0.72)" />
              </button>
            </div>
          </div>
        </div>

      {/* 猫咪居中偏下（主入口）per D-05 */}
      <div className="relative flex items-center justify-center pb-32 z-20">
        {/* OpenClaw 调研推送气泡 per D-07；与菜单气泡不重叠 per D-04 */}
        {(openClawBubble || pendingResult) && !bubbleVisible && (
          <div
            className="absolute z-30 cursor-pointer"
            style={{
              bottom: "calc(100% - 24px)",
              left: "calc(50% - 52px)",
              transform: "translate(-50%, 0)",
            }}
            onClick={handlePushClick}
          >
            <SpeechBubble
              text={openClawBubble?.text ?? "我查到了一些有趣的东西~"}
              variant={openClawBubble?.variant ?? "default"}
            />
          </div>
        )}

        {/* 猫咪气泡菜单，绝对定位在猫咪上方 */}
        <div
          className="absolute z-40"
          style={{
            bottom: "calc(100% - 170px)",
            left: "50%",
            transform: "translateX(-50%)",
            pointerEvents: "auto",
          }}
          data-ui-interactive="true"
          onClick={(e) => e.stopPropagation()}
        >
          <CatBubbleMenu
            visible={bubbleVisible}
            onChooseLong={handleChooseLong}
            onChooseShort={handleChooseShort}
            onDirectInput={handleDirectInput}
          />
        </div>

        <div className="relative h-[260px] w-[260px]" aria-hidden="true">
          <button
            type="button"
            data-ui-interactive="true"
            aria-label="点击猫咪开始"
            className="absolute left-1/2 top-1/2 z-20 h-[168px] w-[168px] -translate-x-1/2 -translate-y-[46%] rounded-full"
            style={{
              background: "transparent",
              cursor: "pointer",
            }}
            onPointerEnter={(event) => handleCatHotspotEnter(event.clientX, event.clientY)}
            onPointerMove={(event) => handleCatHotspotEnter(event.clientX, event.clientY)}
            onPointerLeave={handleCatHotspotLeave}
            onClick={handleCatHotspotClick}
          />
        </div>
      </div>

      {catPointer.visible && (
        <div
          className="pointer-events-none fixed z-40"
          style={{
            left: catPointer.x,
            top: catPointer.y,
            transform: "translate(-50%, -50%)",
            opacity: 0.58,
          }}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(190,176,160,0.32)] bg-[rgba(255,250,245,0.48)] backdrop-blur-md shadow-[0_12px_30px_rgba(97,79,63,0.08)]">
            <PawIcon className="h-5 w-5" color="rgba(108, 94, 84, 0.88)" />
          </div>
        </div>
      )}

      {/* 左下：灵感入口 per D-01, D-06 */}
      <div className="absolute bottom-8 left-6 z-20 rounded-[18px] border border-[rgba(190,176,160,0.42)] bg-[rgba(255,250,245,0.42)] px-1 py-1 backdrop-blur-md shadow-[0_10px_30px_rgba(97,79,63,0.08)]">
        <IconButton label="灵感" onClick={() => openOverlay("capture")} />
      </div>

      {/* 右下：回顾入口 per D-06 */}
      <div className="absolute bottom-8 right-6 z-20 rounded-[18px] border border-[rgba(190,176,160,0.42)] bg-[rgba(255,250,245,0.42)] px-1 py-1 backdrop-blur-md shadow-[0_10px_30px_rgba(97,79,63,0.08)]">
        <IconButton label="回顾" onClick={() => openOverlay("review")} />
      </div>
    </div>
  );
}
