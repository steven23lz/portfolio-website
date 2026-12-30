import type { ThemeMode } from "./types";

export interface ArchitecturePalette {
  baseCeramic: string;
  baseCeramicRoughness: number;
  baseCeramicMetalness: number;

  chassisMetal: string;
  chassisMetalRoughness: number;
  chassisMetalMetalness: number;

  hardwareMetal: string;
  hardwareMetalRoughness: number;
  hardwareMetalMetalness: number;

  glassTint: string;
  glassOpacity: number;
  glassRoughness: number;
  glassClearcoat: number;
  glassMetalness: number;

  uiCardSurface: string;
  uiCardRoughness: number;
  uiCardMetalness: number;

  accentSignal: string;
  accentRoughness: number;
  accentMetalness: number;
  accentEmissiveIntensity: number;

  railTrack: string;
  hairlineEdge: string;
  hairlineOpacity: number;

  shadowOpacity: number;
  envIntensity: number;
  exposure: number;

  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

/**
 * Curated PBR Material Palettes matching design_system_spec.md Section 2.3:
 * - Light Mode: Warm architectural ceramic (#EDE9E0), brushed aluminum (#CFCAC0),
 *   signal vermilion (#B83B14), frosted glass (#FFFFFF).
 * - Dark Mode: Matte anodized obsidian (#22211E), dark brushed titanium (#3A3834),
 *   warm vermilion (#EB6A3E), smoked glass (#D6D1C6).
 */
const LIGHT_PALETTE: ArchitecturePalette = {
  baseCeramic: "#EDE9E0",
  baseCeramicRoughness: 0.64,
  baseCeramicMetalness: 0.05,

  chassisMetal: "#CFCAC0",
  chassisMetalRoughness: 0.32,
  chassisMetalMetalness: 0.78,

  hardwareMetal: "#52504B",
  hardwareMetalRoughness: 0.38,
  hardwareMetalMetalness: 0.68,

  glassTint: "#FFFFFF",
  glassOpacity: 0.54,
  glassRoughness: 0.18,
  glassClearcoat: 0.75,
  glassMetalness: 0.05,

  uiCardSurface: "#FFFFFF",
  uiCardRoughness: 0.44,
  uiCardMetalness: 0.06,

  accentSignal: "#B83B14",
  accentRoughness: 0.30,
  accentMetalness: 0.32,
  accentEmissiveIntensity: 0.22,

  railTrack: "#837E75",
  hairlineEdge: "#837E75",
  hairlineOpacity: 0.35,

  shadowOpacity: 0.20,
  envIntensity: 0.74,
  exposure: 1.04,

  hemiSky: "#FFFDF9",
  hemiGround: "#D8D2C5",
  hemiIntensity: 0.78,
  keyColor: "#FFF8EE",
  keyIntensity: 1.42,
  rimColor: "#E4EAF2",
  rimIntensity: 0.68,
};

const DARK_PALETTE: ArchitecturePalette = {
  baseCeramic: "#22211E",
  baseCeramicRoughness: 0.56,
  baseCeramicMetalness: 0.24,

  chassisMetal: "#3A3834",
  chassisMetalRoughness: 0.28,
  chassisMetalMetalness: 0.85,

  hardwareMetal: "#6B6760",
  hardwareMetalRoughness: 0.30,
  hardwareMetalMetalness: 0.82,

  glassTint: "#D6D1C6",
  glassOpacity: 0.44,
  glassRoughness: 0.16,
  glassClearcoat: 0.85,
  glassMetalness: 0.12,

  uiCardSurface: "#2D2C28",
  uiCardRoughness: 0.40,
  uiCardMetalness: 0.28,

  accentSignal: "#EB6A3E",
  accentRoughness: 0.28,
  accentMetalness: 0.36,
  accentEmissiveIntensity: 0.38,

  railTrack: "#5A564F",
  hairlineEdge: "#6B6760",
  hairlineOpacity: 0.38,

  shadowOpacity: 0.45,
  envIntensity: 0.96,
  exposure: 1.12,

  hemiSky: "#E8E4DC",
  hemiGround: "#141413",
  hemiIntensity: 0.64,
  keyColor: "#FFF3E6",
  keyIntensity: 1.56,
  rimColor: "#D6E2F2",
  rimIntensity: 1.18,
};

function parseCssColorToken(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) {
    return trimmed;
  }
  // Support rgb(r, g, b) or rgb(r g b)
  const rgbMatch = trimmed.match(/^rgb\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)$/i);
  if (rgbMatch) {
    const channels = [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
    if (channels.every((n) => n >= 0 && n <= 255)) {
      return `#${channels.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
    }
  }
  // Support space-separated RGB channel tokens like "184 59 20"
  const parts = trimmed.split(/\s+/).map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n) && n >= 0 && n <= 255)) {
    const hex = parts
      .map((n) => Math.round(n).toString(16).padStart(2, "0"))
      .join("");
    return `#${hex}`;
  }
  return null;
}

function readThemeAccent(theme: ThemeMode, fallbackHex: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallbackHex;
  }
  try {
    const styles = window.getComputedStyle(document.documentElement);
    // Prefer explicit theme-scoped tokens so parent/child useEffect timing can never read a stale mode
    const scopedVar = theme === "dark" ? "--accent-dark" : "--accent-light";
    const scopedVal = parseCssColorToken(styles.getPropertyValue(scopedVar));
    if (scopedVal) return scopedVal;

    const domIsDark = document.documentElement.classList.contains("dark");
    if (domIsDark === (theme === "dark")) {
      const liveRaw =
        styles.getPropertyValue("--accent-rgb") || styles.getPropertyValue("--accent");
      return parseCssColorToken(liveRaw) ?? fallbackHex;
    }
    return fallbackHex;
  } catch {
    return fallbackHex;
  }
}

export function resolveArchitecturePalette(theme: ThemeMode): ArchitecturePalette {
  const base = theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
  const accentSignal = readThemeAccent(theme, base.accentSignal);
  return {
    ...base,
    accentSignal,
  };
}
