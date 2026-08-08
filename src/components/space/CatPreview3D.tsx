import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import type { CatArchetype } from "../../services/catProfile";

const CAT_GLTF_FILES = {
  walk: "/models/cat/animations/walk/scene_walk_embedded.gltf",
  jump: "/models/cat/animations/jump/scene_jump_embedded.gltf",
} as const;

const CAT_SKIN_URLS = [
  "/models/cat/textures/Cat01_baseColor.png",
  "/models/cat/textures/Cat02_baseColor.png",
  "/models/cat/textures/Cat03_baseColor.png",
];

const ARCHETYPE_TO_SKIN_INDEX: Record<CatArchetype, number> = {
  quiet_guardian: 1,
  gentle_nudger: 2,
  warm_empath: 0,
};

interface LoadedPreviewState {
  group: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  walkAction: THREE.AnimationAction;
  jumpAction: THREE.AnimationAction;
  currentAction: THREE.AnimationAction;
  textures: THREE.Texture[];
  targetRotationY: number;
}

interface PreviewSceneProps {
  archetype: CatArchetype;
  catHeight: number;
  catY: number;
  catZ: number;
  idleAnimation: "walk" | "jump";
}

function PreviewCatModel({
  archetype,
  catHeight,
  catY,
  catZ,
  idleAnimation,
}: PreviewSceneProps) {
  const [previewObject, setPreviewObject] = useState<THREE.Object3D | null>(null);
  const loadedRef = useRef<LoadedPreviewState | null>(null);
  const dragRef = useRef(false);
  const lastXRef = useRef(0);

  useEffect(() => {
    let disposed = false;
    const loader = new GLTFLoader();
    const textureLoader = new THREE.TextureLoader();

    async function load() {
      const [walkGltf, jumpGltf] = await Promise.all([
        loader.loadAsync(CAT_GLTF_FILES.walk),
        loader.loadAsync(CAT_GLTF_FILES.jump),
      ]);
      if (disposed) return;

      const textures = CAT_SKIN_URLS.map((url) => {
        const texture = textureLoader.load(url);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.flipY = false;
        return texture;
      });

      const group = walkGltf.scene;
      const box = new THREE.Box3().setFromObject(group);
      const size = new THREE.Vector3();
      box.getSize(size);
      group.scale.setScalar(catHeight / size.y);
      group.position.set(0, catY, catZ);
      group.rotation.y = 0;

      const skinIndex = ARCHETYPE_TO_SKIN_INDEX[archetype] ?? 0;
      group.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.map = textures[skinIndex];
        material.emissive.set(0xffbc96);
        material.emissiveIntensity = 0.22;
        material.needsUpdate = true;
      });

      const mixer = new THREE.AnimationMixer(group);
      const walkAction = mixer.clipAction(walkGltf.animations[0]);
      const jumpAction = mixer.clipAction(jumpGltf.animations[0]);
      jumpAction.setLoop(THREE.LoopOnce, 1);
      jumpAction.clampWhenFinished = true;
      if (idleAnimation === "jump") {
        jumpAction.reset();
        jumpAction.play();
      } else {
        walkAction.play();
      }

      loadedRef.current = {
        group,
        mixer,
        walkAction,
        jumpAction,
        currentAction: idleAnimation === "jump" ? jumpAction : walkAction,
        textures,
        targetRotationY: group.rotation.y,
      };
      setPreviewObject(group);
    }

    load().catch((error) => {
      console.error("Failed to load cat preview", error);
    });

    return () => {
      disposed = true;
      const loaded = loadedRef.current;
      if (loaded) {
        loaded.mixer.stopAllAction();
        loaded.textures.forEach((texture) => texture.dispose());
      }
      loadedRef.current = null;
      setPreviewObject(null);
    };
  }, [catHeight, catY, catZ, idleAnimation]);

  useEffect(() => {
    const loaded = loadedRef.current;
    if (!loaded) return;
    const skinIndex = ARCHETYPE_TO_SKIN_INDEX[archetype] ?? 0;
    const nextTexture = loaded.textures[skinIndex];
    loaded.group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.map = nextTexture;
      material.needsUpdate = true;
    });
  }, [archetype]);

  useEffect(() => {
    const handlePointerUp = () => {
      dragRef.current = false;
    };
    window.addEventListener("pointerup", handlePointerUp);
    return () => window.removeEventListener("pointerup", handlePointerUp);
  }, []);

  useFrame((_, dt) => {
    const loaded = loadedRef.current;
    if (!loaded) return;

    loaded.group.rotation.y = THREE.MathUtils.lerp(
      loaded.group.rotation.y,
      loaded.targetRotationY,
      Math.min(1, dt * 8)
    );
    loaded.mixer.update(dt);
  });

  const handlePointerDown = (event: { nativeEvent: PointerEvent }) => {
    dragRef.current = true;
    lastXRef.current = event.nativeEvent.clientX;
  };

  const handlePointerMove = (event: { nativeEvent: PointerEvent }) => {
    if (!dragRef.current) return;
    const loaded = loadedRef.current;
    if (!loaded) return;

    const deltaX = event.nativeEvent.clientX - lastXRef.current;
    lastXRef.current = event.nativeEvent.clientX;
    loaded.targetRotationY += deltaX * 0.01;
  };

  const handleClick = () => {
    const loaded = loadedRef.current;
    if (!loaded) return;

    loaded.jumpAction.reset();
    loaded.jumpAction.enabled = true;
    loaded.jumpAction.crossFadeFrom(loaded.currentAction, 0.12, true);
    loaded.jumpAction.play();
    loaded.currentAction = loaded.jumpAction;

    const handleFinished = (event: THREE.Event & { action: THREE.AnimationAction }) => {
      if (event.action !== loaded.jumpAction) return;
      if (idleAnimation === "jump") {
        loaded.jumpAction.paused = true;
        loaded.currentAction = loaded.jumpAction;
      } else {
        loaded.walkAction.reset();
        loaded.walkAction.enabled = true;
        loaded.walkAction.crossFadeFrom(loaded.jumpAction, 0.22, true);
        loaded.walkAction.play();
        loaded.currentAction = loaded.walkAction;
      }
      loaded.mixer.removeEventListener("finished", handleFinished);
    };

    loaded.mixer.addEventListener("finished", handleFinished);
  };

  return (
    <group
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onClick={handleClick}
    >
      {previewObject && <primitive object={previewObject} />}
    </group>
  );
}

