import { lazy, Suspense } from "react";

const HomeScene3D = lazy(async () => {
  const module = await import("./HomeScene3D");
  return { default: module.HomeScene3D };
});

export function LazyHomeScene3D() {
  return (
    <Suspense fallback={null}>
      <HomeScene3D />
    </Suspense>
  );
}
