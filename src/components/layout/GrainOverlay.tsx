export function GrainOverlay() {
  return (
    <>
      <svg
        className="absolute"
        style={{ width: 0, height: 0 }}
        aria-hidden="true"
      >
        <defs>
          <filter id="grain-filter">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.65"
              numOctaves={3}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 z-30 pointer-events-none"
        style={{
          filter: "url(#grain-filter)",
          opacity: "var(--grain-opacity)",
          mixBlendMode: "overlay",
        }}
      />
    </>
  );
}
