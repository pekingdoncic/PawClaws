import { useEffect, useRef, useState } from "react";
import { useWorkStore } from "../../../store/workStore";
import { usePetStore } from "../../../store/petStore";
import { useOverlayStore } from "../../../store/overlayStore";
import { db } from "../../../db/index";
import { CatPreview3D } from "../../space/CatPreview3D";
import { SpeechBubble } from "../../capture/SpeechBubble";
import { RewardAnimation } from "./RewardAnimation";
import { useSelectedCatArchetype } from "../../../hooks/useSelectedCatArchetype";

/**
 * CelebrationScreen — 全部完成庆祝界面（per D-12 Screen 4 规范，WORK-07）
 * 暖色彩虹绽放背景 + 猫咪 celebrating pose + 安静文字
 * 注意：不在此处 addFish，鱼已在 WorkingScreen 每步给完
 */
export function CelebrationScreen() {
  const steps = useWorkStore((s) => s.steps);
  const recommendedTask = useWorkStore((s) => s.recommendedTask);
  const reset = useWorkStore((s) => s.reset);
  const catStage = usePetStore((s) => s.catStage);
  const totalFish = usePetStore((s) => s.totalFish);
  const closeOverlay = useOverlayStore((s) => s.closeOverlay);
  const catArchetype = useSelectedCatArchetype();

  const [textVisible, setTextVisible] = useState(false);
  const [buttonVisible, setButtonVisible] = useState(false);
  const [showReward, setShowReward] = useState(true);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [showPhotoPrompt, setShowPhotoPrompt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 文字延迟 1s 淡入，按钮延迟 3s 出现（等庆祝动画播完），照片引导 3.5s
  useEffect(() => {
    const textTimer = setTimeout(() => setTextVisible(true), 1000);
    const buttonTimer = setTimeout(() => setButtonVisible(true), 3000);
    const photoTimer = setTimeout(() => setShowPhotoPrompt(true), 3500);
    return () => {
      clearTimeout(textTimer);
      clearTimeout(buttonTimer);
      clearTimeout(photoTimer);
    };
  }, []);

  const handleBack = () => {
    reset();
    closeOverlay();
  };

  const totalEarned = steps.length; // 每步 1 条，总计 = 步骤数

  return (
    <div className="relative h-full flex flex-col items-center justify-center overflow-hidden">
      <style>{`
        @keyframes warmBloom {
          0%   { opacity: 0; transform: scale(0.3); }
          30%  { opacity: 0.6; }
          70%  { opacity: 0.4; }
          100% { opacity: 0; transform: scale(2.5); }
        }
        @keyframes celebTextFadeIn {
          0%   { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes buttonSlideUp {
          0%   { opacity: 0; transform: translateY(12px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* 底层：暖色彩虹绽放背景（per Research Pattern 5, D-12）禁止彩纸/弹跳 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(255, 200, 100, 0.3) 0%, rgba(255, 150, 80, 0.2) 40%, transparent 70%)",
            animation: "warmBloom 3s ease-out forwards",
            pointerEvents: "none",
          }}
        />
      </div>

      <CatPreview3D
        archetype={catArchetype}
        size={210}
        showHint={false}
        cameraY={0.52}
        cameraZ={7.55}
        cameraFov={23}
        diskY={-1.36}
        diskRadius={2}
        diskOpacity={0.42}
        catHeight={1.58}
        catY={-0.58}
        catZ={-0.92}
        idleAnimation="jump"
      />

      {/* 顶层：安静文字 */}
      <div
        className="mt-6 flex flex-col items-center gap-3"
        style={{
          opacity: textVisible ? 1 : 0,
          animation: textVisible ? "celebTextFadeIn 0.8s ease forwards" : "none",
        }}
      >
        <SpeechBubble text="做得好呀～ 休息一下吧" useDisplayFont />

        {/* 小鱼干总计展示（鱼已在 WorkingScreen 逐步给完，此处只展示） */}
        <div
          style={{
            color: "var(--color-accent-warm)",
            fontSize: "0.85rem",
            fontWeight: 300,
            marginTop: 4,
          }}
        >
          获得了 {totalEarned} 条小鱼干
        </div>

        {/* 猫咪成长检测 */}
        {catStage === "adult" && (
          <div
            style={{
              color: "var(--color-text-secondary)",
              fontSize: "0.8rem",
              fontWeight: 300,
            }}
          >
            猫咪长大了！
          </div>
        )}

        {/* 累计鱼干展示 */}
        <div
          style={{
            color: "var(--color-text-secondary)",
            fontSize: "0.75rem",
            fontWeight: 300,
          }}
        >
          累计 {totalFish} 条
        </div>
      </div>

      {/* 照片引导（延迟 3.5s 出现）：气泡 + 上传区 */}
      {showPhotoPrompt && (
        <div
          style={{
            marginTop: 16,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            animation: "celebTextFadeIn 0.4s ease forwards",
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
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="rgba(114, 92, 68, 0.52)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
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

      {/* 隐藏 file input */}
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
            if (recommendedTask?.id != null) {
              db.tasks.update(recommendedTask.id, { photoData: base64 });
            }
          };
          img.src = blobUrl;
        }}
      />

      {/* 小鱼干飘落视觉效果（仅展示，已在 WorkingScreen 逐步给完） */}
      <RewardAnimation
        show={showReward}
        fishCount={totalEarned}
        onComplete={() => setShowReward(false)}
      />

      {/* 底部按钮：延迟 3s 出现 */}
      {buttonVisible && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 24,
            right: 24,
            animation: "buttonSlideUp 0.4s ease forwards",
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
              background: "rgba(255, 184, 116, 0.86)",
              color: "rgba(54, 35, 12, 0.88)",
              border: "1px solid rgba(195, 138, 61, 0.14)",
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
