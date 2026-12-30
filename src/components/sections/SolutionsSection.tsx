import { ArrowDownRight, ArrowUpRight, Layers } from "lucide-react";
import type { SystemTierId } from "@/components/three/types";
import { BUSINESS_SOLUTIONS } from "@/data/portfolioData";
import { cn } from "@/lib/utils";

export interface SolutionsSectionProps {
  activeTier: SystemTierId | null;
  onSelectTier: (tier: SystemTierId) => void;
  onJumpToProject: (projectId: string) => void;
}

export function SolutionsSection({
  activeTier,
  onSelectTier,
  onJumpToProject,
}: SolutionsSectionProps) {
  return (
    <section
      id="solutions"
      aria-labelledby="solutions-heading"
      className="border-t border-line-subtle py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        {/* Section Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-10 sm:pb-12">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-accent">
            01 / Business Solutions
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
            Operational problems solved with shipped software
          </p>
        </div>

        {/* Asymmetric 4/8 Sticky Editorial Ledger */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Column (4 cols) */}
          <div className="lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            <h2
              id="solutions-heading"
              className="font-serif text-[clamp(2rem,3.4vw,3.15rem)] font-normal leading-[1.08] tracking-[-0.015em] text-ink"
            >
              Practical systems for teams outgrowing manual work.
            </h2>

            <p className="mt-4 max-w-[42ch] text-[15px] leading-[1.65] text-ink-secondary">
              Working directly with the engineer writing your code removes agency handoff friction.
              Every system is built around clean relational schemas, clear staff roles, and source
              code you actually own.
            </p>

            <a
              href="#process"
              className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.06em] text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              <span>Review engagement process</span>
              <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            </a>
          </div>

          {/* Right Stacked Hairline Ledger (8 cols) */}
          <div className="lg:col-span-8">
            <div className="border-b border-line-subtle">
              {BUSINESS_SOLUTIONS.map((item) => {
                const isTierHighlighted = activeTier === item.tierId;
                return (
                  <article
                    key={item.num}
                    className={cn(
                      "group border-t border-line-subtle py-7 transition-colors sm:py-8",
                      isTierHighlighted && "border-line-strong"
                    )}
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:gap-6">
                      {/* Index & Title Column */}
                      <div className="sm:col-span-5">
                        <div className="flex items-center justify-between gap-2 sm:justify-start">
                          <span className="font-mono text-xs font-medium text-accent">
                            {item.num}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectTier(item.tierId)}
                            title={`Highlight ${item.tierLabel} in the 3D Architecture Stage`}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors",
                              isTierHighlighted
                                ? "border-accent bg-accent text-accent-fg"
                                : "border-line-subtle bg-surface text-ink-muted hover:border-accent hover:text-accent"
                            )}
                          >
                            <Layers className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                            <span>{item.tierLabel}</span>
                          </button>
                        </div>

                        <h3 className="mt-2.5 text-lg font-semibold leading-snug tracking-[-0.01em] text-ink">
                          {item.title}
                        </h3>
                      </div>

                      {/* Pain Solved + Deliverables + Proof Links */}
                      <div className="space-y-4 sm:col-span-7">
                        <div>
                          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-muted">
                            Operational Friction
                          </p>
                          <p className="mt-1 max-w-[60ch] text-[14.5px] leading-[1.6] text-ink-secondary">
                            {item.painSolved}
                          </p>
                        </div>

                        <div>
                          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-muted">
                            What Gets Shipped
                          </p>
                          <p className="mt-1 max-w-[60ch] text-[14.5px] leading-[1.6] text-ink">
                            {item.whatGetsShipped}
                          </p>
                        </div>

                        {/* Proof Links */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-ink-muted">
                            Shipped Proof:
                          </span>
                          {item.proofLinks.map((proof) => (
                            <button
                              key={`${item.num}-${proof.projectId}`}
                              type="button"
                              onClick={() => onJumpToProject(proof.projectId)}
                              className="inline-flex items-center gap-1 rounded-[5px] border border-line-subtle bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                            >
                              <span>{proof.label}</span>
                              <ArrowUpRight className="h-3 w-3 text-accent" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
