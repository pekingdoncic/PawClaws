import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import { useSceneInputStore } from "../../store/sceneInputStore";
import {
  getCatProfileState,
  type CatArchetype,
  type CatProfileState,
} from "../../services/catProfile";

const PROTOTYPE_CAMERA_POSITION = new THREE.Vector3(7.55, 10.28, 11.12);
const PROTOTYPE_CAMERA_TARGET = new THREE.Vector3(5.6, 9.98, 7.6);
const PROTOTYPE_SPLAT_SCALE = 7.5;
// Home 首页猫初始点位：可按场景微调。
const HOME_CAT_INITIAL_POSITION = new THREE.Vector3(-13.17, 0, -17.19);
const CAT_TARGET_HEIGHT = 3.6;
const JUMP_DURATION = 1.2;
const CAMERA_MOVE_SPEED = 3.2;
const CAMERA_JUMP_MOVE_SPEED = 1.8;
const CAT_MOVE_SPEED = 4.2;
const CAT_RUN_SPEED_MULTIPLIER = 1.8;
const CAT_APPROACH_SPEED_MULTIPLIER = 2.2;
const CAT_APPROACH_STOP_DISTANCE = 1;
const SCENE_BOUNDS = {
  minX: -26.88,
  maxX: 20.3,
  minZ: -30.71,
  maxZ: 16.24,
};
const CAMERA_BOUNDS = {
  minX: SCENE_BOUNDS.minX + 0.3,
  maxX: SCENE_BOUNDS.maxX - 0.3,
  minZ: SCENE_BOUNDS.minZ + 0.3,
  maxZ: SCENE_BOUNDS.maxZ - 0.3,
};

const CAT_GLTF_FILES = {
  walk: "/models/cat/animations/walk/scene_walk_embedded.gltf",
  run: "/models/cat/animations/run/scene_run_embedded.gltf",
  jump: "/models/cat/animations/jump/scene_jump_embedded.gltf",
} as const;

const CAT_SKIN_URLS = [
  "/models/cat/textures/Cat01_baseColor.png",
  "/models/cat/textures/Cat02_baseColor.png",
  "/models/cat/textures/Cat03_baseColor.png",
];

export type SplatStatus = "idle" | "importing" | "loading" | "processing" | "ready" | "error";
type CatAnim = "walk" | "run" | "jump";

export interface SplatDebugState {
  status: SplatStatus;
  message: string;
}

export interface HomeScene3DProps {
  onStatusChange?: (next: SplatDebugState) => void;
}

interface LoadedCatState {
  group: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Record<CatAnim, THREE.AnimationAction>;
  currentAction: THREE.AnimationAction;
  halo: THREE.Sprite;
  light: THREE.PointLight;
  footOffset: number;
  jumpTimer: number;
  isJumping: boolean;
  isRunning: boolean;
  hasJumpListener: boolean;
  textures: THREE.Texture[];
  boundaryTurnCooldown: number;
  approachTarget: THREE.Vector3 | null;
  approachQueued: boolean;
  approachActive: boolean;
  approachControlUntil: number;
}

const ARCHETYPE_TO_SKIN_INDEX: Record<CatArchetype, number> = {
  quiet_guardian: 1,
  gentle_nudger: 2,
  warm_empath: 0,
};

function clampSceneXZ(vector: THREE.Vector3) {
  vector.x = THREE.MathUtils.clamp(vector.x, SCENE_BOUNDS.minX, SCENE_BOUNDS.maxX);
  vector.z = THREE.MathUtils.clamp(vector.z, SCENE_BOUNDS.minZ, SCENE_BOUNDS.maxZ);
  return vector;
}

function clampCameraXZ(vector: THREE.Vector3) {
  vector.x = THREE.MathUtils.clamp(vector.x, CAMERA_BOUNDS.minX, CAMERA_BOUNDS.maxX);
  vector.z = THREE.MathUtils.clamp(vector.z, CAMERA_BOUNDS.minZ, CAMERA_BOUNDS.maxZ);
  return vector;
}

function createCatHaloTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(size * 0.5, size * 0.5, 0, size * 0.5, size * 0.5, size * 0.5);
  gradient.addColorStop(0, "rgba(255, 250, 235, 1)");
  gradient.addColorStop(0.2, "rgba(255, 210, 160, 0.85)");
  gradient.addColorStop(0.5, "rgba(255, 160, 110, 0.35)");
  gradient.addColorStop(1, "rgba(255, 160, 110, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function SceneCameraRig({
  targetRef,
}: {
  targetRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const { camera } = useThree();
  const dragRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const sphericalRef = useRef(new THREE.Spherical());
  const focusAnimationRef = useRef<{
    start: number;
    duration: number;
    from: THREE.Vector3;
    to: THREE.Vector3;
  } | null>(null);

  useEffect(() => {
    camera.position.copy(PROTOTYPE_CAMERA_POSITION);
    targetRef.current.copy(PROTOTYPE_CAMERA_TARGET);

    const offset = PROTOTYPE_CAMERA_POSITION.clone().sub(PROTOTYPE_CAMERA_TARGET);
    sphericalRef.current.setFromVector3(offset);

    camera.lookAt(targetRef.current);
    camera.updateProjectionMatrix();
  }, [camera, targetRef]);

  useEffect(() => {
    const updateCameraFromOrbit = () => {
      const offset = new THREE.Vector3().setFromSpherical(sphericalRef.current);
      camera.position.copy(targetRef.current).add(offset);
      camera.lookAt(targetRef.current);
    };

    const isInteractiveElement = (target: EventTarget | null) => {
      const element =
        target instanceof HTMLElement
          ? target
          : target instanceof Node
            ? target.parentElement
            : null;

      return !!element?.closest(
        "button, input, textarea, [role='button'], [data-ui-interactive='true'], [data-ui-overlay='true']"
      );
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (event.composedPath().some(isInteractiveElement)) return;
      dragRef.current = true;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!dragRef.current) return;

      const deltaX = event.clientX - lastPointerRef.current.x;
      const deltaY = event.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };

      sphericalRef.current.theta -= deltaX * 0.005;
      sphericalRef.current.phi = THREE.MathUtils.clamp(
        sphericalRef.current.phi + deltaY * 0.004,
        0.18,
        Math.PI / 2.05
      );

      updateCameraFromOrbit();
    };

    const handleMouseUp = () => {
      dragRef.current = false;
    };

    const handleWheel = (event: WheelEvent) => {
      if (event.composedPath().some(isInteractiveElement)) return;
      sphericalRef.current.radius = THREE.MathUtils.clamp(
        sphericalRef.current.radius + event.deltaY * 0.01,
        5,
        30
      );
      updateCameraFromOrbit();
    };

    const handleFocusCat = (event: Event) => {
      const detail = (event as CustomEvent<{ x: number; y: number; z: number }>).detail;
      if (!detail) return;

      focusAnimationRef.current = {
        start: performance.now(),
        duration: 1500,
        from: targetRef.current.clone(),
        to: new THREE.Vector3(detail.x, detail.y, detail.z),
      };
    };

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("iflow-camera-focus-cat", handleFocusCat);

    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("iflow-camera-focus-cat", handleFocusCat);
    };
  }, [camera, targetRef]);

  useFrame(() => {
    const focusAnimation = focusAnimationRef.current;
    if (focusAnimation) {
      const progress = THREE.MathUtils.clamp(
        (performance.now() - focusAnimation.start) / focusAnimation.duration,
        0,
        1
      );
      const eased = progress * (2 - progress);
      targetRef.current.copy(focusAnimation.from).lerp(focusAnimation.to, eased);
      if (progress >= 1) {
        focusAnimationRef.current = null;
      }
    }

    clampCameraXZ(camera.position);
    clampCameraXZ(targetRef.current);
    camera.lookAt(targetRef.current);
  });

  return null;
}

