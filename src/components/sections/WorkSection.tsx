import { useState, type CSSProperties } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ExternalLink,
  Laptop,
  Layers,
  Maximize2,
  Sliders,
  Smartphone,
} from "lucide-react";
import { DeviceShowcase3D } from "@/components/three/DeviceShowcase3D";
import type { DeviceRigMode, ThemeMode } from "@/components/three/types";
import {
  PROJECTS_DATA,
  type ProjectCategory,
  type ProjectItem,
} from "@/data/portfolioData";
import { cn } from "@/lib/utils";

export interface WorkSectionProps {
  theme: ThemeMode;
  activeCategory: ProjectCategory;
  onCategoryChange: (category: ProjectCategory) => void;
  activeProjectId: string;
  onSelectProject: (projectId: string, scrollToShowroom?: boolean) => void;
  expandedDetails: Record<string, boolean>;
  onToggleDetails: (projectId: string) => void;
  onInspectProject: (project: ProjectItem, imageIndex?: number) => void;
}

const FILTER_TABS: ReadonlyArray<{
  id: ProjectCategory;
  label: string;
  count: string;
}> = [
  { id: "all", label: "All Work", count: "07" },
  { id: "business", label: "Business Systems", count: "03" },
  { id: "products", label: "Products & AI", count: "02" },
  { id: "interactive", label: "Interactive", count: "02" },
];

function RigIcon({ mode, className }: { mode: DeviceRigMode; className?: string }) {
  switch (mode) {
    case "phone-trio":
    case "phone":
      return <Smartphone className={className} strokeWidth={1.65} aria-hidden="true" />;
    case "dual-laptop-phone":
      return <Layers className={className} strokeWidth={1.65} aria-hidden="true" />;
    case "audio-hardware":
      return <Sliders className={className} strokeWidth={1.65} aria-hidden="true" />;
    case "laptop":
    default:
      return <Laptop className={className} strokeWidth={1.65} aria-hidden="true" />;
  }
}

