import type { CSSProperties } from "react";
import { ArrowUpRight, Check, ChevronDown, ExternalLink } from "lucide-react";
import { CaseStudyStage3D } from "@/components/showcase/CaseStudyStage3D";
import {
  PROJECTS_DATA,
  type ProjectCategory,
  type ProjectItem,
} from "@/data/portfolioData";
import { cn } from "@/lib/utils";

export interface WorkSectionProps {
  activeCategory: ProjectCategory;
  onCategoryChange: (category: ProjectCategory) => void;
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

export function WorkSection({
  activeCategory,
  onCategoryChange,
  expandedDetails,
  onToggleDetails,
  onInspectProject,
}: WorkSectionProps) {
  const filteredProjects = PROJECTS_DATA.filter((project) =>
    activeCategory === "all" ? true : project.category === activeCategory
  );

  const tier1Projects = filteredProjects.filter((p) => p.tier === 1);
  const tier2Projects = filteredProjects.filter((p) => p.tier === 2);

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="border-t border-line-subtle py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        {/* Section Header Strip */}
        <div className="flex flex-col gap-6 pb-10 sm:pb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[56ch]">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-accent">
              02 / Selected Work
            </p>
            <h2
              id="work-heading"
              className="mt-3 font-serif text-[clamp(2rem,3.6vw,3.25rem)] font-normal leading-[1.08] tracking-[-0.015em] text-ink"
            >
              Shipped business systems, products &amp; interactive builds.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-secondary">
              Ordered from operational business platforms first, followed by commercial SaaS,
              desktop audio tooling, and interactive applications. Every screenshot is a real build
              capture—click any stage to inspect fullscreen.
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
                      : "border-line-subtle bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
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

        {/* TIER 1 — FLAGSHIP CLIENT & BUSINESS SYSTEMS (Full-Width 5/7 Architectural Spreads) */}
        {tier1Projects.length > 0 && (
          <div className="space-y-12 sm:space-y-16">
            <div className="flex items-center justify-between border-y border-line-subtle py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              <span>Tier 01 · Flagship Client &amp; Business Systems</span>
              <span className="hidden sm:inline">Full-Width Architectural Spreads</span>
            </div>

            {tier1Projects.map((project, index) => {
              const isExpanded = Boolean(expandedDetails[project.id]);
              const detailsId = `project-details-${project.id}`;
              const reverseOnDesktop = index % 2 === 1;

              return (
                <article
                  key={project.id}
                  id={`project-${project.id}`}
                  className="project-card-vt scroll-mt-24 border-b border-line-subtle pb-12 last:border-b-0 last:pb-0 sm:pb-16"
                  style={{ viewTransitionName: project.vtName } as CSSProperties}
                >
                  <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
                    {/* Case Study Breakdown (5 cols) */}
                    <div
                      className={cn(
                        "min-w-0 lg:col-span-5",
                        reverseOnDesktop && "lg:order-2"
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.07em]">
                        <span className="font-medium text-accent">CASE {project.num}</span>
                        <span className="text-ink-muted" aria-hidden="true">
                          /
                        </span>
                        <span className="text-ink-secondary">{project.domain}</span>
                        <span className="text-ink-muted" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-ink-muted">{project.year}</span>
                      </div>

                      <h3 className="mt-3 text-[clamp(1.375rem,2.2vw,1.875rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">
                        {project.title}
                      </h3>

                      <p className="mt-3 max-w-[58ch] text-[15px] leading-[1.65] text-ink-secondary">
                        {project.summary}
                      </p>

                      {/* Verified Stack Pills */}
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-line-subtle bg-surface px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Structured Problem → Solution Breakdown */}
                      <div className="mt-6 space-y-4 border-t border-line-subtle pt-5">
                        <div>
                          <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-muted">
                            01 · The Operational Problem
                          </h4>
                          <p className="mt-1.5 max-w-[58ch] text-[14.5px] leading-[1.6] text-ink-secondary">
                            {project.problem}
                          </p>
                        </div>

                        <div>
                          <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-muted">
                            02 · Engineered Solution
                          </h4>
                          <p className="mt-1.5 max-w-[58ch] text-[14.5px] leading-[1.6] text-ink">
                            {project.solution}
                          </p>
                        </div>
                      </div>

                      {/* Action Controls: Expand Architecture + Inspect Fullscreen */}
                      <div className="mt-6 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onInspectProject(project, 0)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-[6px] bg-accent px-4 text-[13px] font-medium text-accent-fg transition-transform duration-150 ease-architectural hover:-translate-y-[1px] hover:bg-accent-hover"
                        >
                          <span>Inspect Case Study</span>
                          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={detailsId}
                          onClick={() => onToggleDetails(project.id)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-line-strong bg-surface px-3.5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink transition-colors hover:border-accent hover:text-accent"
                        >
                          <span>{isExpanded ? "Hide Architecture" : "03 · Architecture"}</span>
                          <ChevronDown
                            className={cn(
                              "h-3.5 w-3.5 transition-transform duration-200",
                              isExpanded && "rotate-180"
                            )}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      {/* Discrete Expandable Architecture Drawer (.project-details) */}
                      <div
                        id={detailsId}
                        className={cn("project-details", isExpanded && "is-open")}
                      >
                        <div className="rounded-lg border border-line-subtle bg-surface p-4 sm:p-5">
                          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
                            Verified Scope &amp; Capabilities
                          </p>
                          <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {project.capabilities.map((cap) => (
                              <li
                                key={cap}
                                className="flex items-start gap-2 text-[13px] leading-snug text-ink-secondary"
                              >
                                <Check
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                <span>{cap}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="mt-4 border-t border-line-subtle pt-3 text-[13px] leading-relaxed text-ink-secondary">
                            {project.architectureNote}
                          </p>
                          <p className="mt-2 font-mono text-[11px] text-ink-muted">
                            Role: {project.role}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Interactive 3D Case Study Stage (7 cols) */}
                    <div
                      className={cn(
                        "min-w-0 lg:col-span-7",
                        reverseOnDesktop && "lg:order-1"
                      )}
                    >
                      <CaseStudyStage3D
                        variant={project.stageVariant}
                        title={project.title}
                        images={project.images}
                        callouts={project.callouts}
                        architectureSummary={project.architectureSummary}
                        brandIcon={project.brandIcon}
                        onInspectFullscreen={(imgIdx) => onInspectProject(project, imgIdx)}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* TIER 2 — COMMERCIAL / SAAS, DESKTOP & INTERACTIVE PRODUCTS (2-Column Editorial Grid) */}
        {tier2Projects.length > 0 && (
          <div className={cn(tier1Projects.length > 0 && "mt-16 sm:mt-20")}>
            <div className="mb-8 flex items-center justify-between border-y border-line-subtle py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              <span>Tier 02 · Products, Desktop Tooling &amp; Interactive Builds</span>
              <span className="hidden sm:inline">Asymmetric Technical Grid</span>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {tier2Projects.map((project) => {
                const isExpanded = Boolean(expandedDetails[project.id]);
                const detailsId = `project-details-${project.id}`;

                return (
                  <article
                    key={project.id}
                    id={`project-${project.id}`}
                    className="project-card-vt flex min-w-0 scroll-mt-24 flex-col justify-between rounded-xl border border-line-subtle bg-surface p-5 transition-colors hover:border-line-strong sm:p-6"
                    style={{ viewTransitionName: project.vtName } as CSSProperties}
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.07em]">
                          <span className="font-medium text-accent">CASE {project.num}</span>
                          <span className="text-ink-muted" aria-hidden="true">
                            /
                          </span>
                          <span className="text-ink-secondary">{project.domain}</span>
                        </div>

                        {project.liveUrl ? (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-accent/40 bg-surface-alt px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-accent transition-colors hover:bg-accent hover:text-accent-fg"
                          >
                            <span>Live PWA</span>
                            <ExternalLink className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="font-mono text-[11px] text-ink-muted">
                            {project.year}
                          </span>
                        )}
                      </div>

                      {/* Title + Optional Brand Icon */}
                      <div className="mt-3 flex items-start gap-3">
                        {project.brandIcon && project.stageVariant !== "spec-architecture" && (
                          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line-subtle bg-surface-alt p-1.5">
                            <img
                              src={project.brandIcon}
                              alt={`${project.shortTitle} icon`}
                              className="h-full w-full object-contain"
                              loading="lazy"
                            />
                          </div>
                        )}
                        <h3 className="text-xl font-semibold leading-snug tracking-[-0.015em] text-ink">
                          {project.title}
                        </h3>
                      </div>

                      {/* Stage Preview */}
                      <div className="mt-5">
                        <CaseStudyStage3D
                          variant={project.stageVariant}
                          title={project.title}
                          images={project.images}
                          callouts={project.callouts}
                          architectureSummary={project.architectureSummary}
                          brandIcon={project.brandIcon}
                          onInspectFullscreen={(imgIdx) => onInspectProject(project, imgIdx)}
                        />
                      </div>

                      {/* Summary & Stack */}
                      <p className="mt-5 text-[14.5px] leading-[1.65] text-ink-secondary">
                        {project.summary}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-line-subtle bg-surface-alt px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Discrete Expandable Architecture Drawer */}
                      <div
                        id={detailsId}
                        className={cn("project-details", isExpanded && "is-open")}
                      >
                        <div className="rounded-lg border border-line-subtle bg-surface-alt p-4">
                          <div className="space-y-2.5 text-[13px] leading-relaxed text-ink-secondary">
                            <p>
                              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.07em] text-ink">
                                Problem:{" "}
                              </span>
                              {project.problem}
                            </p>
                            <p>
                              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.07em] text-ink">
                                Solution:{" "}
                              </span>
                              {project.solution}
                            </p>
                          </div>
                          <ul className="mt-3 space-y-1.5 border-t border-line-subtle pt-3">
                            {project.capabilities.map((cap) => (
                              <li
                                key={cap}
                                className="flex items-start gap-2 text-[12.5px] leading-snug text-ink-secondary"
                              >
                                <Check
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                <span>{cap}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Footer Action Strip */}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-4">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={detailsId}
                        onClick={() => onToggleDetails(project.id)}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-secondary transition-colors hover:text-ink"
                      >
                        <span>{isExpanded ? "Close Breakdown" : "Architecture Specs"}</span>
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-200",
                            isExpanded && "rotate-180"
                          )}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>

                      <div className="flex items-center gap-3">
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-secondary transition-colors hover:text-accent"
                          >
                            <span>Open Live</span>
                            <ExternalLink className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onInspectProject(project, 0)}
                          className="inline-flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-accent transition-colors hover:text-accent-hover"
                        >
                          <span>Inspect Case Study</span>
                          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