interface CatPreview3DProps {
  archetype: CatArchetype;
  size?: number;
  className?: string;
  showHint?: boolean;
  cameraY?: number;
  cameraZ?: number;
  cameraFov?: number;
  diskY?: number;
  diskRadius?: number;
  diskOpacity?: number;
  catHeight?: number;
  catY?: number;
  catZ?: number;
  idleAnimation?: "walk" | "jump";
}

export function CatPreview3D({
  archetype,
  size = 260,
  className = "",
  showHint = true,
  cameraY = 0.55,
  cameraZ = 7.8,
  cameraFov = 22,
  diskY = -1.34,
  diskRadius = 2.1,
  diskOpacity = 0.46,
  catHeight = 1.65,
  catY = -0.56,
  catZ = -0.95,
  idleAnimation = "walk",
}: CatPreview3DProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-[36px] ${className}`.trim()}
      style={{
        width: size,
        height: size,
        background:
          "radial-gradient(circle at 50% 38%, rgba(255, 228, 197, 0.62) 0%, rgba(255, 235, 214, 0.28) 30%, rgba(255,255,255,0.02) 72%)",
      }}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, cameraY, cameraZ], fov: cameraFov }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={1.25} color="#fff9f4" />
        <directionalLight position={[3, 4, 4]} intensity={1.8} color="#fff0e3" />
        <pointLight position={[-2.4, 1.6, 2.2]} intensity={8} distance={10} color="#ffdcbc" />
        <pointLight position={[2.6, 2.2, -1.2]} intensity={5} distance={10} color="#d8e5ff" />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, diskY, -0.3]}>
          <circleGeometry args={[diskRadius, 80]} />
          <meshBasicMaterial color="#fff3e7" transparent opacity={diskOpacity} />
        </mesh>

        <PreviewCatModel
          archetype={archetype}
          catHeight={catHeight}
          catY={catY}
          catZ={catZ}
          idleAnimation={idleAnimation}
        />
      </Canvas>

      {showHint && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-[11px] font-light tracking-[0.18em] text-[rgba(115,100,86,0.72)]">
          拖拽旋转 · 点击跳跃
        </div>
      )}
    </div>
  );
}
