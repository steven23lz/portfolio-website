import type { RefObject } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { SystemHeroStage } from "@/components/three/SystemHeroStage";
import type { SystemTierId, ThemeMode } from "@/components/three/types";
import { PROFILE_DATA } from "@/data/portfolioData";

export interface HeroSectionProps {
  sectionRef: RefObject<HTMLElement>;
  theme: ThemeMode;
  activeTier: SystemTierId | null;
  onSelectTier: (tier: SystemTierId | null) => void;
  scrollProgress: number;
}

export function HeroSection({
  sectionRef,
  theme,
  activeTier,
  onSelectTier,
  scrollProgress,
}: HeroSectionProps) {
  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Introduction and system architecture showcase"
      className="pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column (lg:col-span-6): Editorial Thesis (First in DOM for Mobile LCP) */}
          <div className="min-w-0 lg:col-span-6">
            {/* Understated Availability & Location Eyebrow */}
            <div className="inline-flex max-w-full items-center gap-2 rounded-[6px] border border-line-subtle bg-surface px-3 py-1.5 font-mono text-[10px] uppercase leading-snug tracking-[0.06em] text-ink-secondary sm:text-[11px]">
              <span
                className="status-dot-pulse h-[7px] w-[7px] shrink-0 rounded-full bg-status-ok"
                aria-hidden="true"
              />
              <span className="min-w-0">
                {PROFILE_DATA.availability} · {PROFILE_DATA.shortLocation}
              </span>
            </div>

            {/* Editorial Display Headline (Instrument Serif + Italic Accent Phrase) */}
            <h1 className="mt-6 font-serif text-[clamp(2.65rem,5.2vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-ink">
              Custom software built for{" "}
              <em className="italic text-accent">real business operations.</em>
            </h1>

            {/* Grounded Positioning Copy */}
            <p className="mt-5 max-w-[54ch] text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.65] text-ink-secondary">
              I&apos;m <strong className="font-semibold text-ink">{PROFILE_DATA.fullName}</strong>{" "}
              — an independent software engineer helping clinics, local businesses, and founders
              replace spreadsheets and paper workflows with reliable web systems, mobile apps, and
              automated tools.
            </p>

            {/* Conversion Action Row */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#contact"
                className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-accent px-5 text-sm font-medium text-accent-fg transition-transform duration-150 ease-architectural hover:-translate-y-[1px] hover:bg-accent-hover"
              >
                <span>Start a Project Inquiry</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </a>

              <a
                href="#work"
                className="inline-flex h-11 items-center gap-2 rounded-[6px] border border-line-strong bg-surface px-5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
              >
                <span>Inspect Case Studies</span>
                <ArrowDownRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </a>
            </div>

            {/* Grounded 3-Column Proof Strip */}
            <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-line-subtle pt-6 sm:grid-cols-3 sm:gap-6">
              <div>
                <dt className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                  Domains
                </dt>
                <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ink">
                  Healthcare, GovTech, Web &amp; Mobile
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                  Credentials
                </dt>
                <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ink">
                  <a
                    href="#credentials"
                    className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                  >
                    EC-Council E|HE &amp; Oracle Certified
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                  Education
                </dt>
                <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ink">
                  BSIT · {PROFILE_DATA.campus}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Column (lg:col-span-6): Interactive 3D Architectural Maquette Stage */}
          <div className="min-w-0 lg:col-span-6">
            <SystemHeroStage
              theme={theme}
              activeTier={activeTier}
              onSelectTier={onSelectTier}
              scrollProgress={scrollProgress}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
