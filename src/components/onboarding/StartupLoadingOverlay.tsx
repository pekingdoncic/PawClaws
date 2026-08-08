import { useEffect, useMemo, useRef, useState } from "react";

type LoadingStatus = "idle" | "importing" | "loading" | "processing" | "ready" | "error";

interface StartupLoadingOverlayProps {
  visible: boolean;
  status: LoadingStatus;
  message: string;
}

const STATUS_TARGET: Record<LoadingStatus, number> = {
  idle: 8,
  importing: 28,
  loading: 52,
  processing: 78,
  ready: 100,
  error: 100,
};

const HOME_LOADING_VIDEO = "/ui-assets/video/home-loop.mp4";

function PawIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="7" cy="7.2" r="1.95" fill="currentColor" />
      <circle cx="12" cy="5.6" r="2.05" fill="currentColor" />
      <circle cx="17" cy="7.2" r="1.95" fill="currentColor" />
      <circle cx="19.2" cy="11.8" r="1.75" fill="currentColor" />
      <path
        d="M12 10.3C9.3 10.3 7.2 12.1 7.2 14.4C7.2 16.8 9.3 18.8 12 18.8C14.7 18.8 16.8 16.8 16.8 14.4C16.8 12.1 14.7 10.3 12 10.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

function LoadingPawTrail() {
  return (
    <div className="mt-6 flex items-center justify-center gap-2">
      {Array.from({ length: 7 }).map((_, index) => (
        <span
          key={`paw-${index}`}
          className="inline-flex animate-pulse text-[#7b6a5b]"
          style={{
            opacity: 0.24 + index * 0.08,
            transform: `translateY(${index % 2 === 0 ? 0 : 4}px) rotate(${index % 2 === 0 ? -10 : 8}deg)`,
            animationDelay: `${index * 120}ms`,
          }}
        >
          <PawIcon className="h-4 w-4" />
        </span>
      ))}
    </div>
  );
}

export function StartupLoadingOverlay({ visible, status, message }: StartupLoadingOverlayProps) {
  const targetProgress = useMemo(() => STATUS_TARGET[status], [status]);
  const [progress, setProgress] = useState(targetProgress);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setProgress((current) => {
        const next = current + (targetProgress - current) * 0.08;
        return Math.abs(next - targetProgress) < 0.35 ? targetProgress : next;
      });
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [targetProgress]);

  useEffect(() => {
    if (!visible) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    void video.play().catch(() => {});
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-[90] flex items-center justify-center"
      style={{
        background:
          "radial-gradient(circle at 50% 38%, rgba(255, 255, 255, 0.84) 0%, rgba(252, 244, 232, 0.72) 38%, rgba(245, 233, 218, 0.58) 100%)",
        backdropFilter: "blur(18px)",
      }}
    >
      <div className="flex w-[min(92vw,420px)] flex-col items-center rounded-[28px] border border-white/50 bg-white/35 px-6 py-8 text-center shadow-[0_18px_48px_rgba(85,61,33,0.12)]">
        <div className="mb-4 flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border border-white/50 bg-gradient-to-br from-white/70 via-[#fff0dd]/75 to-[#ffd5bf]/80 shadow-[0_12px_30px_rgba(255,193,159,0.28)]">
          <video
            ref={videoRef}
            className="h-full w-full object-cover opacity-95"
            src={HOME_LOADING_VIDEO}
            autoPlay
            loop
            muted
            playsInline
            controls={false}
            controlsList="nodownload noplaybackrate noremoteplayback"
            disablePictureInPicture
            preload="auto"
            tabIndex={-1}
            aria-hidden="true"
            style={{ pointerEvents: "none" }}
          />
        </div>

        <div className="text-[12px] tracking-[0.34em] text-[#8f7d6a]">LOADING</div>
        <div className="mt-3 text-[20px] font-medium text-[#40362d]">花园正在加载</div>
        <div className="mt-2 text-[14px] leading-6 text-[#6d5f52]">{message}</div>

        <div className="mt-6 w-full">
          <div className="h-2 overflow-hidden rounded-full bg-white/45">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#f7c98a] via-[#ffb16d] to-[#ff8e5f]"
              style={{ width: `${progress}%`, transition: "width 180ms linear" }}
            />
          </div>
          <div className="mt-2 flex justify-end text-[12px] tabular-nums text-[#7b6a5b]">
            {Math.round(progress)}%
          </div>
        </div>

        <LoadingPawTrail />
      </div>
    </div>
  );
}
