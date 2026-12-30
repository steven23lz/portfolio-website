import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Maximize2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeviceShowcase3DCanvasHandle } from "./DeviceShowcase3DCanvas";
import type { DeviceRigMode, DeviceScreenInput, DeviceShowcase3DProps } from "./types";
import {
  detectWebGLSupport,
  prefersReducedMotion,
  subscribeReducedMotion,
} from "./webglCapabilities";

const LazyDeviceShowcase3DCanvas = lazy(() => import("./DeviceShowcase3DCanvas"));

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class DeviceCanvasErrorBoundary extends Component<BoundaryProps, BoundaryState> {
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

const RIG_LABELS: Record<DeviceRigMode, string> = {
  laptop: "3D UNIBODY WORKSTATION",
  phone: "3D TITANIUM SMARTPHONE",
  "dual-laptop-phone": "3D DUAL ECOSYSTEM RIG",
  "audio-hardware": "3D STUDIO DSP CONSOLE",
};

function DeviceShowcaseFallback({
  theme,
  rigMode,
  projectTitle,
  laptopImage,
  phoneImage,
  brandIcon,
}: {
  theme: "light" | "dark";
  rigMode: DeviceRigMode;
  projectTitle: string;
  laptopImage?: DeviceScreenInput;
  phoneImage?: DeviceScreenInput;
  brandIcon?: string;
}) {
  const isDark = theme === "dark";
  const frameClass = isDark
    ? "border-white/15 bg-[#090A0E] text-white"
    : "border-zinc-300 bg-zinc-950 text-white";

  if (rigMode === "audio-hardware") {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <div
          className={cn(
            "w-full max-w-md rounded-xl border p-5 shadow-2xl",
            frameClass
          )}
        >
          <div className="flex items-center gap-3 border-b border-white/10 pb-3.5">
            {brandIcon ? (
              <img
                src={brandIcon}
                alt={`${projectTitle} icon`}
                className="h-10 w-10 rounded-lg border border-white/15 object-contain"
              />
            ) : null}
            <div>
              <p className="font-display text-sm font-semibold tracking-tight text-white">
                {projectTitle}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400">
                48kHz WASAPI · ONNX DirectML · RVC v2
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-[10px] text-zinc-300">
            <div className="rounded border border-white/10 bg-white/[0.04] px-2.5 py-2">
              <div className="text-zinc-500">ENGINE</div>
              <div className="mt-0.5 text-white">WASAPI 48k</div>
            </div>
            <div className="rounded border border-white/10 bg-white/[0.04] px-2.5 py-2">
              <div className="text-zinc-500">VOICE AI</div>
              <div className="mt-0.5 text-white">DirectML GPU</div>
            </div>
            <div className="rounded border border-white/10 bg-white/[0.04] px-2.5 py-2">
              <div className="text-zinc-500">DSP CHAIN</div>
              <div className="mt-0.5 text-white">35 Zero-Lat</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center gap-4 p-5 sm:p-8">
      {(rigMode === "laptop" || rigMode === "dual-laptop-phone") && laptopImage ? (
        <div
          className={cn(
            "relative flex max-h-full flex-1 flex-col overflow-hidden rounded-xl border p-2 shadow-2xl",
            frameClass,
            rigMode === "dual-laptop-phone" ? "max-w-[66%]" : "max-w-xl"
          )}
        >
          <img
            src={laptopImage.src}
            alt={laptopImage.caption || `${projectTitle} — ${laptopImage.label}`}
            className="max-h-[300px] w-full rounded-md bg-[#08090D] object-contain"
          />
        </div>
      ) : null}

      {(rigMode === "phone" || rigMode === "dual-laptop-phone") && phoneImage ? (
        <div
          className={cn(
            "relative flex max-h-full flex-col overflow-hidden rounded-[22px] border-2 p-1.5 shadow-2xl",
            frameClass,
            rigMode === "dual-laptop-phone" ? "w-[132px] sm:w-[152px]" : "w-[190px] sm:w-[210px]"
          )}
        >
          <img
            src={phoneImage.src}
            alt={phoneImage.caption || `${projectTitle} — ${phoneImage.label}`}
            className="aspect-[9/19.5] w-full rounded-[16px] bg-[#08090D] object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Real Interactive WebGL 3D Device Showcase Stage.
 * - Renders sculpted 3D hardware (`laptop`, `phone`, `dual-laptop-phone`, `audio-hardware`)
 *   with high-contrast studio PMREM reflections and razor-sharp aspect-fit real screenshots.
 * - Drag freely to orbit 360° with inertia, double-click or press Reset to recenter.
 * - Hard-pauses rAF via IntersectionObserver when off-screen (0% GPU usage).
 * - Graceful WebGL-disabled fallback and `prefers-reduced-motion` static frame support.
 */
export function DeviceShowcase3D({
  theme,
  rigMode,
  projectTitle,
  laptopImage,
  phoneImage,
  brandIcon,
  onInspectFullscreen,
  className,
}: DeviceShowcase3DProps) {
  const [webglReady, setWebglReady] = useState<boolean>(() => detectWebGLSupport());
  const [contextFailed, setContextFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const canvasRef = useRef<DeviceShowcase3DCanvasHandle | null>(null);

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
    return subscribeReducedMotion(setReducedMotion);
  }, []);

  const canRenderWebGL = webglReady && !contextFailed;
  const isDark = theme === "dark";

  const fallbackNode = (
    <DeviceShowcaseFallback
      theme={theme}
      rigMode={rigMode}
      projectTitle={projectTitle}
      laptopImage={laptopImage}
      phoneImage={phoneImage}
      brandIcon={brandIcon}
    />
  );

  const chipStyle = isDark
    ? "border-white/12 bg-[#090A0E]/85 text-zinc-300"
    : "border-zinc-900/12 bg-white/90 text-zinc-700";

  const btnStyle = isDark
    ? "border-white/15 bg-[#090A0E]/88 text-zinc-200 hover:border-white/35 hover:bg-white/10 hover:text-white"
    : "border-zinc-900/15 bg-white/92 text-zinc-800 hover:border-zinc-900/35 hover:bg-zinc-100 hover:text-zinc-950";

  const interactionBadge = !canRenderWebGL
    ? "FRAMED VIEW"
    : reducedMotion
      ? "STATIC 3D"
      : "DRAG TO ORBIT 360°";

  return (
    <div
      data-testid="device-showcase-3d"
      data-rig-mode={rigMode}
      className={cn(
        "relative isolate h-[340px] w-full overflow-hidden rounded-xl sm:h-[420px] lg:h-[470px]",
        isDark
          ? "border border-white/10 bg-[#0A0B0F]/75"
          : "border border-zinc-200 bg-zinc-100/75",
        className
      )}
    >
      {/* Subtle studio radial backdrop glow behind the 3D hardware (pure monochrome obsidian/silver) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 70% 62% at 50% 46%, rgba(255,255,255,0.075) 0%, rgba(148,163,184,0.025) 42%, rgba(6,6,8,0.12) 100%)"
            : "radial-gradient(ellipse 70% 62% at 50% 46%, rgba(255,255,255,0.9) 0%, rgba(226,232,240,0.45) 55%, rgba(212,216,226,0.22) 100%)",
        }}
      />

      {/* Top technical hardware badges */}
      <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-10 flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] backdrop-blur-md",
            chipStyle
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isDark ? "bg-white" : "bg-zinc-900"
            )}
          />
          {RIG_LABELS[rigMode]}
        </span>

        <span
          className={cn(
            "hidden rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] backdrop-blur-md sm:inline-flex",
            chipStyle
          )}
        >
          {interactionBadge}
        </span>
      </div>

      {/* Real WebGL 3D Hardware Canvas or Graceful Fallback */}
      <div className="relative z-[1] h-full w-full">
        {canRenderWebGL ? (
          <DeviceCanvasErrorBoundary fallback={fallbackNode}>
            <Suspense fallback={fallbackNode}>
              <LazyDeviceShowcase3DCanvas
                ref={canvasRef}
                theme={theme}
                rigMode={rigMode}
                projectTitle={projectTitle}
                laptopImage={laptopImage}
                phoneImage={phoneImage}
                brandIcon={brandIcon}
                reducedMotion={reducedMotion}
                onContextLost={() => setContextFailed(true)}
              />
            </Suspense>
          </DeviceCanvasErrorBoundary>
        ) : (
          fallbackNode
        )}
      </div>

      {/* Bottom-right subtle studio controls */}
      <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 z-10 flex items-center justify-between gap-2">
        <span
          className={cn(
            "hidden truncate rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] backdrop-blur-md md:inline-flex",
            chipStyle
          )}
        >
          {rigMode === "dual-laptop-phone" && phoneImage?.label && laptopImage?.label
            ? `${phoneImage.label} · ${laptopImage.label}`
            : rigMode === "phone"
              ? phoneImage?.label || "Mobile UI Preview"
              : laptopImage?.label || phoneImage?.label || "Real-Time DSP Hardware"}
        </span>

        <div className="pointer-events-auto ml-auto flex items-center gap-1.5">
          {canRenderWebGL ? (
            <button
              type="button"
              onClick={() => canvasRef.current?.resetView()}
              title="Reset 3D camera angle"
              aria-label="Reset 3D camera angle"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.07em] backdrop-blur-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                btnStyle
              )}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          ) : null}

          {onInspectFullscreen ? (
            <button
              type="button"
              onClick={onInspectFullscreen}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.07em] backdrop-blur-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                btnStyle
              )}
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              Inspect
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default DeviceShowcase3D;
