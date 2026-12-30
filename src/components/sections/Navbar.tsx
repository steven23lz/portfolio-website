import { useEffect } from "react";
import { ArrowUpRight, Mail, Menu, Monitor, Moon, Sun, X } from "lucide-react";
import { PROFILE_DATA } from "@/data/portfolioData";
import { cn } from "@/lib/utils";

export type ThemePreference = "light dark" | "light" | "dark";

export interface NavbarProps {
  activeSection: string;
  themePref: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: (open: boolean) => void;
}

const NAV_ITEMS = [
  { id: "solutions", label: "Solutions" },
  { id: "work", label: "Work" },
  { id: "process", label: "Process" },
  { id: "credentials", label: "Credentials" },
  { id: "contact", label: "Contact" },
] as const;

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  Icon: typeof Monitor;
}> = [
  { value: "light dark", label: "System theme", Icon: Monitor },
  { value: "light", label: "Light theme", Icon: Sun },
  { value: "dark", label: "Dark theme", Icon: Moon },
];

export function Navbar({
  activeSection,
  themePref,
  onChangeTheme,
  mobileMenuOpen,
  onToggleMobileMenu,
}: NavbarProps) {
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onToggleMobileMenu(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen, onToggleMobileMenu]);

  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-line-subtle bg-canvas/75 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
          {/* Left: Obsidian/Chrome Monogram + Name */}
          <a
            href="#home"
            className="group flex min-w-0 items-center gap-2.5 rounded-md py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-surface/90 font-mono text-[11px] font-medium tracking-tight text-ink transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-accent-fg">
              {PROFILE_DATA.monogram}
            </span>
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="truncate font-display text-[15px] font-semibold tracking-[-0.02em] text-ink">
                {PROFILE_DATA.displayName}
              </span>
              <span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
                / {PROFILE_DATA.roleLabel}
              </span>
            </span>
          </a>

          {/* Center: 5 Direct Anchors (lg+) */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 py-1 font-mono text-[12px] uppercase tracking-[0.07em] transition-colors",
                    isActive
                      ? "font-medium text-ink"
                      : "text-ink-secondary hover:text-ink"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-1 w-1 rounded-full transition-opacity",
                      isActive ? "bg-accent opacity-100" : "bg-accent opacity-0"
                    )}
                  />
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right: 3-Way Theme Switcher + Primary Chrome CTA + Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex items-center rounded-md border border-line-subtle bg-surface/90 p-0.5 backdrop-blur-md"
            >
              {THEME_OPTIONS.map(({ value, label, Icon }) => {
                const isSelected = themePref === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={label}
                    aria-pressed={isSelected}
                    title={label}
                    onClick={() => onChangeTheme(value)}
                    className={cn(
                      "inline-flex h-7 w-7 items-center justify-center rounded-[4px] transition-colors",
                      isSelected
                        ? "bg-accent text-accent-fg"
                        : "text-ink-secondary hover:bg-surface-alt hover:text-ink"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <a
              href="#contact"
              className="hidden h-9 items-center gap-1.5 rounded-[6px] bg-accent px-3.5 text-[13px] font-medium text-accent-fg transition-transform duration-150 ease-architectural hover:-translate-y-[1px] hover:bg-accent-hover sm:inline-flex"
            >
              <span>Discuss a Project</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => onToggleMobileMenu(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-line-strong bg-surface/90 text-ink transition-colors hover:border-accent lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Accessible Mobile Navigation Drawer (< lg) */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex flex-col bg-canvas/95 backdrop-blur-xl lg:hidden"
        >
          <div className="flex h-16 items-center justify-between border-b border-line-subtle px-4 sm:px-8">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-line-strong bg-surface font-mono text-[11px] font-medium text-ink">
                {PROFILE_DATA.monogram}
              </span>
              <span className="font-display text-[15px] font-semibold tracking-[-0.02em] text-ink">
                {PROFILE_DATA.displayName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onToggleMobileMenu(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-line-strong bg-surface text-ink"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-1 flex-col justify-between overflow-y-auto px-5 py-8 sm:px-8">
            <nav
              aria-label="Mobile section links"
              className="flex flex-col divide-y divide-line-subtle border-y border-line-subtle"
            >
              {NAV_ITEMS.map((item, idx) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => onToggleMobileMenu(false)}
                  className="flex items-center justify-between py-4 font-display text-lg font-medium tracking-[-0.02em] text-ink transition-colors hover:text-ink-secondary"
                >
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-ink-muted">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                </a>
              ))}
            </nav>

            <div className="mt-8 space-y-5">
              <a
                href="#contact"
                onClick={() => onToggleMobileMenu(false)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-accent px-5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
              >
                <span>Start a Project Inquiry</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </a>

              <div className="chrome-panel rounded-xl p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.07em] text-ink-muted">
                  Direct Contact
                </p>
                <a
                  href={`mailto:${PROFILE_DATA.email}`}
                  className="mt-1.5 inline-flex items-center gap-2 break-all font-mono text-xs text-ink hover:underline"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-ink-secondary" strokeWidth={1.6} aria-hidden="true" />
                  <span>{PROFILE_DATA.email}</span>
                </a>
                <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                  {PROFILE_DATA.shortLocation} · {PROFILE_DATA.phone}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
