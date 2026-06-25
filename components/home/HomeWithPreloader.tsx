"use client";

import { useCallback, useState } from "react";
import { GolvisionPreloader } from "@/src/components/GolvisionPreloader";

interface HomeWithPreloaderProps {
  readonly children: React.ReactNode;
}

export function HomeWithPreloader({ children }: HomeWithPreloaderProps) {
  const [showPreloader, setShowPreloader] = useState(true);

  const handlePreloaderComplete = useCallback(() => {
    setShowPreloader(false);
  }, []);

  return (
    <>
      {showPreloader && (
        <GolvisionPreloader onComplete={handlePreloaderComplete} />
      )}
      <div
        aria-hidden={showPreloader}
        className={showPreloader ? "pointer-events-none" : undefined}
        style={{
          transition: "opacity 0.7s ease, filter 0.7s ease",
          opacity: showPreloader ? 0 : 1,
          filter: showPreloader ? "blur(8px)" : "blur(0px)",
        }}
      >
        {children}
      </div>
    </>
  );
}
