import { useEffect, useRef } from "react";
import {
  createArchitectureScene,
  type ArchitectureSceneController,
} from "./buildArchitectureScene";
import type { SystemTierId, ThemeMode } from "./types";

export interface SystemArchitectureCanvasProps {
  theme: ThemeMode;
  activeTier: SystemTierId | null;
  hoveredTier: SystemTierId | null;
  scrollProgress: number;
  reducedMotion: boolean;
  onHoverTier?: (tier: SystemTierId | null) => void;
  onSelectTier?: (tier: SystemTierId | null) => void;
  onContextLost?: () => void;
}

export function SystemArchitectureCanvas({
  theme,
  activeTier,
  hoveredTier,
  scrollProgress,
  reducedMotion,
  onHoverTier,
  onSelectTier,
  onContextLost,
}: SystemArchitectureCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ArchitectureSceneController | null>(null);

  // Keep latest callbacks in refs so the WebGL context is never torn down on re-render
  const callbacksRef = useRef({ onHoverTier, onSelectTier, onContextLost });
  callbacksRef.current = { onHoverTier, onSelectTier, onContextLost };

  // Snapshot initial props for first mount
  const initialPropsRef = useRef({
    theme,
    activeTier,
    hoveredTier,
    scrollProgress,
    reducedMotion,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let controller: ArchitectureSceneController | null = null;
    try {
      controller = createArchitectureScene({
        container,
        theme: initialPropsRef.current.theme,
        activeTier: initialPropsRef.current.activeTier,
        hoveredTier: initialPropsRef.current.hoveredTier,
        scrollProgress: initialPropsRef.current.scrollProgress,
        reducedMotion: initialPropsRef.current.reducedMotion,
        onHoverTier: (tier) => callbacksRef.current.onHoverTier?.(tier),
        onSelectTier: (tier) => callbacksRef.current.onSelectTier?.(tier),
        onContextLost: () => callbacksRef.current.onContextLost?.(),
      });
      controllerRef.current = controller;
    } catch {
      callbacksRef.current.onContextLost?.();
      return;
    }

    // ResizeObserver for responsive viewport updates
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !controller) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        controller.resize(width, height);
      }
    });
    resizeObserver.observe(container);

    // IntersectionObserver to hard-pause rAF when scrolled off-screen (0% GPU below the fold)
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || !controller) return;
        controller.setVisible(entry.isIntersecting);
      },
      { rootMargin: "80px 0px", threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    // Tab visibility hard pause
    const handleVisibility = () => {
      controller?.setDocumentVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      controller?.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    controllerRef.current?.setActiveTier(activeTier);
  }, [activeTier]);

  useEffect(() => {
    controllerRef.current?.setHoveredTier(hoveredTier);
  }, [hoveredTier]);

  useEffect(() => {
    controllerRef.current?.setScrollProgress(scrollProgress);
  }, [scrollProgress]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full select-none"
      style={{ touchAction: "pan-y" }}
      aria-hidden="true"
    />
  );
}

export default SystemArchitectureCanvas;