export function WorkSection({
  theme,
  activeCategory,
  onCategoryChange,
  activeProjectId,
  onSelectProject,
  expandedDetails,
  onToggleDetails,
  onInspectProject,
}: WorkSectionProps) {
  const [screenIndexByProject, setScreenIndexByProject] = useState<Record<string, number>>({});

  const filteredProjects = PROJECTS_DATA.filter((project) =>
    activeCategory === "all" ? true : project.category === activeCategory
  );

  const activeProject =
    filteredProjects.find((p) => p.id === activeProjectId) ??
    PROJECTS_DATA.find((p) => p.id === activeProjectId) ??
    PROJECTS_DATA[0];

  // Resolve switchable screens for the active hardware rig
  const switchableScreens =
    activeProject.rigMode === "phone-trio" || activeProject.rigMode === "dual-laptop-phone"
      ? activeProject.phoneImages ?? []
      : activeProject.rigMode === "phone"
        ? activeProject.phoneImages ?? activeProject.images
        : activeProject.images;

  const rawScreenIdx = screenIndexByProject[activeProject.id] ?? 0;
  const activeScreenIdx =
    switchableScreens.length > 0
      ? Math.min(Math.max(rawScreenIdx, 0), switchableScreens.length - 1)
      : 0;

  const laptopImage =
    activeProject.rigMode === "dual-laptop-phone"
      ? activeProject.laptopImage
      : activeProject.rigMode === "laptop"
        ? switchableScreens[activeScreenIdx]
        : undefined;

  const phoneImage =
    activeProject.rigMode === "dual-laptop-phone" || activeProject.rigMode === "phone"
      ? switchableScreens[activeScreenIdx]
      : undefined;

  const phoneTrioImages =
    activeProject.rigMode === "phone-trio" ? activeProject.phoneImages : undefined;

  const activeCaption =
    activeProject.rigMode === "phone-trio"
      ? switchableScreens[activeScreenIdx]?.caption
      : activeProject.rigMode === "dual-laptop-phone"
        ? phoneImage?.caption ?? activeProject.laptopImage?.caption
        : laptopImage?.caption ?? phoneImage?.caption;

  const isDetailsOpen = Boolean(expandedDetails[activeProject.id]);
  const detailsId = `showroom-details-${activeProject.id}`;

  const handleSelectScreen = (idx: number) => {
    setScreenIndexByProject((prev) => ({ ...prev, [activeProject.id]: idx }));
  };

  // For phone-trio & dual rig (Pawik), images[] is [...phoneImages, laptopImage], so activeScreenIdx aligns with phone screen
  const activeFullscreenIndex =
    activeProject.images.length > 0
      ? Math.min(activeScreenIdx, activeProject.images.length - 1)
      : 0;

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="border-t border-line-subtle/80 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        {/* Section Header + Category Filter Tabs */}
        <div className="flex flex-col gap-6 pb-8 sm:pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[58ch]">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.09em] text-ink">
              02 / Interactive 3D Hardware Showroom
            </p>
            <h2
              id="work-heading"
              className="display-heading mt-3 font-display text-[clamp(2rem,3.6vw,3.25rem)] font-bold leading-[1.04] text-ink"
            >
              Shipped systems, rendered on live 3D hardware.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-secondary">
              Drag any hardware model 360°, switch real application screens live on the 3D laptop or
              smartphone, or open fullscreen inspection across all 7 verified builds.
            </p>
          </div>

          {/* Category Filter Tabs (View Transitions powered in App) */}
          <div
            role="tablist"
            aria-label="Filter case studies by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_TABS.map((tab) => {
              const isSelected = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onCategoryChange(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-[6px] border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors",
                    isSelected
                      ? "border-accent bg-accent font-medium text-accent-fg"
                      : "chrome-panel-interactive text-ink-secondary hover:text-ink"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      isSelected ? "text-accent-fg/80" : "text-ink-muted"
                    )}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Project Selector Strip (Live 3D Stage Switcher) */}
        <div
          id="work-showroom"
          className="scroll-mt-24"
        >
          <div
            role="tablist"
            aria-label="Select project to load in the 3D Hardware Showroom"
            className="chrome-panel mb-5 flex flex-wrap items-center gap-1.5 rounded-xl p-2"
          >
            {filteredProjects.map((project) => {
              const isSelected = project.id === activeProject.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectProject(project.id, false)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 font-mono text-[11px] transition-colors",
                    isSelected
                      ? "bg-accent font-semibold text-accent-fg shadow-sm"
                      : "text-ink-secondary hover:bg-surface-alt/90 hover:text-ink"
                  )}
                >
                  <span
                    className={cn(
                      "text-[10px]",
                      isSelected ? "text-accent-fg/75" : "text-ink-muted"
                    )}
                  >
                    {project.num}
                  </span>
                  <RigIcon mode={project.rigMode} className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{project.shortTitle}</span>
                </button>
              );
            })}
          </div>

          {/* CENTERPIECE: Full-Width Interactive 3D Hardware Showroom */}
          <div className="chrome-panel overflow-hidden rounded-2xl p-4 sm:p-6 lg:p-7">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left 7 Columns: Real WebGL 3D Hardware Stage + Live Screen Switcher */}
              <div className="min-w-0 lg:col-span-7">
                <DeviceShowcase3D
                  theme={theme}
                  rigMode={activeProject.rigMode}
                  projectTitle={activeProject.title}
                  laptopImage={laptopImage}
                  phoneImage={phoneImage}
                  phoneTrioImages={phoneTrioImages}
                  activePhoneIndex={
                    activeProject.rigMode === "phone-trio" ? activeScreenIdx : undefined
                  }
                  onSelectPhoneIndex={
                    activeProject.rigMode === "phone-trio" ? handleSelectScreen : undefined
                  }
                  brandIcon={activeProject.brandIcon}
                  onInspectFullscreen={() =>
                    onInspectProject(activeProject, activeFullscreenIndex)
                  }
                  className="h-[420px] sm:h-[500px] lg:h-[540px]"
                />

                {/* Live Screen Switcher Bar & Caption */}
                <div className="mt-4 rounded-xl border border-line-subtle bg-surface-alt/70 p-3.5 sm:p-4">
                  {activeProject.rigMode === "phone-trio" ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink">
                          <Smartphone className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                          <span>Click any 3D phone or drag 360°</span>
                        </span>
                        {activeProject.laptopImage && (
                          <button
                            type="button"
                            onClick={() =>
                              onInspectProject(activeProject, activeProject.images.length - 1)
                            }
                            className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-secondary underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-accent"
                          >
                            <span>View Cloud Admin SPA in Lightbox</span>
                            <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {switchableScreens.map((screen, idx) => {
                          const selected = idx === activeScreenIdx;
                          return (
                            <button
                              key={screen.src}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => handleSelectScreen(idx)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 font-mono text-[11px] transition-colors",
                                selected
                                  ? "border-accent bg-accent font-medium text-accent-fg"
                                  : "border-line-subtle bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                              )}
                            >
                              <span>{String(idx + 1).padStart(2, "0")}</span>
                              <span>·</span>
                              <span>{screen.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {activeCaption && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs leading-relaxed text-ink-secondary">
                            {activeCaption}
                          </p>
                          <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-muted">
                            {activeScreenIdx + 1} / {Math.max(switchableScreens.length, 1)}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : activeProject.rigMode === "dual-laptop-phone" ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink">
                          Switch Live 3D Phone Screen ({switchableScreens.length} Android Captures)
                        </span>
                        {activeProject.laptopImage && (
                          <button
                            type="button"
                            onClick={() =>
                              onInspectProject(activeProject, activeProject.images.length - 1)
                            }
                            className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-secondary transition-colors hover:text-ink"
                          >
                            <Laptop className="h-3 w-3" strokeWidth={1.65} aria-hidden="true" />
                            <span>3D Laptop: {activeProject.laptopImage.label}</span>
                            <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {switchableScreens.map((screen, idx) => {
                          const selected = idx === activeScreenIdx;
                          return (
                            <button
                              key={screen.src}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => handleSelectScreen(idx)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 font-mono text-[11px] transition-colors",
                                selected
                                  ? "border-accent bg-accent font-medium text-accent-fg"
                                  : "border-line-subtle bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                              )}
                            >
                              <span>{String(idx + 1).padStart(2, "0")}</span>
                              <span>·</span>
                              <span>{screen.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {activeCaption && (
                        <p className="text-xs leading-relaxed text-ink-secondary">
                          {activeCaption}
                        </p>
                      )}
                    </div>
                  ) : activeProject.rigMode === "audio-hardware" ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-secondary">
                        Live 3D Studio DSP Hardware · 48 kHz WASAPI · 35 Zero-Latency FX · ONNX
                        DirectML GPU
                      </p>
                      <button
                        type="button"
                        onClick={() => onInspectProject(activeProject, 0)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink underline decoration-line-strong underline-offset-4 hover:decoration-accent"
                      >
                        <span>Full Architecture Sheet</span>
                        <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {switchableScreens.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {switchableScreens.map((screen, idx) => {
                            const selected = idx === activeScreenIdx;
                            return (
                              <button
                                key={screen.src}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => handleSelectScreen(idx)}
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 font-mono text-[11px] transition-colors",
                                  selected
                                    ? "border-accent bg-accent font-medium text-accent-fg"
                                    : "border-line-subtle bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                                )}
                              >
                                <span>{String(idx + 1).padStart(2, "0")}</span>
                                <span>·</span>
                                <span>{screen.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {activeCaption && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs leading-relaxed text-ink-secondary">
                            {activeCaption}
                          </p>
                          <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-muted">
                            {activeScreenIdx + 1} / {Math.max(switchableScreens.length, 1)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right 5 Columns: Business Case Study Panel */}
              <div className="flex min-w-0 flex-col justify-between lg:col-span-5">
                <div>
                  {/* Case Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.07em]">
                      <span className="font-semibold text-ink">CASE {activeProject.num}</span>
                      <span className="text-ink-muted" aria-hidden="true">
                        /
                      </span>
                      <span className="text-ink-secondary">{activeProject.domain}</span>
                      <span className="text-ink-muted" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-ink-muted">{activeProject.year}</span>
                    </div>

                    {activeProject.liveUrl && (
                      <a
                        href={activeProject.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded border border-line-strong bg-surface-alt px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg"
                      >
                        <span>Live PWA</span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {/* Title + Optional Brand Icon */}
                  <div className="mt-3 flex items-start gap-3">
                    {activeProject.brandIcon && (
                      <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line-subtle bg-surface-alt p-1.5">
                        <img
                          src={activeProject.brandIcon}
                          alt={`${activeProject.shortTitle} icon`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    )}
                    <h3 className="display-heading font-display text-[clamp(1.375rem,2.1vw,1.8rem)] font-bold leading-[1.15] text-ink">
                      {activeProject.title}
                    </h3>
                  </div>

                  {/* Verified Stack Pills */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {activeProject.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-line-subtle bg-surface-alt/80 px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Operational Problem -> Engineered Solution */}
                  <div className="mt-5 space-y-4 border-t border-line-subtle pt-5">
                    <div>
                      <h4 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                        01 · Operational Problem
                      </h4>
                      <p className="mt-1.5 text-[14px] leading-[1.62] text-ink-secondary">
                        {activeProject.problem}
                      </p>
                    </div>

                    <div>
                      <h4 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                        02 · Engineered Solution
                      </h4>
                      <p className="mt-1.5 text-[14px] leading-[1.62] text-ink">
                        {activeProject.solution}
                      </p>
                    </div>
                  </div>

                  {/* Action Controls: Inspect Fullscreen + Expand Architecture Drawer */}
                  <div className="mt-6 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onInspectProject(activeProject, activeFullscreenIndex)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[6px] bg-accent px-4 text-[13px] font-semibold text-accent-fg transition-transform duration-150 ease-architectural hover:-translate-y-[1px] hover:bg-accent-hover"
                    >
                      <span>Inspect Fullscreen</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      aria-expanded={isDetailsOpen}
                      aria-controls={detailsId}
                      onClick={() => onToggleDetails(activeProject.id)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-line-strong bg-surface-alt/80 px-3.5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink transition-colors hover:border-accent"
                    >
                      <span>{isDetailsOpen ? "Hide Architecture" : "03 · Architecture"}</span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200",
                          isDetailsOpen && "rotate-180"
                        )}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Discrete Expandable Architecture Drawer (.project-details) */}
                  <div
                    id={detailsId}
                    className={cn("project-details", isDetailsOpen && "is-open")}
                  >
                    <div className="rounded-xl border border-line-subtle bg-surface-alt/75 p-4">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-ink">
                        Verified Capabilities &amp; Spec Sheet
                      </p>
                      <ul className="mt-2.5 space-y-1.5">
                        {activeProject.capabilities.map((cap) => (
                          <li
                            key={cap}
                            className="flex items-start gap-2 text-[12.5px] leading-snug text-ink-secondary"
                          >
                            <Check
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3.5 border-t border-line-subtle pt-3 text-[12.5px] leading-relaxed text-ink-secondary">
                        {activeProject.architectureNote}
                      </p>
                      <p className="mt-2 font-mono text-[10.5px] text-ink-muted">
                        Role: {activeProject.role}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* COMPACT 7-PROJECT ARCHITECTURAL GRID */}
        <div className="mt-12 sm:mt-16">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-y border-line-subtle py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
            <span>Verified Builds Index · {String(filteredProjects.length).padStart(2, "0")} Projects</span>
            <span className="hidden sm:inline">Click any card to load live in the 3D Hardware Stage</span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => {
              const isLoaded = project.id === activeProject.id;
              const previewImg =
                project.rigMode === "dual-laptop-phone"
                  ? project.laptopImage
                  : project.rigMode === "phone-trio"
                    ? project.phoneImages?.[0] ?? project.images[0]
                    : project.images[0];
              const secondaryPhoneImg =
                project.rigMode === "dual-laptop-phone"
                  ? project.phoneImages?.[0]
                  : project.rigMode === "phone-trio"
                    ? project.phoneImages?.[1]
                    : undefined;

              return (
                <article
                  key={project.id}
                  id={`project-${project.id}`}
                  style={{ viewTransitionName: project.vtName } as CSSProperties}
                  className={cn(
                    "project-card-vt chrome-panel-interactive flex min-w-0 scroll-mt-24 flex-col justify-between overflow-hidden rounded-xl",
                    isLoaded && "border-accent ring-1 ring-accent/40"
                  )}
                >
                  <div>
                    {/* Thumbnail / Hardware Preview Plate */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line-subtle bg-[#08090D]">
                      {project.rigMode === "audio-hardware" ? (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-5 text-center">
                          {project.brandIcon && (
                            <img
                              src={project.brandIcon}
                              alt={`${project.shortTitle} icon`}
                              className="h-12 w-12 rounded-xl border border-white/15 bg-white/[0.04] p-1.5 object-contain"
                              loading="lazy"
                            />
                          )}
                          <div>
                            <p className="font-display text-sm font-semibold text-white">
                              {project.shortTitle}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.07em] text-zinc-400">
                              48 kHz WASAPI · ONNX DirectML GPU
                            </p>
                          </div>
                        </div>
                      ) : project.rigMode === "phone-trio" && previewImg ? (
                        <div
                          className="relative flex h-full w-full items-end justify-center gap-3 px-4 pt-9 pb-2.5"
                          style={{
                            background:
                              "radial-gradient(ellipse 75% 70% at 50% 62%, rgba(226,232,240,0.16) 0%, rgba(148,163,184,0.05) 48%, rgba(8,9,13,1) 100%)",
                          }}
                        >
                          {/* Primary Android Phone Frame (Today & Coach Pawik) */}
                          <div className="relative z-10 h-full overflow-hidden rounded-[14px] border-2 border-zinc-300/45 bg-[#050608] p-[3px] shadow-[0_12px_28px_rgba(0,0,0,0.75)]">
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1 left-1/2 z-10 h-1 w-6 -translate-x-1/2 rounded-full bg-zinc-700/80"
                            />
                            <img
                              src={previewImg.src}
                              alt={`${project.title} — ${previewImg.label}`}
                              loading="lazy"
                              className="h-full w-auto rounded-[10px] object-contain"
                            />
                          </div>

                          {/* Secondary Android Phone Frame (Strength Workout) */}
                          {secondaryPhoneImg && (
                            <div className="relative z-10 h-[94%] overflow-hidden rounded-[14px] border-2 border-zinc-400/35 bg-[#050608] p-[3px] shadow-[0_12px_28px_rgba(0,0,0,0.75)]">
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1 left-1/2 z-10 h-1 w-6 -translate-x-1/2 rounded-full bg-zinc-700/80"
                              />
                              <img
                                src={secondaryPhoneImg.src}
                                alt={`${project.title} — ${secondaryPhoneImg.label}`}
                                loading="lazy"
                                className="h-full w-auto rounded-[10px] object-contain"
                              />
                            </div>
                          )}
                        </div>
                      ) : project.rigMode === "dual-laptop-phone" && previewImg ? (
                        <div className="relative flex h-full w-full items-center justify-center p-3">
                          <img
                            src={previewImg.src}
                            alt={`${project.title} — ${previewImg.label}`}
                            loading="lazy"
                            className="h-full w-[82%] rounded border border-white/10 object-cover object-top"
                          />
                          {secondaryPhoneImg && (
                            <img
                              src={secondaryPhoneImg.src}
                              alt={`${project.title} — ${secondaryPhoneImg.label}`}
                              loading="lazy"
                              className="absolute right-3 bottom-2.5 h-[80%] w-auto rounded-[10px] border border-white/25 bg-[#060608] object-contain shadow-2xl"
                            />
                          )}
                        </div>
                      ) : project.rigMode === "phone" && previewImg ? (
                        <div
                          className="relative flex h-full w-full items-end justify-center px-4 pt-9 pb-2.5"
                          style={{
                            background:
                              "radial-gradient(ellipse 68% 68% at 50% 62%, rgba(226,232,240,0.14) 0%, rgba(148,163,184,0.04) 48%, rgba(8,9,13,1) 100%)",
                          }}
                        >
                          <div className="relative h-full overflow-hidden rounded-[14px] border-2 border-zinc-300/40 bg-[#050608] p-[3px] shadow-[0_12px_28px_rgba(0,0,0,0.75)]">
                            <img
                              src={previewImg.src}
                              alt={`${project.title} — ${previewImg.label}`}
                              loading="lazy"
                              className="h-full w-auto rounded-[10px] object-contain"
                            />
                          </div>
                        </div>
                      ) : previewImg ? (
                        <img
                          src={previewImg.src}
                          alt={`${project.title} — ${previewImg.label}`}
                          loading="lazy"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : null}

                      {/* Top Hardware Badge + Active Status */}
                      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-[#060608]/85 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-zinc-200 backdrop-blur-md">
                          <RigIcon mode={project.rigMode} className="h-3 w-3" />
                          <span>{project.rigBadgeLabel}</span>
                        </span>

                        {isLoaded && (
                          <span className="rounded bg-white px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.07em] text-[#060608]">
                            On Stage
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.07em]">
                        <span className="font-medium text-ink">
                          {project.num} · {project.domain}
                        </span>
                        <span className="text-ink-muted">{project.year}</span>
                      </div>

                      <h3 className="display-heading mt-2 font-display text-[17px] font-bold leading-snug text-ink">
                        {project.title}
                      </h3>

                      <p className="mt-2 text-[13.5px] leading-[1.55] text-ink-secondary">
                        {project.outcomeLine}
                      </p>

                      {/* Verified Stack Tags (Compact Top 4) */}
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {project.tags.slice(0, 4).map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-line-subtle bg-surface-alt/80 px-2 py-0.5 font-mono text-[10.5px] text-ink-secondary"
                          >
                            {tag}
                          </span>
                        ))}
                        {project.tags.length > 4 && (
                          <span className="rounded border border-line-subtle bg-surface-alt/50 px-2 py-0.5 font-mono text-[10.5px] text-ink-muted">
                            +{project.tags.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Load in 3D Stage + Fullscreen */}
                  <div className="flex items-center justify-between gap-2 border-t border-line-subtle px-4 py-3 sm:px-5">
                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id, true)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.05em] transition-colors",
                        isLoaded
                          ? "bg-accent text-accent-fg"
                          : "border border-line-strong bg-surface-alt/80 text-ink hover:border-accent hover:bg-accent hover:text-accent-fg"
                      )}
                    >
                      <span>{isLoaded ? "Active on 3D Stage" : "Load in 3D Stage"}</span>
                      <ArrowUp className="h-3 w-3" strokeWidth={1.85} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onInspectProject(project, 0)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.05em] text-ink-secondary transition-colors hover:text-ink"
                    >
                      <Maximize2 className="h-3 w-3" strokeWidth={1.7} aria-hidden="true" />
                      <span>Fullscreen</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