function SceneAtmosphere() {
  const ringRef = useRef<THREE.Mesh>(null);
  const orbRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const particlePositions = useMemo(() => {
    const positions = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i += 1) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 12;
      positions[i3 + 1] = Math.random() * 9;
      positions[i3 + 2] = (Math.random() - 0.5) * 12;
    }
    return positions;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.08;
      const ringMaterial = ringRef.current.material as THREE.MeshBasicMaterial;
      ringMaterial.opacity = 0.12 + Math.sin(t * 1.1) * 0.03;
    }

    if (orbRef.current) {
      orbRef.current.position.y = 1.12 + Math.sin(t * 1.5) * 0.12;
      orbRef.current.scale.setScalar(1 + Math.sin(t * 1.2) * 0.04);
    }

    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * 0.035;
      particlesRef.current.rotation.z = Math.sin(t * 0.08) * 0.06;
    }
  });

  return (
    <>
      <color attach="background" args={["#fbf6f0"]} />
      <fog attach="fog" args={["#fbf6f0", 14, 42]} />

      <ambientLight intensity={1.15} color="#fff9f5" />
      <directionalLight position={[6, 10, 6]} intensity={1.9} color="#fff4e9" />
      <pointLight position={[-8, 4, 6]} intensity={16} distance={24} color="#ffd8bf" />
      <pointLight position={[7, 8, -3]} intensity={12} distance={28} color="#cfe0ff" />
      <pointLight position={[0, 2, 12]} intensity={8} distance={16} color="#fff4df" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]}>
        <ringGeometry args={[6.8, 7.05, 120]} />
        <meshBasicMaterial color="#f0dfd2" transparent opacity={0.16} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <ringGeometry args={[3.2, 3.6, 120]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.12} side={THREE.DoubleSide} />
      </mesh>

      <Float speed={1.1} rotationIntensity={0.1} floatIntensity={0.25}>
        <mesh ref={orbRef} position={[0, 1.12, 0.4]}>
          <sphereGeometry args={[1.4, 48, 48]} />
          <meshStandardMaterial
            color="#ffe7d4"
            emissive="#ffe9d5"
            emissiveIntensity={0.16}
            roughness={0.18}
            metalness={0}
            transparent
            opacity={0.45}
          />
        </mesh>
      </Float>

      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
            count={particlePositions.length / 3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#fffaf6"
          size={0.06}
          transparent
          opacity={0.48}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </>
  );
}

