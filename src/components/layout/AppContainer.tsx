import React from "react";

interface AppContainerProps {
  children: React.ReactNode;
}

export function AppContainer({ children }: AppContainerProps) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-black">
      <div
        className="relative overflow-hidden"
        style={{
          width: "var(--viewport-width)",
          height: "var(--viewport-height)",
          background:
            "radial-gradient(circle at top, rgba(255, 250, 244, 0.4) 0%, rgba(247, 239, 229, 0.14) 28%, rgba(245, 236, 225, 0.06) 60%, rgba(244, 236, 226, 0.12) 100%)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
