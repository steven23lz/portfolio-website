import { ENGAGEMENT_PHASES } from "@/data/portfolioData";

export function ProcessSection() {
  return (
    <section
      id="process"
      aria-labelledby="process-heading"
      className="border-t border-line-subtle/80 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        {/* Header Row */}
        <div className="grid grid-cols-1 gap-6 pb-10 sm:pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.09em] text-ink">
              03 / Engagement Process
            </p>
            <h2
              id="process-heading"
              className="display-heading mt-3 font-display text-[clamp(2rem,3.6vw,3.15rem)] font-bold leading-[1.05] text-ink"
            >
              A disciplined four-phase blueprint from manual workflow to live deployment.
            </h2>
          </div>

          <p className="max-w-[46ch] text-[15px] leading-[1.68] text-ink-secondary lg:col-span-5 lg:justify-self-end">
            Built for business owners, clinic managers, and product founders who want predictable
            milestones, clear deliverables, and zero black-box surprises.
          </p>
        </div>

        {/* 4-Cell Hairline Blueprint Specification Table */}
        <ol className="chrome-panel grid grid-cols-1 divide-y divide-line-subtle overflow-hidden rounded-2xl md:grid-cols-2 md:divide-y-0 lg:grid-cols-4">
          {ENGAGEMENT_PHASES.map((step, index) => (
            <li
              key={step.phase}
              className={`flex flex-col justify-between p-6 sm:p-7 ${
                index % 2 === 1 ? "md:border-l md:border-line-subtle" : ""
              } ${index >= 2 ? "md:border-t md:border-line-subtle lg:border-t-0" : ""} ${
                index > 0 ? "lg:border-l lg:border-line-subtle" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                    {step.phase}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    0{index + 1}/04
                  </span>
                </div>

                <h3 className="display-heading mt-4 font-display text-lg font-bold leading-snug text-ink">
                  {step.title}
                </h3>

                <p className="mt-2.5 text-[14.5px] leading-[1.62] text-ink-secondary">
                  {step.description}
                </p>
              </div>

              <div className="mt-6 border-t border-line-subtle pt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                  Deliverable
                </p>
                <p className="mt-1 text-[13px] font-medium leading-snug text-ink">
                  {step.deliverable}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
