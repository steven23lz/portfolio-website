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
import { ObsidianChromeWorld } from "@/components/three/ObsidianChromeWorld";
import type { ThemeMode } from "@/components/three/types";
import {
  PROJECTS_DATA,
  type CertificationItem,
  type ProjectCategory,
  type ProjectItem,
} from "@/data/portfolioData";
import { closeTopLayer } from "@/lib/utils";

const THEME_STORAGE_KEY = "color-scheme";
const TRACKED_SECTIONS = [
  "home",
  "solutions",
  "work",
  "process",
  "credentials",
  "contact",
] as const;

function readStoredThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "light dark") {
      return raw;
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  // Matches index.html dark-first default when localStorage is unset
  return "dark";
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
  const [themePref, setThemePref] = useState<ThemePreference>(() =>
    readStoredThemePreference()
  );
  const [resolvedTheme, setResolvedTheme] = useState<ThemeMode>(() =>
    resolveThemeMode(readStoredThemePreference())
  );

  const applyDocumentTheme = useCallback((pref: ThemePreference, persist: boolean) => {
    const nextResolved = resolveThemeMode(pref);
    setResolvedTheme(nextResolved);

    const colorSchemeMeta = document.querySelector(
      'meta[name="color-scheme"]'
    ) as HTMLMetaElement | null;
    if (colorSchemeMeta) {
      colorSchemeMeta.content = pref;
    }

    const themeColorMeta = document.querySelector(
      'meta[name="theme-color"]'
    ) as HTMLMetaElement | null;
    if (themeColorMeta) {
      themeColorMeta.content = nextResolved === "dark" ? "#060608" : "#FAFAFA";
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

  // Cross-tab storage synchronization
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const next: ThemePreference =
        event.newValue === "light" ||
        event.newValue === "dark" ||
        event.newValue === "light dark"
          ? event.newValue
          : "dark";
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

  // ── Full-Page Normalized Scroll Progress (0..1) + Active Section Tracking (Single Passive rAF) ──
  const scrollBarRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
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

      const scrollable = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const rawRatio = Math.min(Math.max(window.scrollY / scrollable, 0), 1);

      // Update CSS scroll hairline fallback when animation-timeline isn't active
      if ((!supportsScrollTimeline || prefersReduced) && scrollBarRef.current) {
        scrollBarRef.current.style.transform = `scaleX(${rawRatio.toFixed(4)})`;
      }

      // Smoothly drive full-viewport 3D camera choreography
      const quantized = Math.round(rawRatio * 1000) / 1000;
      setScrollProgress((prev) => (prev === quantized ? prev : quantized));

      // Active navigation section
      const cursor = window.scrollY + 160;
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

  // ── Interactive 3D Hardware Showroom Selection & Category Filter (View Transitions) ──
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>("all");
  const [activeProjectId, setActiveProjectId] = useState<string>(PROJECTS_DATA[0].id);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});

  const handleCategoryChange = useCallback(
    (nextCategory: ProjectCategory) => {
      if (nextCategory === activeCategory) return;

      const applyCategory = () => {
        setActiveCategory(nextCategory);
        if (nextCategory !== "all") {
          const matching = PROJECTS_DATA.filter((p) => p.category === nextCategory);
          if (matching.length > 0 && !matching.some((p) => p.id === activeProjectId)) {
            setActiveProjectId(matching[0].id);
          }
        }
      };

      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const docWithVt = document as Document & {
        startViewTransition?: (cb: () => void) => void;
      };
      if (typeof docWithVt.startViewTransition === "function" && !prefersReduced) {
        docWithVt.startViewTransition(() => {
          flushSync(applyCategory);
        });
      } else {
        applyCategory();
      }
    },
    [activeCategory, activeProjectId]
  );

  const handleToggleDetails = useCallback((projectId: string) => {
    setExpandedDetails((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
  }, []);

  const handleSelectProjectInShowroom = useCallback(
    (projectId: string, scrollToShowroom = false) => {
      const targetProject = PROJECTS_DATA.find((p) => p.id === projectId);
      if (!targetProject) return;

      if (activeCategory !== "all" && targetProject.category !== activeCategory) {
        setActiveCategory("all");
      }
      setActiveProjectId(projectId);

      if (scrollToShowroom) {
        window.requestAnimationFrame(() => {
          const showroomEl = document.getElementById("work-showroom");
          showroomEl?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    },
    [activeCategory]
  );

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
    <div className="relative min-h-screen font-sans text-ink">
      {/* Persistent Full-Viewport 3D Obsidian & Liquid Chrome World (fixed z-0) */}
      <ObsidianChromeWorld
        scrollProgress={scrollProgress}
        theme={resolvedTheme}
        activeSection={activeSection}
      />

      {/* Keyboard Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-[6px] focus:bg-accent focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-medium focus:uppercase focus:tracking-[0.06em] focus:text-accent-fg"
      >
        Skip to main content
      </a>

      {/* 2px Top Scroll Progress Hairline */}
      <div id="scroll-progress" ref={scrollBarRef} aria-hidden="true" />

      {/* Sticky 64px Obsidian & Chrome Top Bar */}
      <Navbar
        activeSection={activeSection}
        themePref={themePref}
        onChangeTheme={handleChangeTheme}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={setMobileMenuOpen}
      />

      {/* Primary Page Content Sitting Cleanly Over the 3D World */}
      <main id="main-content" className="relative z-10">
        {/* 00 · Full-Viewport Spatial Hero */}
        <HeroSection />

        {/* 01 · Business Solutions (Asymmetric 4/8 Sticky Ledger) */}
        <SolutionsSection
          onLoadProjectInShowroom={(projectId) =>
            handleSelectProjectInShowroom(projectId, true)
          }
        />

        {/* 02 · Interactive 3D Hardware Showroom & 7-Build Architectural Index */}
        <WorkSection
          theme={resolvedTheme}
          activeCategory={activeCategory}
          onCategoryChange={handleCategoryChange}
          activeProjectId={activeProjectId}
          onSelectProject={handleSelectProjectInShowroom}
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
