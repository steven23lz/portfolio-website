import { ArrowUp, ArrowUpRight } from "lucide-react";
import { PROFILE_DATA } from "@/data/portfolioData";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-line-subtle/80 bg-canvas/75 py-10 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-line-strong bg-surface font-mono text-[11px] font-medium text-ink">
            {PROFILE_DATA.monogram}
          </span>
          <div>
            <p className="font-display text-sm font-semibold tracking-[-0.015em] text-ink">
              {PROFILE_DATA.fullName}
            </p>
            <p className="font-mono text-[11px] text-ink-muted">
              {PROFILE_DATA.shortLocation} · {PROFILE_DATA.coordinates}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-secondary">
          <a
            href={PROFILE_DATA.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-ink"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
          </a>
          <a
            href={PROFILE_DATA.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-ink"
          >
            <span>Facebook</span>
            <ArrowUpRight className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
          </a>
          <a
            href={`mailto:${PROFILE_DATA.email}`}
            className="transition-colors hover:text-ink"
          >
            Email
          </a>
          <a
            href="#home"
            className="inline-flex items-center gap-1 rounded-[5px] border border-line-subtle bg-surface px-2.5 py-1 text-ink transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg"
          >
            <span>Top</span>
            <ArrowUp className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
