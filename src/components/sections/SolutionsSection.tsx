import { ArrowDownRight, ArrowUpRight, Box, Smartphone } from "lucide-react";
import { BUSINESS_SOLUTIONS } from "@/data/portfolioData";

const MOBILE_PROOF_PROJECT_IDS = new Set(["pawik-platform", "cinebai-mobile"]);

export interface SolutionsSectionProps {
  onLoadProjectInShowroom: (projectId: string) => void;
}

export function SolutionsSection({ onLoadProjectInShowroom }: SolutionsSectionProps) {
  return (
    <section
      id="solutions"
      aria-labelledby="solutions-heading"
      className="border-t border-line-subtle/80 py-10 sm:py-12 lg:py-14"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        {/* Section Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 sm:pb-6">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.09em] text-ink">
            01 / Business Solutions
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.07em] text-ink-muted">
            Operational problems solved with shipped software
          </p>
        </div>

        {/* Asymmetric 4/8 Sticky Ledger */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Sticky Column (4 cols) */}
          <div className="lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            <div className="chrome-panel rounded-2xl p-5 sm:p-6">
              <h2
                id="solutions-heading"
                className="display-heading font-display text-[clamp(1.9rem,3.1vw,2.75rem)] font-bold leading-[1.06] text-ink"
              >
                Practical systems for teams outgrowing manual work.
              </h2>

              <p className="mt-3 text-[15px] leading-[1.68] text-ink-secondary">
                Working directly with the engineer writing your code removes agency handoff
                friction. Every system is built around clean relational schemas, clear staff roles,
                and source code you actually own.
              </p>

              <a
                href="#process"
                className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.07em] text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
              >
                <span>Review engagement process</span>
                <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Stacked Obsidian Glass Ledger (8 cols) */}
          <div className="space-y-3 lg:col-span-8">
            {BUSINESS_SOLUTIONS.map((item) => (
              <article
                key={item.num}
                className="chrome-panel-interactive rounded-2xl px-5 py-4 sm:px-6 sm:py-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:gap-5">
                  {/* Index, Stack Plate & Title */}
                  <div className="sm:col-span-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-ink">
                        {item.num}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded border border-line-subtle bg-surface-alt/80 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-secondary">
                        <Box className="h-3 w-3 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                        <span>{item.hardwareLabel}</span>
                      </span>
                    </div>

                    <h3 className="display-heading mt-2 font-display text-xl font-semibold leading-snug text-ink">
                      {item.title}
                    </h3>
                  </div>

                  {/* Operational Friction + Deliverables + Direct 3D Showroom Loaders */}
                  <div className="space-y-3 sm:col-span-7">
                    <div>
                      <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                        Operational Friction
                      </p>
                      <p className="mt-1 text-[14.5px] leading-[1.62] text-ink-secondary">
                        {item.painSolved}
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                        What Gets Shipped
                      </p>
                      <p className="mt-1 text-[14.5px] leading-[1.62] text-ink">
                        {item.whatGetsShipped}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-line-subtle pt-3">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                        Load in 3D Stage:
                      </span>
                      {item.proofLinks.map((proof) => {
                        const isMobileApp =
                          item.num === "02" && MOBILE_PROOF_PROJECT_IDS.has(proof.projectId);
                        return (
                          <button
                            key={`${item.num}-${proof.projectId}-${proof.label}`}
                            type="button"
                            onClick={() => onLoadProjectInShowroom(proof.projectId)}
                            className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-strong bg-surface-alt/80 px-2.5 py-1 font-mono text-[11px] font-medium text-ink transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg"
                          >
                            {isMobileApp && (
                              <Smartphone
                                className="h-3 w-3 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            )}
                            <span>{proof.label}</span>
                            <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
