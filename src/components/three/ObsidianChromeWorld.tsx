import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ObsidianChromeWorldProps } from "./types";
import {
  detectWebGLSupport,
  prefersReducedMotion,
  subscribeReducedMotion,
} from "./webglCapabilities";

const LazyObsidianChromeWorldCanvas = lazy(() => import("./ObsidianChromeWorldCanvas"));

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WorldErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function ObsidianWorldFallback({ theme }: { theme: "light" | "dark" }) {
  const isDark = theme === "dark";
  return (
    <div
      aria-hidden="true"
      className="h-full w-full transition-colors duration-300"
      style={{
        background: isDark
          ? "radial-gradient(circle at 74% 34%, rgba(255,255,255,0.08) 0%, rgba(160,174,192,0.03) 28%, #060608 68%)"
          : "radial-gradient(circle at 74% 34%, rgba(15,23,42,0.08) 0%, rgba(148,163,184,0.05) 30%, #FAFAFA 68%)",
      }}
    />
  );
}

/**
 * Full-Viewport Scroll-Choreographed 3D Obsidian & Liquid Chrome World.
 * - Mounted fixed behind the entire portfolio (`fixed inset-0 z-0 pointer-events-none`).
 * - Lazy-loads Three.js inside the isolated `vendor-three` async chunk.
 * - React 18 StrictMode safe, capped DPR, reduced-motion static mode, and WebGL fallback.
 */
export function ObsidianChromeWorld({
  scrollProgress,
  theme,
  activeSection = "home",
  className,
}: ObsidianChromeWorldProps) {
  const [webglReady, setWebglReady] = useState<boolean>(() => detectWebGLSupport());
  const [contextFailed, setContextFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
    return subscribeReducedMotion(setReducedMotion);
  }, []);

  const canRenderWebGL = webglReady && !contextFailed;
  const fallbackNode = <ObsidianWorldFallback theme={theme} />;

  return (
    <div
      aria-hidden="true"
      data-testid="obsidian-chrome-world"
      className={cn("pointer-events-none fixed inset-0 z-0 overflow-hidden", className)}
    >
      {canRenderWebGL ? (
        <WorldErrorBoundary fallback={fallbackNode}>
          <Suspense fallback={fallbackNode}>
            <LazyObsidianChromeWorldCanvas
              scrollProgress={scrollProgress}
              theme={theme}
              activeSection={activeSection}
              reducedMotion={reducedMotion}
              onContextLost={() => setContextFailed(true)}
            />
          </Suspense>
        </WorldErrorBoundary>
      ) : (
        fallbackNode
      )}
    </div>
  );
}

export default ObsidianChromeWorld;
