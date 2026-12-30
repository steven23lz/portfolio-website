import { ArrowDown, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { PROFILE_DATA } from "@/data/portfolioData";

export function HeroSection() {
  return (
    <section
      id="home"
      aria-label="Introduction and positioning"
      className="relative isolate flex min-h-[calc(100vh-4rem)] flex-col justify-between pt-8 pb-8 sm:pt-12 sm:pb-10 lg:pt-16 lg:pb-10"
    >
      {/* Borderless protective contrast scrim (auto-adapts to Dark Obsidian & Gallery White Light) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 hidden lg:block"
        style={{
          background:
            "linear-gradient(90deg, rgb(var(--canvas-rgb) / 0.9) 0%, rgb(var(--canvas-rgb) / 0.78) 42%, rgb(var(--canvas-rgb) / 0.34) 58%, rgb(var(--canvas-rgb) / 0) 74%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 lg:hidden"
        style={{
          background:
            "radial-gradient(ellipse 96% 80% at 50% 42%, rgb(var(--canvas-rgb) / 0.88) 0%, rgb(var(--canvas-rgb) / 0.72) 56%, rgb(var(--canvas-rgb) / 0.28) 100%)",
        }}
      />

      <div className="mx-auto my-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left 7 Columns: Sharp Business Positioning Over Protective Borderless Scrim */}
          <div className="relative min-w-0 lg:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-8 -inset-y-8 -z-10 hidden lg:block"
              style={{
                background:
                  "radial-gradient(ellipse 76% 74% at 38% 48%, rgb(var(--canvas-rgb) / 0.52) 0%, rgb(var(--canvas-rgb) / 0) 76%)",
              }}
            />
            {/* Availability & Location Status Pill */}
            <div className="chrome-panel inline-flex max-w-full items-center gap-2.5 rounded-full px-3.5 py-1.5 font-mono text-[10.5px] uppercase leading-snug tracking-[0.08em] text-ink-secondary sm:text-[11px]">
              <span
                className="status-dot-pulse h-[7px] w-[7px] shrink-0 rounded-full bg-status-ok"
                aria-hidden="true"
              />
              <span className="min-w-0">
                {PROFILE_DATA.availability} · {PROFILE_DATA.shortLocation}
              </span>
            </div>

            {/* Razor-Sharp Space Grotesk Display Headline (Zero Serif) */}
            <h1 className="display-heading mt-6 font-display text-[clamp(2.65rem,5.4vw,4.85rem)] font-bold leading-[0.98] text-ink">
              Custom software built for{" "}
              <span className="text-ink-secondary">real business operations.</span>
            </h1>

            {/* Grounded Positioning Copy */}
            <p className="mt-6 max-w-[54ch] text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.68] text-ink-secondary">
              I&apos;m <strong className="font-semibold text-ink">{PROFILE_DATA.fullName}</strong>{" "}
              — an independent software engineer helping clinics, local businesses, and founders
              replace spreadsheets and paper workflows with reliable web systems, mobile apps, and
              automated tools.
            </p>

            {/* Primary & Secondary Conversion Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#contact"
                className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-accent px-5 text-sm font-semibold text-accent-fg transition-transform duration-150 ease-architectural hover:-translate-y-[1px] hover:bg-accent-hover"
              >
                <span>Start a Project Inquiry</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              </a>

              <a
                href="#work"
                className="chrome-panel-interactive inline-flex h-11 items-center gap-2 rounded-[6px] px-5 text-sm font-medium text-ink"
              >
                <span>Explore 3D Showcase</span>
                <ArrowDownRight className="h-4 w-4 text-ink-secondary" strokeWidth={1.7} aria-hidden="true" />
              </a>
            </div>

            {/* Compact Factual Proof Strip (Obsidian Glass Surface for >= 7:1 Contrast) */}
            <dl className="chrome-panel mt-10 grid grid-cols-1 gap-4 rounded-xl p-5 sm:grid-cols-3 sm:gap-6">
              <div>
                <dt className="font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-ink-muted">
                  Domains
                </dt>
                <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ink">
                  Healthcare, GovTech &amp; Mobile
                </dd>
              </div>
              <div className="border-t border-line-subtle pt-3 sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
                <dt className="font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-ink-muted">
                  Credentials
                </dt>
                <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ink">
                  <a
                    href="#credentials"
                    className="underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
                  >
                    EC-Council E|HE &amp; Oracle Certified
                  </a>
                </dd>
              </div>
              <div className="border-t border-line-subtle pt-3 sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
                <dt className="font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-ink-muted">
                  Education
                </dt>
                <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ink">
                  BSIT · {PROFILE_DATA.campus}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right 5 Columns: Open Negative Space Letting the Full-Viewport Liquid-Chrome 3D Sculpture Gleam Unobstructed */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden min-h-[460px] lg:col-span-5 lg:block"
          />
        </div>
      </div>

      {/* Minimal Bottom Scroll-Cue for 3D Camera Orbit Choreography */}
      <div className="mx-auto mt-10 w-full max-w-[1320px] px-4 sm:px-8 lg:mt-6 lg:px-12">
        <div className="flex items-center justify-between gap-4 border-t border-line-subtle/70 pt-4">
          <a
            href="#solutions"
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-secondary transition-colors hover:text-ink"
          >
            <span>Scroll to orbit 3D</span>
            <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </a>

          <p className="hidden font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted sm:block">
            {PROFILE_DATA.coordinates} · 07 Verified Builds
          </p>
        </div>
      </div>
    </section>
  );
}
