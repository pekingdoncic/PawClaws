import { useState } from "react";
import { AppContainer } from "./components/layout/AppContainer";
import { GrainOverlay } from "./components/layout/GrainOverlay";
import { MobileJoysticks } from "./components/space/MobileJoysticks";
import { HomeScene3D, type SplatDebugState } from "./components/space/HomeScene3D";
import { HomeSpace } from "./components/space/HomeSpace";
import { WorkOverlay } from "./components/overlays/WorkOverlay";
import { CaptureOverlay } from "./components/overlays/CaptureOverlay";
import { ReviewOverlay } from "./components/overlays/ReviewOverlay";
import { CatProfileOverlay } from "./components/overlays/CatProfileOverlay";
import { OpenClawResultOverlay } from "./components/overlays/OpenClawResultOverlay";
import { InspirationPoolOverlay } from "./components/overlays/InspirationPoolOverlay";
import { OnboardingFlow } from "./components/onboarding/OnboardingFlow";
import { StartupLoadingOverlay } from "./components/onboarding/StartupLoadingOverlay";
import { useOverlayStore } from "./store/overlayStore";
import { isOnboardingComplete } from "./services/onboarding";
import "./data/demo-seed"; // side-effect import：挂载 window.__iflowInjectDemo

export default function App() {
  const activeOverlay = useOverlayStore((s) => s.activeOverlay);
  const forceOnboardingInDev = import.meta.env.DEV;
  const [showOnboarding, setShowOnboarding] = useState(
    () => forceOnboardingInDev || !isOnboardingComplete()
  );
  const [sceneStatus, setSceneStatus] = useState<SplatDebugState>({
    status: "idle" as const,
    message: "等待花园场景初始化...",
  });

  const sceneReady = sceneStatus.status === "ready";
  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    window.dispatchEvent(new Event("iflow-home-entered"));
  };

  return (
    <AppContainer>
      <HomeScene3D onStatusChange={setSceneStatus} />

      <StartupLoadingOverlay
        visible={!sceneReady}
        status={sceneStatus.status}
        message={sceneStatus.message}
      />
      {/* 底层: 常驻空间（猫咪始终可见） per SPACE-01 */}
      <HomeSpace homeReady={!showOnboarding} />

      {/* 颗粒纹理（贯穿所有层）per D-02 */}
      <GrainOverlay />

      <MobileJoysticks visible={sceneReady && !activeOverlay && !showOnboarding} />

      {/* Overlays（叠加在上方）per SPACE-05 */}
      <WorkOverlay isOpen={activeOverlay === "work"} />
      <CaptureOverlay isOpen={activeOverlay === "capture"} />
      <ReviewOverlay isOpen={activeOverlay === "review"} />
      <CatProfileOverlay isOpen={activeOverlay === "catProfile"} />
      <OpenClawResultOverlay isOpen={activeOverlay === "openclawResult"} />
      <InspirationPoolOverlay isOpen={activeOverlay === "inspirationPool"} />
      {showOnboarding && sceneReady && <OnboardingFlow onComplete={handleOnboardingComplete} />}
    </AppContainer>
  );
}
