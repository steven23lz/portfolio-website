import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SystemArchitectureFallback } from "./SystemArchitectureFallback";
import { SYSTEM_TIERS, type SystemHeroStageProps, type SystemTierId } from "./types";
import {
  detectWebGLSupport,
  prefersReducedMotion,
  subscribeReducedMotion,
} from "./webglCapabilities";

const LazyArchitectureCanvas = lazy(() => import("./SystemArchitectureCanvas"));

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Touchpoint #1: Interactive Hero 3D Architectural Maquette Stage.
 * - Reserved fixed heights per breakpoint (0.00 CLS).
 * - Lazy-loads Three.js in its own async chunk with an identical isometric SVG Suspense fallback.
 * - Graceful degradation for WebGL unavailable, context lost, and prefers-reduced-motion.
 * - Docked 4-tier accessible legend bar separated by a 1px border (zero text over the 3D mesh).
 */
export function SystemHeroStage({
  theme,
  activeTier,
  onSelectTier,
  scrollProgress = 0,
  className,
}: SystemHeroStageProps) {
  const [webglReady, setWebglReady] = useState<boolean>(() => detectWebGLSupport());
  const [contextFailed, setContextFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [hoveredTier, setHoveredTier] = useState<SystemTierId | null>(null);

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
    return subscribeReducedMotion(setReducedMotion);
  }, []);

  const canRenderWebGL = webglReady && !contextFailed;
  const displayedTierId = hoveredTier ?? activeTier;
  const displayedTier = SYSTEM_TIERS.find((t) => t.id === displayedTierId) ?? null;

  const handleToggleTier = (tier: SystemTierId) => {
    onSelectTier?.(activeTier === tier ? null : tier);
  };

  const fallbackNode = (
    <SystemArchitectureFallback
      theme={theme}
      activeTier={activeTier}
      hoveredTier={hoveredTier}
      reducedMotion={reducedMotion}
      onSelectTier={onSelectTier}
      onHoverTier={setHoveredTier}
    />
  );

  const interactionBadge = !canRenderWebGL
    ? "SCHEMATIC VIEW"
    : reducedMotion
      ? "STATIC VIEW"
      : "DRAG / HOVER";

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden rounded-xl border border-line-subtle bg-surface-alt",
        className
      )}
    >
      {/* Reserved-height isolated architectural 3D viewport (0.00 CLS) */}
      <div className="drafting-grid relative isolate h-[300px] w-full sm:h-[360px] lg:h-[430px] xl:h-[468px]">
        {/* Architectural drafting corner tick marks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-2.5 z-10 font-mono text-[11px] leading-none text-ink-muted/60"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 z-10 font-mono text-[11px] leading-none text-ink-muted/60"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 font-mono text-[11px] leading-none text-ink-muted/60"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 font-mono text-[11px] leading-none text-ink-muted/60"
        >
          +
        </span>

        {/* Solid high-contrast top corner technical chips (never raw floating copy over mesh) */}
        <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded border border-line-subtle bg-surface/95 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.07em] text-ink-secondary shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            FIG. 00 · MODULAR SYSTEM
          </span>
          <span className="hidden rounded border border-line-subtle bg-surface/95 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.07em] text-ink-muted sm:inline-flex">
            {interactionBadge}
          </span>
        </div>

        {/* WebGL Canvas or Isometric SVG Fallback */}
        <div className="relative z-0 h-full w-full">
          {canRenderWebGL ? (
            <CanvasErrorBoundary fallback={fallbackNode}>
              <Suspense fallback={fallbackNode}>
                <LazyArchitectureCanvas
                  theme={theme}
                  activeTier={activeTier}
                  hoveredTier={hoveredTier}
                  scrollProgress={scrollProgress}
                  reducedMotion={reducedMotion}
                  onHoverTier={setHoveredTier}
                  onSelectTier={onSelectTier}
                  onContextLost={() => setContextFailed(true)}
                />
              </Suspense>
            </CanvasErrorBoundary>
          ) : (
            fallbackNode
          )}
        </div>
      </div>

      {/* Docked 4-Tier Accessible Legend Bar — strictly separated by 1px hairline border */}
      <div className="border-t border-line-subtle bg-surface">
        <div
          role="group"
          aria-label="Inspect system architecture layers"
          className="grid grid-cols-2 gap-px bg-line-subtle sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4"
        >
          {SYSTEM_TIERS.map((tier) => {
            const isSelected = activeTier === tier.id;
            const isHovered = hoveredTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleToggleTier(tier.id)}
                onMouseEnter={() => setHoveredTier(tier.id)}
                onMouseLeave={() => setHoveredTier(null)}
                onFocus={() => setHoveredTier(tier.id)}
                onBlur={() => setHoveredTier(null)}
                className={cn(
                  "group relative flex items-center justify-between gap-1 px-2.5 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.02em] transition-colors xl:px-2 xl:text-[10.5px]",
                  "focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent",
                  isSelected
                    ? "bg-surface-alt font-medium text-ink"
                    : isHovered
                      ? "bg-surface-alt/80 text-ink"
                      : "bg-surface text-ink-secondary hover:bg-surface-alt/70 hover:text-ink"
                )}
              >
                <span className="whitespace-nowrap">{tier.label}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
                    isSelected
                      ? "bg-accent"
                      : isHovered
                        ? "bg-accent/60"
                        : "bg-line-strong/40 group-hover:bg-accent/50"
                  )}
                />
              </button>
            );
          })}
        </div>

        {/* Accessible live specification readout */}
        <div
          aria-live="polite"
          className="flex flex-col gap-0.5 border-t border-line-subtle bg-surface px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          {displayedTier ? (
            <>
              <p className="text-xs leading-snug text-ink-secondary">
                <span className="font-mono font-medium uppercase text-accent">
                  {displayedTier.code} · {displayedTier.shortLabel}:
                </span>{" "}
                {displayedTier.summary}
              </p>
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                {displayedTier.stack}
              </span>
            </>
          ) : (
            <>
              <p className="text-xs leading-snug text-ink-secondary">
                Four-tier modular architecture shipped for clinics, local businesses, and SaaS teams.
              </p>
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                Click a layer to inspect
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default SystemHeroStage;
