import { ArrowDown, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { PROFILE_DATA } from "@/data/portfolioData";

export function HeroSection() {
  return (
    <section
      id="home"
      aria-label="Introduction and positioning"
      className="relative isolate flex flex-col justify-between py-7 sm:py-10 lg:py-12"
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

      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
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
            <h1 className="display-heading mt-4 font-display text-[clamp(2.65rem,5.4vw,4.85rem)] font-bold leading-[0.98] text-ink">
              Custom software built for{" "}
              <span className="text-ink-secondary">real business operations.</span>
            </h1>

            {/* Grounded Positioning Copy */}
            <p className="mt-4 max-w-[54ch] text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.68] text-ink-secondary">
              I&apos;m <strong className="font-semibold text-ink">{PROFILE_DATA.fullName}</strong>.
              I help clinics, local businesses, and founders move off messy spreadsheets and paper
              logbooks—building fast web portals, mobile apps, and custom tools your team can use
              right away.
            </p>

            {/* Primary & Secondary Conversion Actions */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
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
            <dl className="chrome-panel mt-6 grid grid-cols-1 gap-3.5 rounded-xl p-4 sm:grid-cols-3 sm:gap-5">
              <div>
                <dt className="font-mono text-[10.5px] font-medium uppercase tracking-[0.09em] text-ink-muted">
                  What I Build
                </dt>
                <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ink">
                  Clinic Systems, Business Portals &amp; Mobile Apps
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
            className="pointer-events-none hidden min-h-[380px] lg:col-span-5 lg:block lg:min-h-[440px]"
          />
        </div>
      </div>

      {/* Minimal Bottom Scroll-Cue for 3D Camera Orbit Choreography */}
      <div className="mx-auto mt-6 w-full max-w-[1320px] px-4 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4 border-t border-line-subtle/70 pt-3">
          <a
            href="#solutions"
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-secondary transition-colors hover:text-ink"
          >
            <span>Scroll to orbit 3D</span>
            <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </a>

          <p className="hidden font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted sm:block">
            {PROFILE_DATA.shortLocation} · 07 Shipped Projects
          </p>
        </div>
      </div>
    </section>
  );
}