function SplatBackground({ onDebugChange }: { onDebugChange: (next: SplatDebugState) => void }) {
  const { scene } = useThree();

  useEffect(() => {
    let cancelled = false;
    let viewer: (THREE.Object3D & { dispose?: () => void }) | null = null;

    async function mountSplat() {
      const isMobileLike =
        typeof window !== "undefined" &&
        (window.matchMedia?.("(pointer: coarse)")?.matches ||
          navigator.maxTouchPoints > 0 ||
          /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent));

      if (isMobileLike) {
        onDebugChange({
          status: "ready",
          message: "移动端切换为轻量背景，猫咪和主场景仍可正常使用。",
        });
        return;
      }

      onDebugChange({ status: "importing", message: "正在导入 Gaussian Splats 模块..." });

      try {
        const GaussianSplats3D = await import("@mkkellogg/gaussian-splats-3d");
        if (cancelled) return;

        onDebugChange({ status: "loading", message: "正在获取花园场景数据..." });

        const dropInViewer = new GaussianSplats3D.DropInViewer({
          gpuAcceleratedSort: false,
          sharedMemoryForWorkers: false,
          integerBasedSort: false,
          optimizeSplatData: true,
          sceneRevealMode: GaussianSplats3D.SceneRevealMode?.Instant ?? 2,
          selfRenderMode: 1,
          ignoreDevicePixelRatio: true,
        }) as THREE.Object3D & {
          addSplatScenes: (
            scenes: { path: string; splatAlphaRemovalThreshold?: number }[],
            showLoadingUI?: boolean
          ) => Promise<void>;
          getSplatScene: (index: number) => { boundingBox?: THREE.Box3 } | undefined;
          scale: THREE.Vector3;
          position: THREE.Vector3;
          dispose?: () => void;
        };

        const progressTimer = window.setTimeout(() => {
          onDebugChange({
            status: "processing",
            message: "花园场景正在解压和整理 splats，首次可能会稍慢...",
          });
        }, 500);

        await dropInViewer.addSplatScenes(
          [
            {
              path: "/Zen%20Arches%20Crystal%20Garden.spz",
              splatAlphaRemovalThreshold: 20,
            },
          ],
          false
        );

        window.clearTimeout(progressTimer);

        dropInViewer.scale.setScalar(PROTOTYPE_SPLAT_SCALE);

        const splatScene = dropInViewer.getSplatScene(0);
        if (splatScene?.boundingBox) {
          const center = new THREE.Vector3();
          splatScene.boundingBox.getCenter(center);
          dropInViewer.position.sub(center.multiplyScalar(PROTOTYPE_SPLAT_SCALE));
        }

        scene.add(dropInViewer);
        viewer = dropInViewer;
        onDebugChange({ status: "ready", message: "花园场景已进入首页背景。" });
      } catch (error) {
        console.error("Failed to load homepage splat scene", error);
        onDebugChange({
          status: "error",
          message: error instanceof Error ? error.message : "Gaussian Splat 加载失败",
        });
      }
    }

    mountSplat();

    return () => {
      cancelled = true;
      if (viewer) {
        scene.remove(viewer);
        viewer.dispose?.();
      }
    };
  }, [onDebugChange, scene]);

  return null;
}

