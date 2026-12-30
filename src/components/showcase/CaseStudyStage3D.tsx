import { useState } from "react";
import { ArrowUpRight, Cpu, Layers, Maximize2, Monitor, Smartphone } from "lucide-react";
import { useSpatialTilt } from "@/hooks/useSpatialTilt";
import { cn } from "@/lib/utils";
import type { CaseStudyStage3DProps } from "@/components/three/types";

/**
 * Touchpoint #2: GPU-Composited CSS 3D Case Study Device & Spatial Stage Showcase.
 * - 0 extra WebGL contexts (native HiDPI pixel fidelity for real software UI captures).
 * - Ref-driven pointer tilt via useSpatialTilt (0 React re-renders, clamped <= 5deg).
 * - Supports 4 aspect-safe variants: desktop-duo, desktop-wide, mobile-chassis, spec-architecture.
 * - Strictly preserves uncropped object-contain screenshots and click-to-lightbox triggers.
 */
export function CaseStudyStage3D({
  variant,
  title,
  images,
  activeIndex,
  onActiveIndexChange,
  onInspectFullscreen,
  callouts,
  architectureSummary,
  brandIcon,
  className,
}: CaseStudyStage3DProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const { stageRef, tiltHandlers } = useSpatialTilt<HTMLDivElement>({ maxTiltDeg: 4.5 });

  const isControlled = activeIndex !== undefined;
  const rawIndex = isControlled ? activeIndex : internalIndex;
  const safeIndex = images.length > 0 ? Math.min(Math.max(rawIndex, 0), images.length - 1) : 0;

  const selectIndex = (nextIdx: number) => {
    if (images.length === 0) return;
    const bounded = Math.min(Math.max(nextIdx, 0), images.length - 1);
    if (!isControlled) {
      setInternalIndex(bounded);
    }
    onActiveIndexChange?.(bounded);
  };

  const activeImage = images[safeIndex];
  const secondaryIndex = images.length > 1 ? (safeIndex + 1) % images.length : -1;
  const secondaryImage = secondaryIndex >= 0 ? images[secondaryIndex] : null;
  const trimmedCallouts = (callouts ?? []).slice(0, 2);

  // =========================================================================
  // VARIANT 4: SPEC-ARCHITECTURE (Honest architectural blueprint for apps w/o live captures)
  // =========================================================================
  if (variant === "spec-architecture") {
    return (
      <div
        ref={stageRef}
        {...tiltHandlers}
        className={cn(
          "spatial-stage-scene relative rounded-xl border border-line-subtle bg-surface-alt p-4 sm:p-6",
          className
        )}
      >
        <div className="spatial-stage-card drafting-grid relative overflow-hidden rounded-lg border border-line-subtle bg-surface p-5 shadow-sm sm:p-6">
          <div className="spatial-glare" aria-hidden="true" />

          {/* Header Plate */}
          <div className="spatial-stage-layer-front flex flex-wrap items-start justify-between gap-4 border-b border-line-subtle pb-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line-subtle bg-surface-alt p-2">
                {brandIcon ? (
                  <img
                    src={brandIcon}
                    alt={`${title} icon`}
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                ) : (
                  <Cpu className="h-5 w-5 text-accent" strokeWidth={1.6} aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
                  ARCHITECTURAL SPECIFICATION
                </p>
                <h4 className="mt-0.5 text-base font-semibold tracking-tight text-ink sm:text-lg">
                  {title}
                </h4>
              </div>
            </div>

            {images.length > 0 && (
              <button
                type="button"
                onClick={() => onInspectFullscreen(safeIndex)}
                className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                Inspect
              </button>
            )}
          </div>

          {/* Structured Key/Value Engineering Readout */}
          {architectureSummary && architectureSummary.length > 0 && (
            <dl className="spatial-stage-layer-front mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line-subtle bg-line-subtle sm:grid-cols-2">
              {architectureSummary.map((item) => (
                <div key={item.label} className="bg-surface px-3.5 py-3">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.07em] text-ink-muted">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-sm font-medium leading-snug text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* Elevated Callout Chips */}
          {trimmedCallouts.length > 0 && (
            <div className="spatial-stage-callout mt-4 flex flex-wrap items-center gap-2">
              {trimmedCallouts.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded border border-line-subtle bg-surface-alt px-2.5 py-1 font-mono text-[11px] text-ink-secondary"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  {chip}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VARIANT 3: MOBILE-CHASSIS (Portrait 9:19 Anodized Handheld Stage)
  // =========================================================================
  if (variant === "mobile-chassis") {
    return (
      <div
        ref={stageRef}
        {...tiltHandlers}
        className={cn(
          "spatial-stage-scene drafting-grid relative flex flex-col overflow-hidden rounded-xl border border-line-subtle bg-surface-alt",
          className
        )}
      >
        <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-5 py-7 sm:flex-row sm:items-center sm:justify-center sm:gap-8 sm:px-8 sm:py-9">
          {/* Portrait Handheld Chassis */}
          <div className="spatial-stage-card relative w-full max-w-[225px] shrink-0 sm:max-w-[242px]">
            <div
              className="spatial-stage-layer-front relative overflow-hidden rounded-[28px] border-[3px] border-ink/80 bg-[#141413] p-2 shadow-[0_24px_48px_-18px_rgba(14,14,13,0.45),0_2px_0_0_rgba(255,255,255,0.08)_inset]"
            >
              <div className="spatial-glare" aria-hidden="true" />

              {/* Subtle hardware speaker notch */}
              <div
                aria-hidden="true"
                className="mx-auto mb-1.5 h-1.5 w-14 rounded-full bg-[#2A2926]"
              />

              {/* Aspect-safe portrait screen */}
              {activeImage && (
                <button
                  type="button"
                  onClick={() => onInspectFullscreen(safeIndex)}
                  aria-label={`Inspect ${title} — ${activeImage.label} fullscreen`}
                  className="group relative block aspect-[9/19] w-full overflow-hidden rounded-[20px] bg-[#0E0E0D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <img
                    src={activeImage.src}
                    alt={`${title} — ${activeImage.label}`}
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                    loading="lazy"
                  />
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded border border-line-subtle bg-surface/95 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink opacity-90 shadow-sm transition-opacity group-hover:opacity-100">
                    <Maximize2 className="h-3 w-3 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    Zoom
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Flanking Architectural Telemetry & Callout Column */}
          <div className="spatial-stage-callout flex w-full max-w-[260px] flex-col gap-3">
            <div className="inline-flex items-center gap-1.5 self-start rounded border border-line-subtle bg-surface px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.07em] text-ink-secondary">
              <Smartphone className="h-3 w-3 text-accent" strokeWidth={1.6} aria-hidden="true" />
              MOBILE CHASSIS · 9:19
            </div>

            {trimmedCallouts.length > 0 && (
              <div className="flex flex-col gap-2">
                {trimmedCallouts.map((callout) => (
                  <div
                    key={callout}
                    className="flex items-center gap-2 rounded-lg border border-line-subtle bg-surface px-3 py-2 text-xs font-medium text-ink shadow-sm"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <span>{callout}</span>
                  </div>
                ))}
              </div>
            )}

            {architectureSummary && architectureSummary.length > 0 && (
              <dl className="divide-y divide-line-subtle overflow-hidden rounded-lg border border-line-subtle bg-surface">
                {architectureSummary.slice(0, 3).map((item) => (
                  <div key={item.label} className="px-3 py-2">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                      {item.label}
                    </dt>
                    <dd className="mt-0.5 text-xs font-medium text-ink">{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        {/* Footer Screen Switcher & Fullscreen Trigger */}
        <StageFooterBar
          images={images}
          safeIndex={safeIndex}
          onSelect={selectIndex}
          onInspect={() => onInspectFullscreen(safeIndex)}
        />
      </div>
    );
  }

  // =========================================================================
  // VARIANTS 1 & 2: DESKTOP-DUO & DESKTOP-WIDE (Architectural Multi-Plane Stage)
  // =========================================================================
  const showSecondaryPlane = variant === "desktop-duo" && secondaryImage !== null;

  return (
    <div
      ref={stageRef}
      {...tiltHandlers}
      className={cn(
        "spatial-stage-scene drafting-grid relative flex flex-col overflow-hidden rounded-xl border border-line-subtle bg-surface-alt",
        className
      )}
    >
      {/* Interactive 3D Stage Well */}
      <div
        className={cn(
          "relative flex flex-1 items-center justify-center px-4 py-6 sm:px-7 sm:py-8",
          showSecondaryPlane && "pt-9 sm:pt-11"
        )}
      >
        <div className="spatial-stage-card relative w-full">
          {/* Recessed Secondary Screen Plane (desktop-duo only, click to swap forward) */}
          {showSecondaryPlane && secondaryImage && (
            <button
              type="button"
              onClick={() => selectIndex(secondaryIndex)}
              aria-label={`Switch to ${secondaryImage.label}`}
              title={`Bring ${secondaryImage.label} to front`}
              className="spatial-stage-layer-back group absolute -top-4 right-0 hidden w-[84%] overflow-hidden rounded-lg border border-line-strong/60 bg-surface text-left opacity-80 shadow-md transition-opacity duration-200 hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:block"
              style={{
                transform: "translateZ(-22px) translateX(14px) translateY(-10px) rotateY(-4deg)",
              }}
            >
              <div className="flex items-center justify-between border-b border-line-subtle bg-surface-alt px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                <span className="truncate">{secondaryImage.label}</span>
                <span className="inline-flex items-center gap-1 text-accent">
                  <Layers className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                  Swap
                </span>
              </div>
              <div className="aspect-[16/9] w-full bg-[#121210] p-1.5">
                <img
                  src={secondaryImage.src}
                  alt={`${title} — ${secondaryImage.label}`}
                  className="h-full w-full object-contain opacity-85 transition-opacity group-hover:opacity-100"
                  loading="lazy"
                />
              </div>
            </button>
          )}

          {/* Primary Elevated Screen Frame (Z = +18px) */}
          <div
            className={cn(
              "spatial-stage-layer-front relative overflow-hidden rounded-lg border border-line-strong/70 bg-surface shadow-[0_22px_48px_-20px_rgba(14,14,13,0.34)]",
              showSecondaryPlane && "sm:w-[92%]"
            )}
          >
            <div className="spatial-glare" aria-hidden="true" />

            {/* Minimal Anodized Window Chrome */}
            <div className="flex items-center justify-between gap-2 border-b border-line-subtle bg-surface px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <Monitor className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                <span className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-secondary">
                  {activeImage ? activeImage.label : title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onInspectFullscreen(safeIndex)}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-line-subtle bg-surface-alt px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-secondary transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Maximize2 className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                <span className="hidden sm:inline">Fullscreen</span>
              </button>
            </div>

            {/* Razor-Sharp Uncropped Screenshot Surface (object-contain) */}
            {activeImage && (
              <button
                type="button"
                onClick={() => onInspectFullscreen(safeIndex)}
                aria-label={`Inspect ${title} — ${activeImage.label} fullscreen`}
                className="group relative block aspect-[16/9.4] w-full bg-[#141413] p-1.5 sm:p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
              >
                <img
                  src={activeImage.src}
                  alt={`${title} — ${activeImage.label}`}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                  loading="lazy"
                />
              </button>
            )}
          </div>

          {/* Floating Architectural Callout Badges (Z = +28px, max 2) */}
          {trimmedCallouts.length > 0 && (
            <div className="spatial-stage-callout mt-3 flex flex-wrap items-center gap-2 sm:mt-3.5">
              {trimmedCallouts.map((callout) => (
                <span
                  key={callout}
                  className="inline-flex items-center gap-1.5 rounded border border-line-subtle bg-surface/95 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-secondary shadow-sm"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  {callout}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Docked Screen Switcher & Fullscreen Inspection Strip */}
      <StageFooterBar
        images={images}
        safeIndex={safeIndex}
        onSelect={selectIndex}
        onInspect={() => onInspectFullscreen(safeIndex)}
      />
    </div>
  );
}

interface StageFooterBarProps {
  images: CaseStudyStage3DProps["images"];
  safeIndex: number;
  onSelect: (index: number) => void;
  onInspect: () => void;
}

function StageFooterBar({ images, safeIndex, onSelect, onInspect }: StageFooterBarProps) {
  const activeImage = images[safeIndex];

  return (
    <div className="border-t border-line-subtle bg-surface">
      {images.length > 1 && (
        <div
          role="tablist"
          aria-label="Switch system view"
          className="flex flex-wrap items-center gap-1.5 border-b border-line-subtle px-3 py-2"
        >
          {images.map((img, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={`${img.src}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => onSelect(idx)}
                className={cn(
                  "shrink-0 rounded px-2.5 py-1 font-mono text-[11px] transition-colors",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isCurrent
                    ? "bg-accent font-medium text-accent-fg"
                    : "bg-surface-alt text-ink-secondary hover:text-ink"
                )}
              >
                {String(idx + 1).padStart(2, "0")} · {img.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
        <p className="min-w-0 truncate text-xs text-ink-secondary">
          {activeImage?.caption ?? "Verified production interface capture"}
        </p>
        <button
          type="button"
          onClick={onInspect}
          className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-accent transition-colors hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Inspect
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default CaseStudyStage3D;
