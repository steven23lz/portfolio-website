import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ContactSection } from "@/components/sections/ContactSection";
import { CredentialsSection } from "@/components/sections/CredentialsSection";
import { Footer } from "@/components/sections/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import {
  InspectionDialog,
  type InspectionModalState,
} from "@/components/sections/InspectionDialog";
import { Navbar, type ThemePreference } from "@/components/sections/Navbar";
import { ProcessSection } from "@/components/sections/ProcessSection";
import { SolutionsSection } from "@/components/sections/SolutionsSection";
import { WorkSection } from "@/components/sections/WorkSection";
import type { SystemTierId, ThemeMode } from "@/components/three/types";
import type {
  CertificationItem,
  ProjectCategory,
  ProjectItem,
} from "@/data/portfolioData";
import { closeTopLayer } from "@/lib/utils";

const THEME_STORAGE_KEY = "color-scheme";
const TRACKED_SECTIONS = ["home", "solutions", "work", "process", "credentials", "contact"] as const;

function readStoredThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "light dark") {
      return raw;
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  return "light dark";
}

function resolveThemeMode(pref: ThemePreference): ThemeMode {
  if (pref === "dark") return "dark";
  if (pref === "light") return "light";
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

export function App() {
  // ── 3-Way Theme State (System / Light / Dark) synced across <meta>, html.dark, storage & tabs ──
  const [themePref, setThemePref] = useState<ThemePreference>(() => readStoredThemePreference());
  const [resolvedTheme, setResolvedTheme] = useState<ThemeMode>(() =>
    resolveThemeMode(readStoredThemePreference())
  );

  const applyDocumentTheme = useCallback((pref: ThemePreference, persist: boolean) => {
    const nextResolved = resolveThemeMode(pref);
    setResolvedTheme(nextResolved);

    const meta = document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement | null;
    if (meta) {
      meta.content = pref;
    }

    document.documentElement.classList.toggle("dark", nextResolved === "dark");
    document.documentElement.dataset.theme = nextResolved;

    if (persist) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, pref);
      } catch {
        // Ignore storage write errors
      }
    }
  }, []);

  useEffect(() => {
    applyDocumentTheme(themePref, true);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      if (themePref === "light dark") {
        applyDocumentTheme("light dark", false);
      }
    };
    media.addEventListener("change", handleMediaChange);
    return () => media.removeEventListener("change", handleMediaChange);
  }, [themePref, applyDocumentTheme]);

  // Cross-tab storage synchronization (Modern Web Guidance: dark-mode-toggle)
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const next =
        event.newValue === "light" ||
        event.newValue === "dark" ||
        event.newValue === "light dark"
          ? event.newValue
          : "light dark";
      setThemePref(next);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const handleChangeTheme = useCallback((nextPref: ThemePreference) => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReduced) {
      document.documentElement.classList.add("theme-anim");
      window.setTimeout(() => {
        document.documentElement.classList.remove("theme-anim");
      }, 320);
    }
    setThemePref(nextPref);
  }, []);

  // ── Scroll Progress Hairline Fallback + Hero 3D Scroll Progress + Active Section Tracking ──
  const scrollBarRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement>(null);
  const [heroScrollProgress, setHeroScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const supportsScrollTimeline =
      typeof window !== "undefined" &&
      Boolean(window.CSS?.supports?.("animation-timeline", "scroll()"));
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;

      // Fallback transform for browsers without CSS scroll-driven animation-timeline
      if ((!supportsScrollTimeline || prefersReduced) && scrollBarRef.current) {
        const scrollable =
          document.documentElement.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? Math.min(Math.max(window.scrollY / scrollable, 0), 1) : 0;
        scrollBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      // Compute normalized Hero scroll progress (0..1) for SystemHeroStage orbit/explode
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        const total = Math.max(rect.height, 1);
        const rawProgress = Math.min(Math.max(-rect.top / total, 0), 1);
        const quantized = Math.round(rawProgress * 100) / 100;
        setHeroScrollProgress((prev) => (prev === quantized ? prev : quantized));
      }

      // Active navigation section
      const cursor = window.scrollY + 140;
      let current: string = "home";
      for (const id of TRACKED_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= cursor) {
          current = id;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateOnScroll);
    };

    updateOnScroll();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  // ── Shared 3D Hero Architecture Tier State ──
  const [activeTier, setActiveTier] = useState<SystemTierId | null>(null);

  const handleSelectTierFromSolutions = useCallback((tier: SystemTierId) => {
    setActiveTier(tier);
    const homeEl = document.getElementById("home");
    if (homeEl) {
      homeEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // ── Work Category Filter (View Transitions) & Expandable Architecture Drawers ──
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>("all");
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});

  const handleCategoryChange = useCallback(
    (nextCategory: ProjectCategory) => {
      if (nextCategory === activeCategory) return;
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const docWithVt = document as Document & {
        startViewTransition?: (cb: () => void) => void;
      };
      if (typeof docWithVt.startViewTransition === "function" && !prefersReduced) {
        docWithVt.startViewTransition(() => {
          flushSync(() => {
            setActiveCategory(nextCategory);
          });
        });
      } else {
        setActiveCategory(nextCategory);
      }
    },
    [activeCategory]
  );

  const handleToggleDetails = useCallback((projectId: string) => {
    setExpandedDetails((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
  }, []);

  const handleJumpToProject = useCallback((projectId: string) => {
    setActiveCategory("all");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const target = document.getElementById(`project-${projectId}`);
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }, []);

  // ── Top-Layer <dialog> Lightbox for Case Studies & Dual Certifications ──
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeCleanupTimerRef = useRef<number | null>(null);
  const [modalState, setModalState] = useState<InspectionModalState | null>(null);

  const openModalDialog = useCallback((nextState: InspectionModalState) => {
    if (closeCleanupTimerRef.current !== null) {
      window.clearTimeout(closeCleanupTimerRef.current);
      closeCleanupTimerRef.current = null;
    }
    setModalState(nextState);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const handleInspectProject = useCallback(
    (project: ProjectItem, imageIndex = 0) => {
      openModalDialog({ type: "project", project, imageIndex });
    },
    [openModalDialog]
  );

  const handleInspectCertificate = useCallback(
    (certificate: CertificationItem, tab: "image" | "pdf" = "image") => {
      openModalDialog({ type: "certificate", certificate, tab });
    },
    [openModalDialog]
  );

  const handleCloseDialog = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      void closeTopLayer(dialog);
    }
  }, []);

  const handleNativeDialogClose = useCallback(() => {
    if (closeCleanupTimerRef.current !== null) {
      window.clearTimeout(closeCleanupTimerRef.current);
    }
    closeCleanupTimerRef.current = window.setTimeout(() => {
      if (!dialogRef.current?.open) {
        setModalState(null);
      }
      closeCleanupTimerRef.current = null;
    }, 260);
  }, []);

  const handleChangeProjectImage = useCallback((nextIndex: number) => {
    setModalState((prev) =>
      prev && prev.type === "project" ? { ...prev, imageIndex: nextIndex } : prev
    );
  }, []);

  const handleChangeCertTab = useCallback((tab: "image" | "pdf") => {
    setModalState((prev) =>
      prev && prev.type === "certificate" ? { ...prev, tab } : prev
    );
  }, []);

  useEffect(() => {
    return () => {
      if (closeCleanupTimerRef.current !== null) {
        window.clearTimeout(closeCleanupTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      {/* Keyboard Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-[6px] focus:bg-accent focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-medium focus:uppercase focus:tracking-[0.06em] focus:text-accent-fg"
      >
        Skip to main content
      </a>

      {/* 2px Top Scroll Progress Hairline */}
      <div id="scroll-progress" ref={scrollBarRef} aria-hidden="true" />

      {/* Sticky 64px Architectural Top Bar */}
      <Navbar
        activeSection={activeSection}
        themePref={themePref}
        onChangeTheme={handleChangeTheme}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={setMobileMenuOpen}
      />

      <main id="main-content">
        {/* 00 · Hero & Interactive 3D Architecture Maquette */}
        <HeroSection
          sectionRef={heroRef}
          theme={resolvedTheme}
          activeTier={activeTier}
          onSelectTier={setActiveTier}
          scrollProgress={heroScrollProgress}
        />

        {/* 01 · Business Solutions (Asymmetric 4/8 Sticky Ledger) */}
        <SolutionsSection
          activeTier={activeTier}
          onSelectTier={handleSelectTierFromSolutions}
          onJumpToProject={handleJumpToProject}
        />

        {/* 02 · Selected Case Studies (Tier 1 Spreads + Tier 2 Technical Grid) */}
        <WorkSection
          activeCategory={activeCategory}
          onCategoryChange={handleCategoryChange}
          expandedDetails={expandedDetails}
          onToggleDetails={handleToggleDetails}
          onInspectProject={handleInspectProject}
        />

        {/* 03 · Engagement Process (4-Phase Hairline Blueprint Table) */}
        <ProcessSection />

        {/* 04 · Credentials, Dual Certifications & Architectural Stack Matrix */}
        <CredentialsSection onInspectCertificate={handleInspectCertificate} />

        {/* 05 · Direct Project Inquiry & Consultation Brief */}
        <ContactSection />
      </main>

      <Footer />

      {/* Native Top-Layer <dialog> Lightbox (Case Studies & Dual Certifications) */}
      <InspectionDialog
        dialogRef={dialogRef}
        modalState={modalState}
        onChangeProjectImage={handleChangeProjectImage}
        onChangeCertTab={handleChangeCertTab}
        onClose={handleCloseDialog}
        onNativeClose={handleNativeDialogClose}
      />
    </div>
  );
}

export default App;