function CatActor({
  targetRef,
}: {
  targetRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const { scene, camera } = useThree();
  const catRef = useRef<LoadedCatState | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const haloTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const pointerRef = useRef(new THREE.Vector2());
  const catStick = useSceneInputStore((s) => s.catStick);
  const cameraStick = useSceneInputStore((s) => s.cameraStick);

  useEffect(() => {
    const applySkinFromProfile = (profile?: CatProfileState) => {
      const loaded = catRef.current;
      if (!loaded) return;

      const archetype = profile?.cat.archetype ?? getCatProfileState().cat.archetype;
      const skinIndex = ARCHETYPE_TO_SKIN_INDEX[archetype] ?? 0;
      const nextTexture = loaded.textures[skinIndex];
      if (!nextTexture) return;

      loaded.group.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.map = nextTexture;
        material.needsUpdate = true;
      });
    };

    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<CatProfileState>;
      applySkinFromProfile(customEvent.detail);
    };

    applySkinFromProfile();
    window.addEventListener("iflow-cat-profile-updated", handleProfileUpdate);
    return () => window.removeEventListener("iflow-cat-profile-updated", handleProfileUpdate);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      keysRef.current[event.code] = true;
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      keysRef.current[event.code] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    const loader = new GLTFLoader();
    const textureLoader = new THREE.TextureLoader();

    async function loadCat() {
      const [walkGltf, runGltf, jumpGltf] = await Promise.all([
        loader.loadAsync(CAT_GLTF_FILES.walk),
        loader.loadAsync(CAT_GLTF_FILES.run),
        loader.loadAsync(CAT_GLTF_FILES.jump),
      ]);

      if (disposed) return;

      const textures = CAT_SKIN_URLS.map((url) => {
        const texture = textureLoader.load(url);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.flipY = false;
        return texture;
      });

      const catGroup = walkGltf.scene;
      const box = new THREE.Box3().setFromObject(catGroup);
      const size = new THREE.Vector3();
      box.getSize(size);
      catGroup.scale.setScalar(CAT_TARGET_HEIGHT / size.y);
      catGroup.position.copy(HOME_CAT_INITIAL_POSITION);

      box.setFromObject(catGroup);
      const footOffset = -box.min.y;

      catGroup.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.map = textures[0];
        material.emissive.set(0xffb38a);
        material.emissiveIntensity = 0.35;
        material.needsUpdate = true;
      });

      const haloTexture = createCatHaloTexture();
      haloTextureRef.current = haloTexture;
      const haloMaterial = new THREE.SpriteMaterial({
        map: haloTexture ?? undefined,
        color: 0xffb890,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMaterial);
      halo.scale.set(5.2, 5.2, 1);
      halo.position.set(0, CAT_TARGET_HEIGHT * 0.52, -0.35);
      catGroup.add(halo);

      const mixer = new THREE.AnimationMixer(catGroup);
      const actions = {
        walk: mixer.clipAction(walkGltf.animations[0]),
        run: mixer.clipAction(runGltf.animations[0]),
        jump: mixer.clipAction(jumpGltf.animations[0]),
      };
      actions.jump.setLoop(THREE.LoopOnce, 1);
      actions.jump.clampWhenFinished = true;
      actions.walk.play();

      const light = new THREE.PointLight(0xffffff, 5, 20);
      scene.add(light);
      scene.add(catGroup);

      catRef.current = {
        group: catGroup,
        mixer,
        actions,
        currentAction: actions.walk,
        halo,
        light,
        footOffset,
        jumpTimer: 0,
        isJumping: false,
        isRunning: false,
        hasJumpListener: false,
        textures,
        boundaryTurnCooldown: 0,
        approachTarget: null,
        approachQueued: false,
        approachActive: false,
        approachControlUntil: 0,
      };

      mixer.addEventListener("finished", (event) => {
        const loaded = catRef.current;
        if (!loaded || event.action !== loaded.actions.jump) return;

        loaded.isJumping = false;
        if (loaded.approachQueued) {
          loaded.approachQueued = false;
          loaded.approachActive = true;
          loaded.approachControlUntil = performance.now() + 2000;
        } else {
          const nextAction = loaded.isRunning ? loaded.actions.run : loaded.actions.walk;
          nextAction.reset();
          nextAction.enabled = true;
          nextAction.crossFadeFrom(loaded.currentAction, 0.4, true);
          nextAction.play();
          loaded.currentAction = nextAction;
        }
      });
    }

    loadCat().catch((error) => {
      console.error("Failed to load homepage cat", error);
    });

    return () => {
      disposed = true;
      const loaded = catRef.current;
      if (loaded) {
        scene.remove(loaded.group);
        scene.remove(loaded.light);
        loaded.mixer.stopAllAction();
        loaded.halo.material.dispose();
      }
      haloTextureRef.current?.dispose();
      catRef.current = null;
    };
  }, [scene]);

  useEffect(() => {
    const pressState = {
      catPressed: false,
      longPressTriggered: false,
      timer: 0 as number | null,
    };

    const isInteractiveElement = (target: EventTarget | null) => {
      const element =
        target instanceof HTMLElement
          ? target
          : target instanceof Node
            ? target.parentElement
            : null;

      return !!element?.closest(
        "button, input, textarea, [role='button'], [data-ui-interactive='true'], [data-ui-overlay='true']"
      );
    };

    const emitHoverState = (visible: boolean, clientX = 0, clientY = 0) => {
      window.dispatchEvent(
        new CustomEvent("iflow-real-cat-hover", {
          detail: { visible, x: clientX, y: clientY },
        })
      );
    };

    const intersectsCat = (clientX: number, clientY: number) => {
      const loaded = catRef.current;
      if (!loaded) return false;
      pointerRef.current.x = (clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -(clientY / window.innerHeight) * 2 + 1;
      raycasterRef.current.setFromCamera(pointerRef.current, camera);
      const intersections = raycasterRef.current.intersectObject(loaded.group, true);
      return intersections.length > 0;
    };

    const clearPressTimer = () => {
      if (pressState.timer !== null) {
        window.clearTimeout(pressState.timer);
        pressState.timer = null;
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.composedPath().some(isInteractiveElement)) return;
      const hitCat = intersectsCat(event.clientX, event.clientY);
      emitHoverState(hitCat, event.clientX, event.clientY);
      if (!hitCat) return;

      pressState.catPressed = true;
      pressState.longPressTriggered = false;
      clearPressTimer();
      pressState.timer = window.setTimeout(() => {
        const loaded = catRef.current;
        if (!loaded || !pressState.catPressed) return;

        const approachTarget = camera.position.clone();
        approachTarget.y = 0;
        clampSceneXZ(approachTarget);

        loaded.approachTarget = approachTarget;
        loaded.approachQueued = true;
        loaded.approachActive = false;
        loaded.approachControlUntil = performance.now() + 2000;
        loaded.jumpTimer = 0;
        loaded.isJumping = true;
        const nextAction = loaded.actions.jump;
        nextAction.reset();
        nextAction.enabled = true;
        nextAction.setEffectiveTimeScale(1);
        nextAction.setEffectiveWeight(1);
        nextAction.crossFadeFrom(loaded.currentAction, 0.1, true);
        nextAction.play();
        loaded.currentAction = nextAction;
        pressState.longPressTriggered = true;
        window.dispatchEvent(new Event("iflow-real-cat-approach"));
      }, 300);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.composedPath().some(isInteractiveElement)) {
        emitHoverState(false);
        return;
      }
      emitHoverState(intersectsCat(event.clientX, event.clientY), event.clientX, event.clientY);
    };

    const handlePointerUp = (event: PointerEvent) => {
      emitHoverState(false);
      if (!pressState.catPressed) return;

      const wasLongPress = pressState.longPressTriggered;
      pressState.catPressed = false;
      clearPressTimer();

      if (wasLongPress) {
        pressState.longPressTriggered = false;
        return;
      }

      if (!event.composedPath().some(isInteractiveElement) && intersectsCat(event.clientX, event.clientY)) {
        window.dispatchEvent(new Event("iflow-real-cat-click"));
      }
    };

    const handlePointerCancel = () => {
      emitHoverState(false);
      pressState.catPressed = false;
      pressState.longPressTriggered = false;
      clearPressTimer();
    };

    const handleFocusCat = () => {
      const loaded = catRef.current;
      if (!loaded) return;

      window.dispatchEvent(
        new CustomEvent("iflow-camera-focus-cat", {
          detail: {
            x: loaded.group.position.x,
            y: loaded.group.position.y + 1.4,
            z: loaded.group.position.z + 1.6,
          },
        })
      );
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);
    window.addEventListener("iflow-focus-cat", handleFocusCat);

    return () => {
      clearPressTimer();
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
      window.removeEventListener("iflow-focus-cat", handleFocusCat);
    };
  }, [camera]);

  useFrame(({ clock }, dt) => {
    const loaded = catRef.current;
    if (!loaded) return;

    const { group, mixer, actions, halo, light } = loaded;
    const keys = keysRef.current;
    const now = performance.now();

    const fadeTo = (name: CatAnim, duration = 0.3) => {
      const nextAction = actions[name];
      if (!nextAction || nextAction === loaded.currentAction) return;
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);
      nextAction.crossFadeFrom(loaded.currentAction, duration, true);
      nextAction.play();
      loaded.currentAction = nextAction;
    };

    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    camDir.y = 0;
    camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camera.up, camDir).normalize();
    const cameraSpeed = (loaded.isJumping ? CAMERA_JUMP_MOVE_SPEED : CAMERA_MOVE_SPEED) * dt;
    const catForwardInput = -catStick.y;
    const catTurnInput = -catStick.x;
    const camForwardInput = -cameraStick.y;
    const camRightInput = -cameraStick.x;

    const approachControlLocked = now < loaded.approachControlUntil;
    const cameraForwardStep = approachControlLocked
      ? 0
      : (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + camForwardInput;
    const cameraSideStep = approachControlLocked
      ? 0
      : (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) + camRightInput;
    if (cameraForwardStep !== 0) {
      camera.position.addScaledVector(camDir, cameraSpeed * cameraForwardStep);
      targetRef.current.addScaledVector(camDir, cameraSpeed * cameraForwardStep);
    }
    if (cameraSideStep !== 0) {
      camera.position.addScaledVector(camRight, cameraSpeed * cameraSideStep);
      targetRef.current.addScaledVector(camRight, cameraSpeed * cameraSideStep);
    }
    clampCameraXZ(camera.position);
    clampCameraXZ(targetRef.current);

    const isRunning = !approachControlLocked && !!(keys.ShiftLeft || keys.ShiftRight);
    const isMoving = !!(
      (!approachControlLocked && keys.ArrowUp) ||
      (!approachControlLocked && keys.ArrowDown) ||
      (!approachControlLocked && keys.ArrowLeft) ||
      (!approachControlLocked && keys.ArrowRight) ||
      (!approachControlLocked && Math.abs(catForwardInput) > 0.08) ||
      (!approachControlLocked && Math.abs(catTurnInput) > 0.08)
    );
    loaded.isRunning = isRunning;

    if (!approachControlLocked && keys.Space && !loaded.isJumping) {
      loaded.isJumping = true;
      loaded.jumpTimer = 0;
      fadeTo("jump", 0.1);
    }

    if (!loaded.isJumping) {
      if (isRunning && loaded.currentAction !== actions.run) {
        fadeTo("run", 0.3);
        mixer.timeScale = 1.5;
      } else if (!isRunning && loaded.currentAction !== actions.walk) {
        fadeTo("walk", 0.3);
        mixer.timeScale = 1;
      }
    }

    const baseStep = CAT_MOVE_SPEED * dt;
    const boostedRunning = isRunning || loaded.approachTarget !== null;
    const catMoveSpeed = boostedRunning
      ? baseStep * (loaded.approachTarget ? CAT_APPROACH_SPEED_MULTIPLIER : CAT_RUN_SPEED_MULTIPLIER)
      : baseStep;
    const catRotateSpeed = 3 * dt;
    const keyboardForwardStep = approachControlLocked ? 0 : (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);
    const keyboardTurnStep = approachControlLocked ? 0 : (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0);
    const catForwardStep = keyboardForwardStep + catForwardInput;
    const catTurnStep = keyboardTurnStep + catTurnInput;

    if (!loaded.isJumping && loaded.approachActive && loaded.approachTarget) {
      const toTarget = loaded.approachTarget.clone().sub(group.position);
      toTarget.y = 0;
      if (toTarget.length() < CAT_APPROACH_STOP_DISTANCE) {
        loaded.approachActive = false;
        loaded.approachTarget = null;
        loaded.approachControlUntil = performance.now() + 2000;
        fadeTo("walk", 0.22);
        mixer.timeScale = 1;
      } else {
        const desiredYaw = Math.atan2(toTarget.x, toTarget.z);
        group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, desiredYaw, 0.18);
        group.translateZ(catMoveSpeed * 1.25);
        if (loaded.currentAction !== actions.run) {
          fadeTo("run", 0.18);
        }
        mixer.timeScale = 1.65;
      }
    } else if (!loaded.isJumping) {
      if (Math.abs(catForwardStep) > 0.04) {
        group.translateZ(catMoveSpeed * catForwardStep);
      }
      if (Math.abs(catTurnStep) > 0.04) {
        group.rotation.y += catRotateSpeed * catTurnStep;
      }
      if (!isMoving) {
        group.translateZ(0.6 * dt);
      }
    } else {
      loaded.jumpTimer += dt;
      const jumpT = loaded.jumpTimer / JUMP_DURATION;
      if (jumpT <= 1) {
        const forwardPush = Math.sin(jumpT * Math.PI) * 2.5 * dt;
        group.translateZ(forwardPush);
      }
    }

    const prevX = group.position.x;
    const prevZ = group.position.z;
    clampSceneXZ(group.position);
    const hitBoundary =
      Math.abs(group.position.x - prevX) > 0.001 || Math.abs(group.position.z - prevZ) > 0.001;
    loaded.boundaryTurnCooldown = Math.max(0, loaded.boundaryTurnCooldown - dt);
    if (hitBoundary && loaded.boundaryTurnCooldown <= 0) {
      group.rotation.y += Math.PI;
      group.translateZ(1.2);
      clampSceneXZ(group.position);
      loaded.boundaryTurnCooldown = 0.45;
      loaded.approachTarget = null;
      loaded.approachQueued = false;
      loaded.approachActive = false;
      loaded.approachControlUntil = 0;
    }
    group.position.y = loaded.footOffset;
    mixer.update(dt);

    const haloPulse = 0.82 + Math.sin(clock.elapsedTime * 3.2) * 0.08;
    halo.material.opacity = 0.9 * haloPulse;
    halo.scale.setScalar(5.2 * haloPulse);

    light.position.set(group.position.x, group.position.y + 2.5, group.position.z);
  });

  return null;
}

