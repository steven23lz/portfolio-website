import { useEffect, useRef } from "react";
import { createChromeWorld, type ChromeWorldController } from "./buildChromeWorld";
import type { ThemeMode } from "./types";

export interface ObsidianChromeWorldCanvasProps {
  scrollProgress: number;
  theme: ThemeMode;
  activeSection: string;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

export function ObsidianChromeWorldCanvas({
  scrollProgress,
  theme,
  activeSection,
  reducedMotion,
  onContextLost,
}: ObsidianChromeWorldCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ChromeWorldController | null>(null);
  const onContextLostRef = useRef(onContextLost);
  onContextLostRef.current = onContextLost;

  const initialRef = useRef({
    theme,
    scrollProgress,
    activeSection,
    reducedMotion,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let controller: ChromeWorldController | null = null;
    try {
      controller = createChromeWorld({
        container,
        theme: initialRef.current.theme,
        scrollProgress: initialRef.current.scrollProgress,
        activeSection: initialRef.current.activeSection,
        reducedMotion: initialRef.current.reducedMotion,
        onContextLost: () => onContextLostRef.current?.(),
      });
      controllerRef.current = controller;
    } catch {
      onContextLostRef.current?.();
      return;
    }

    const handleResize = () => {
      if (!controller) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      controller.resize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const handlePointerMove = (event: PointerEvent) => {
      if (!controller || event.pointerType === "touch") return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const nx = (event.clientX / w) * 2 - 1;
      const ny = -((event.clientY / h) * 2 - 1);
      controller.setPointerNdc(nx, ny);
    };

    const handleVisibility = () => {
      controller?.setDocumentVisible(!document.hidden);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      resizeObserver.disconnect();
      controller?.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    controllerRef.current?.setScrollProgress(scrollProgress);
  }, [scrollProgress]);

  useEffect(() => {
    controllerRef.current?.setActiveSection(activeSection);
  }, [activeSection]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return <div ref={containerRef} className="h-full w-full" />;
}

export default ObsidianChromeWorldCanvas;
