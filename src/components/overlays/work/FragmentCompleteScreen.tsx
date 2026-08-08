import { useEffect, useRef, useState } from "react";
import { useWorkStore } from "../../../store/workStore";
import { usePetStore, FISH_SMALL_TASK } from "../../../store/petStore";
import { useOverlayStore } from "../../../store/overlayStore";
import { db } from "../../../db/index";
import { CatPreview3D } from "../../space/CatPreview3D";
import { SpeechBubble } from "../../capture/SpeechBubble";
import { RewardAnimation } from "./RewardAnimation";
import { isOpenClawConfigured, syncOpenClawMemory } from "../../../services/openclaw";
import { useSelectedCatArchetype } from "../../../hooks/useSelectedCatArchetype";

/**
 * FragmentCompleteScreen — 碎片任务完成界面（per D-16, FRAG-04）
 * mount 时: 标记任务 done + addFish(FISH_SMALL_TASK)
 * 展示: 猫咪开心 + 小鱼干飘落 + 回到空间按钮（延迟 1.5s 出现）
 */
export function FragmentCompleteScreen() {
  const recommendedTask = useWorkStore((s) => s.recommendedTask);
  const fragmentActivity = useWorkStore((s) => s.fragmentActivity);
  const reset = useWorkStore((s) => s.reset);
  const catStage = usePetStore((s) => s.catStage);
  const addFish = usePetStore((s) => s.addFish);
  const closeOverlay = useOverlayStore((s) => s.closeOverlay);
  const catArchetype = useSelectedCatArchetype();

  const [buttonVisible, setButtonVisible] = useState(false);
  const [showReward, setShowReward] = useState(true);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [showPhotoPrompt, setShowPhotoPrompt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const adhdTaskIdRef = useRef<number | null>(null);
  const effectRan = useRef(false);

  // mount 时执行副作用
  useEffect(() => {
    // Dexie 写入和 addFish 只执行一次（StrictMode 防重复）
    if (!effectRan.current) {
      effectRan.current = true;
      addFish(FISH_SMALL_TASK);

      if (recommendedTask?.id != null) {
        db.tasks.update(recommendedTask.id, {
          status: "done",
          fishEarned: FISH_SMALL_TASK,
          completedAt: Date.now(),
        });
        if (isOpenClawConfigured()) {
          syncOpenClawMemory({
            type: "task_completed",
            title: recommendedTask.shortLabel ?? recommendedTask.content.slice(0, 8),
            summary: "完成了一个任务",
            detail: recommendedTask.content,
            metadata: {
              taskId: recommendedTask.id,
              source: "fragment_complete_screen",
              sessionType: "fragment",
            },
          });
        }
      } else if (fragmentActivity) {
        db.tasks.add({
          content: fragmentActivity.title,
          size: "small",
          status: "done",
          estimatedMinutes: fragmentActivity.durationMinutes,
          createdAt: Date.now(),
          completedAt: Date.now(),
          fishEarned: FISH_SMALL_TASK,
        }).then((id) => {
          adhdTaskIdRef.current = id ?? null;
        });
        if (isOpenClawConfigured()) {
          syncOpenClawMemory({
            type: "task_completed",
            title: fragmentActivity.title,
            summary: "完成了一个任务",
            detail: fragmentActivity.title,
            metadata: {
              source: "fragment_complete_screen",
              sessionType: "fragment_activity",
              durationMinutes: fragmentActivity.durationMinutes,
            },
          });
        }
      }
    }

    // 按钮延迟 1.5s 出现
    const buttonTimer = setTimeout(() => setButtonVisible(true), 1500);

    // 照片引导延迟 2.5s 出现
    const photoTimer = setTimeout(() => setShowPhotoPrompt(true), 2500);

    return () => {
      clearTimeout(buttonTimer);
      clearTimeout(photoTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // base64 不需要 revokeObjectURL 清理

  const handleBack = () => {
    reset();
    closeOverlay();
  };

  return (
    <div className="relative h-full flex flex-col items-center justify-center">
      <style>{`
        @keyframes fragmentButtonIn {
          0%   { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <CatPreview3D
        archetype={catArchetype}
        size={180}
        showHint={false}
        cameraY={0.52}
        cameraZ={7.55}
        cameraFov={23}
        diskY={-1.36}
        diskRadius={1.92}
        diskOpacity={0.4}
        catHeight={1.52}
        catY={-0.58}
        catZ={-0.92}
        idleAnimation="jump"
      />

      <div
        className="mt-6 font-display"
        style={{
          color: "var(--color-text-primary)",
          fontSize: "1.05rem",
          fontWeight: 600,
          lineHeight: 1.4,
        }}
      >
        做得好～
      </div>

      {/* +1 小鱼干文字 */}
      <div
        style={{
          marginTop: 12,
          color: "rgba(137, 88, 26, 0.96)",
          fontSize: "0.85rem",
          fontWeight: 300,
        }}
      >
        +{FISH_SMALL_TASK} 条小鱼干
      </div>

      {/* 猫咪成长检测 */}
      {catStage === "adult" && (
        <div
          style={{
            marginTop: 6,
            color: "var(--color-text-secondary)",
            fontSize: "0.8rem",
            fontWeight: 300,
          }}
        >
          猫咪长大了！
        </div>
      )}

      {/* 照片引导（延迟 2.5s 出现）：气泡 + 上传区 */}
      {showPhotoPrompt && (
        <div
          style={{
            marginTop: 16,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            animation: "fragmentButtonIn 0.4s ease forwards",
          }}
        >
          <SpeechBubble text="要不要拍张照片记录一下~" useDisplayFont />

          {/* 上传图标 / 缩略图 */}
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              border: photoUrl ? "none" : "1.5px dashed rgba(129, 105, 77, 0.2)",
              background: photoUrl ? "transparent" : "rgba(255, 248, 238, 0.72)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              overflow: "hidden",
              transition: "all 200ms ease",
            }}
          >
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="完成记录"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 12,
                  objectFit: "cover",
                  border: "1px solid rgba(129, 105, 77, 0.12)",
                }}
              />
            ) : (
              <svg
                width="28"
                height="28"
                viewBox="0 0 64 48"
                fill="rgba(168, 164, 158, 0.9)"
                aria-hidden="true"
              >
                <path d="M10 10h8l4-6h20l4 6h8c5.5 0 10 4.5 10 10v18c0 5.5-4.5 10-10 10H10C4.5 48 0 43.5 0 38V20c0-5.5 4.5-10 10-10Z" />
                <path
                  d="M32 16c9.94 0 18 8.06 18 18s-8.06 18-18 18-18-8.06-18-18 8.06-18 18-18Zm0 8.5A9.5 9.5 0 1 0 32 43.5 9.5 9.5 0 0 0 32 24.5Z"
                  fill="rgba(248, 246, 242, 0.94)"
                />
                <circle cx="52" cy="16" r="3.2" fill="rgba(248, 246, 242, 0.94)" />
                <rect x="8" y="5" width="8" height="7" rx="2" ry="2" />
              </svg>
            )}
          </div>

          {photoUrl && (
            <span
              style={{
                color: "var(--color-text-secondary)",
                fontSize: "0.8rem",
                fontWeight: 300,
              }}
            >
              已记录
            </span>
          )}
        </div>
      )}

      {/* 隐藏 file input（由照片引导气泡触发） */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const img = new Image();
          const blobUrl = URL.createObjectURL(file);
          img.onload = () => {
            URL.revokeObjectURL(blobUrl);
            const MAX = 800;
            let w = img.width;
            let h = img.height;
            if (w > MAX || h > MAX) {
              if (w > h) { h = Math.round(h * (MAX / w)); w = MAX; }
              else { w = Math.round(w * (MAX / h)); h = MAX; }
            }
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d")!;
            ctx.drawImage(img, 0, 0, w, h);
            const base64 = canvas.toDataURL("image/jpeg", 0.7);
            setPhotoUrl(base64);
            // 持久化到 Dexie
            const taskId = recommendedTask?.id ?? adhdTaskIdRef.current;
            if (taskId != null) {
              db.tasks.update(taskId, { photoData: base64 });
            }
          };
          img.src = blobUrl;
        }}
      />

      {/* 小鱼干飘落动效 */}
      <RewardAnimation
        show={showReward}
        fishCount={FISH_SMALL_TASK}
        onComplete={() => {
          setShowReward(false);
        }}
      />

      {/* 回到空间按钮（延迟 1.5s 出现） */}
      {buttonVisible && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 24,
            right: 24,
            animation: "fragmentButtonIn 0.4s ease forwards",
          }}
        >
          <button
            onClick={handleBack}
            style={{
              width: "100%",
              borderRadius: 12,
              padding: "12px 0",
              fontWeight: 300,
              fontSize: "0.95rem",
              background: "rgba(255, 176, 96, 0.2)",
              color: "rgba(86, 53, 18, 0.96)",
              border: "none",
              cursor: "pointer",
            }}
          >
            回到空间
          </button>
        </div>
      )}
    </div>
  );
}