function HomeSceneStatus({ debugState }: { debugState: SplatDebugState }) {
  if (debugState.status === "ready") return null;

  const tones: Record<Exclude<SplatStatus, "ready">, string> = {
    idle: "rgba(72, 63, 53, 0.78)",
    importing: "rgba(72, 63, 53, 0.78)",
    loading: "rgba(72, 63, 53, 0.78)",
    processing: "rgba(72, 63, 53, 0.78)",
    error: "rgba(110, 50, 42, 0.88)",
  };

  return (
    <div className="pointer-events-none absolute left-1/2 top-24 z-20 -translate-x-1/2">
      <div
        className="min-w-[248px] rounded-[20px] border px-4 py-3 text-center backdrop-blur-md"
        style={{
          background: "rgba(255, 251, 246, 0.64)",
          borderColor: "rgba(183, 171, 158, 0.5)",
          color: tones[debugState.status],
          boxShadow: "0 16px 40px rgba(89, 76, 61, 0.08)",
        }}
      >
        <div className="text-[11px] uppercase tracking-[0.24em] text-[#8d8074]">
          {debugState.status}
        </div>
        <div className="mt-1 text-[13px] font-light leading-5">{debugState.message}</div>
      </div>
    </div>
  );
}

export function HomeScene3D({ onStatusChange }: HomeScene3DProps) {
  const [debugState, setDebugState] = useState<SplatDebugState>({
    status: "idle",
    message: "等待花园场景初始化...",
  });
  const targetRef = useRef(PROTOTYPE_CAMERA_TARGET.clone());

  useEffect(() => {
    onStatusChange?.(debugState);
  }, [debugState, onStatusChange]);

  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [7.55, 10.28, 11.12], fov: 45, near: 0.1, far: 2000 }}
        gl={{ alpha: true, antialias: true }}
        style={{ pointerEvents: "none" }}
      >
        <SceneCameraRig targetRef={targetRef} />
        <SplatBackground onDebugChange={setDebugState} />
        <CatActor targetRef={targetRef} />
        <SceneAtmosphere />
      </Canvas>

      <HomeSceneStatus debugState={debugState} />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,248,241,0.02) 26%, rgba(255,238,232,0.06) 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,255,255,0) 32%, rgba(255,255,255,0.08) 72%, rgba(255,255,255,0.24) 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[34%]"
        style={{
          background:
            "linear-gradient(180deg, rgba(255, 252, 247, 0.2) 0%, rgba(255, 248, 241, 0.06) 55%, rgba(255, 248, 241, 0) 100%)",
        }}
      />
    </div>
  );
}
