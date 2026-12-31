export type ThemeMode = "light" | "dark";
export type DeviceRigMode =
  | "laptop"
  | "phone"
  | "phone-trio"
  | "dual-laptop-phone"
  | "audio-hardware";

export interface DeviceScreenInput {
  src: string;
  label: string;
  caption: string;
  deviceTarget?: "laptop" | "phone";
}

export interface DeviceShowcase3DProps {
  theme: ThemeMode;
  rigMode: DeviceRigMode;
  projectTitle: string;
  laptopImage?: DeviceScreenInput;
  phoneImage?: DeviceScreenInput;
  phoneTrioImages?: DeviceScreenInput[];
  activePhoneIndex?: number;
  onSelectPhoneIndex?: (index: number) => void;
  brandIcon?: string;
  onInspectFullscreen?: () => void;
  className?: string;
}

export interface ObsidianChromeWorldProps {
  scrollProgress: number;
  theme: ThemeMode;
  activeSection?: string;
  className?: string;
}

export interface WorldTelemetry {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
  isRendering: boolean;
  fpsEstimate: number;
  scrollProgress: number;
  activeSection: string;
  theme: ThemeMode;
}

export interface DeviceStageTelemetry {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
  isRendering: boolean;
  rigMode: DeviceRigMode;
  fpsEstimate: number;
  theme: ThemeMode;
}

// Legacy exports kept intact so existing sections remain type-safe during UI migration
export type SystemTierId = "client-ui" | "logic-api" | "data-core" | "automation";

export interface SystemHeroStageProps {
  theme: ThemeMode;
  activeTier: SystemTierId | null;
  onSelectTier?: (tier: SystemTierId | null) => void;
  scrollProgress?: number;
  className?: string;
}

export interface CaseStudyStage3DProps {
  variant: "desktop-duo" | "desktop-wide" | "mobile-chassis" | "spec-architecture";
  title: string;
  images: Array<{ src: string; label: string; caption: string }>;
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  onInspectFullscreen: (imageIndex: number) => void;
  callouts?: string[];
  architectureSummary?: Array<{ label: string; value: string }>;
  brandIcon?: string;
  className?: string;
}

export interface SceneTelemetry {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
  isRendering: boolean;
  fpsEstimate: number;
}

export interface Portfolio3DMetrics extends Partial<SceneTelemetry> {
  world?: WorldTelemetry;
  deviceStage?: DeviceStageTelemetry;
}

export interface SystemTierSpec {
  id: SystemTierId;
  code: string;
  label: string;
  shortLabel: string;
  summary: string;
  stack: string;
}

export const SYSTEM_TIERS: readonly SystemTierSpec[] = [
  {
    id: "client-ui",
    code: "01",
    label: "01 · Client UI",
    shortLabel: "Client UI",
    summary: "Staff portals, mobile ticketing apps, and responsive operational dashboards.",
    stack: "React · TypeScript · Expo / React Native",
  },
  {
    id: "logic-api",
    code: "02",
    label: "02 · Logic / API",
    shortLabel: "Logic / API",
    summary: "Role-based permissions, billing rules, seat locking, and resilient APIs.",
    stack: "Express · Laravel · Cloudflare Workers",
  },
  {
    id: "data-core",
    code: "03",
    label: "03 · Data Core",
    shortLabel: "Data Core",
    summary: "Normalized relational schemas, audit trails, patient & permit ledgers.",
    stack: "PostgreSQL · MySQL · D1 SQLite",
  },
  {
    id: "automation",
    code: "04",
    label: "04 · Automation",
    shortLabel: "Automation",
    summary: "OCR extraction, PDF & QR verification, edge AI endpoints, and live ops.",
    stack: "Tesseract · PDF-Lib · Real-Time Sync",
  },
] as const;

declare global {
  interface Window {
    __PORTFOLIO_3D_METRICS__?: Portfolio3DMetrics;
  }
}
