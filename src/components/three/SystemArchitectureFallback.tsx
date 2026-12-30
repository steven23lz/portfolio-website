import type { SystemTierId, ThemeMode } from "./types";

export interface SystemArchitectureFallbackProps {
  theme: ThemeMode;
  activeTier: SystemTierId | null;
  hoveredTier?: SystemTierId | null;
  reducedMotion?: boolean;
  onSelectTier?: (tier: SystemTierId | null) => void;
  onHoverTier?: (tier: SystemTierId | null) => void;
}

/**
 * Precision isometric architectural SVG diagram of the exact 4-tier modular stack.
 * Serves both as the zero-CLS Suspense placeholder while vendor-three loads and as
 * the permanent graceful fallback when WebGL is unavailable or lost.
 */
export function SystemArchitectureFallback({
  theme,
  activeTier,
  hoveredTier = null,
  reducedMotion = false,
  onSelectTier,
  onHoverTier,
}: SystemArchitectureFallbackProps) {
  const isDark = theme === "dark";
  const focused = hoveredTier ?? activeTier;

  // Exact design_system_spec.md Section 2.3 colors
  const c = isDark
    ? {
        ceramicTop: "#2A2925",
        ceramicLeft: "#22211E",
        ceramicRight: "#191816",
        metalTop: "#494641",
        metalLeft: "#3A3834",
        metalRight: "#2C2A27",
        glassFill: "rgba(214, 209, 198, 0.24)",
        glassEdge: "rgba(214, 209, 198, 0.56)",
        uiTop: "#383631",
        uiSide: "#252420",
        accent: "#EB6A3E",
        stroke: "#6B6760",
        datum: "rgba(107, 103, 96, 0.45)",
        shadow: "rgba(0, 0, 0, 0.42)",
      }
    : {
        ceramicTop: "#F4F0E8",
        ceramicLeft: "#EDE9E0",
        ceramicRight: "#DDD7CB",
        metalTop: "#DCD7CD",
        metalLeft: "#CFCAC0",
        metalRight: "#B8B2A7",
        glassFill: "rgba(255, 255, 255, 0.62)",
        glassEdge: "rgba(131, 126, 117, 0.65)",
        uiTop: "#FFFFFF",
        uiSide: "#DFDBD2",
        accent: "#B83B14",
        stroke: "#837E75",
        datum: "rgba(131, 126, 117, 0.42)",
        shadow: "rgba(20, 20, 19, 0.14)",
      };

  const transitionStyle = reducedMotion
    ? undefined
    : { transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)" };

  const tierLift = (tier: SystemTierId) =>
    focused === tier ? "translate(0, -10)" : "translate(0, 0)";

  const tierStroke = (tier: SystemTierId) => (focused === tier ? c.accent : c.stroke);
  const tierStrokeWidth = (tier: SystemTierId) => (focused === tier ? 1.8 : 1.05);

  const handleTierClick = (tier: SystemTierId) => {
    if (!onSelectTier) return;
    onSelectTier(activeTier === tier ? null : tier);
  };

  return (
    <div
      className="flex h-full w-full items-center justify-center p-4 sm:p-6 select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 520 380"
        className="h-full w-full max-w-[460px] overflow-visible"
        role="presentation"
      >
        {/* Soft studio contact shadow */}
        <ellipse cx="260" cy="306" rx="156" ry="44" fill={c.shadow} />

        {/* Architectural datum diamond frame */}
        <polygon
          points="260,226 426,294 260,362 94,294"
          fill="none"
          stroke={c.datum}
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        {/* TIER 0: DATA CORE (Base Ceramic Plinth) */}
        <g
          transform={tierLift("data-core")}
          style={transitionStyle}
          className={onSelectTier ? "cursor-pointer" : undefined}
          onClick={() => handleTierClick("data-core")}
          onMouseEnter={() => onHoverTier?.("data-core")}
          onMouseLeave={() => onHoverTier?.(null)}
        >
          {/* Plinth top */}
          <polygon
            points="260,214 390,268 260,322 130,268"
            fill={c.ceramicTop}
            stroke={tierStroke("data-core")}
            strokeWidth={tierStrokeWidth("data-core")}
            strokeLinejoin="round"
          />
          {/* Plinth left face */}
          <polygon
            points="130,268 260,322 260,348 130,294"
            fill={c.ceramicLeft}
            stroke={tierStroke("data-core")}
            strokeWidth={tierStrokeWidth("data-core")}
            strokeLinejoin="round"
          />
          {/* Plinth right face */}
          <polygon
            points="390,268 260,322 260,348 390,294"
            fill={c.ceramicRight}
            stroke={tierStroke("data-core")}
            strokeWidth={tierStrokeWidth("data-core")}
            strokeLinejoin="round"
          />
          {/* Signal vermilion front status bar */}
          <polygon
            points="168,295 218,316 218,324 168,303"
            fill={c.accent}
          />
        </g>

        {/* Precision Vertical Guide Pins */}
        <g stroke={c.stroke} strokeWidth="2.4" strokeLinecap="round" opacity="0.72">
          <line x1="176" y1="244" x2="176" y2="148" />
          <line x1="344" y1="244" x2="344" y2="148" />
          <line x1="260" y1="210" x2="260" y2="112" />
          <line x1="260" y1="278" x2="260" y2="182" />
        </g>

        {/* TIER 1: LOGIC / API (Interlocking Anodized Middleware Slabs) */}
        <g
          transform={tierLift("logic-api")}
          style={transitionStyle}
          className={onSelectTier ? "cursor-pointer" : undefined}
          onClick={() => handleTierClick("logic-api")}
          onMouseEnter={() => onHoverTier?.("logic-api")}
          onMouseLeave={() => onHoverTier?.(null)}
        >
          {/* Left middleware slab */}
          <polygon
            points="244,160 302,184 214,221 156,197"
            fill={c.metalTop}
            stroke={tierStroke("logic-api")}
            strokeWidth={tierStrokeWidth("logic-api")}
            strokeLinejoin="round"
          />
          <polygon
            points="156,197 214,221 214,242 156,218"
            fill={c.metalLeft}
            stroke={tierStroke("logic-api")}
            strokeWidth={tierStrokeWidth("logic-api")}
            strokeLinejoin="round"
          />
          <polygon
            points="302,184 214,221 214,242 302,205"
            fill={c.metalRight}
            stroke={tierStroke("logic-api")}
            strokeWidth={tierStrokeWidth("logic-api")}
            strokeLinejoin="round"
          />

          {/* Right API gateway slab */}
          <polygon
            points="306,188 364,212 288,244 230,220"
            fill={c.metalTop}
            stroke={tierStroke("logic-api")}
            strokeWidth={tierStrokeWidth("logic-api")}
            strokeLinejoin="round"
          />
          <polygon
            points="230,220 288,244 288,265 230,241"
            fill={c.metalLeft}
            stroke={tierStroke("logic-api")}
            strokeWidth={tierStrokeWidth("logic-api")}
            strokeLinejoin="round"
          />
          <polygon
            points="364,212 288,244 288,265 364,233"
            fill={c.metalRight}
            stroke={tierStroke("logic-api")}
            strokeWidth={tierStrokeWidth("logic-api")}
            strokeLinejoin="round"
          />
        </g>

        {/* TIER 2: CLIENT UI (Frosted Architectural Glass + Tactile UI Reliefs) */}
        <g
          transform={tierLift("client-ui")}
          style={transitionStyle}
          className={onSelectTier ? "cursor-pointer" : undefined}
          onClick={() => handleTierClick("client-ui")}
          onMouseEnter={() => onHoverTier?.("client-ui")}
          onMouseLeave={() => onHoverTier?.(null)}
        >
          {/* Frosted Glass Plane */}
          <polygon
            points="260,86 378,135 260,184 142,135"
            fill={c.glassFill}
            stroke={focused === "client-ui" ? c.accent : c.glassEdge}
            strokeWidth={focused === "client-ui" ? 1.8 : 1.2}
            strokeLinejoin="round"
          />
          <polygon
            points="142,135 260,184 260,192 142,143"
            fill={c.glassFill}
            stroke={focused === "client-ui" ? c.accent : c.glassEdge}
            strokeWidth="1"
          />
          <polygon
            points="378,135 260,184 260,192 378,143"
            fill={c.glassFill}
            stroke={focused === "client-ui" ? c.accent : c.glassEdge}
            strokeWidth="1"
          />

          {/* Dashboard UI Relief Card */}
          <polygon
            points="250,104 304,126 244,151 190,129"
            fill={c.uiTop}
            stroke={tierStroke("client-ui")}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Mobile Portrait Relief Card */}
          <polygon
            points="318,128 346,140 314,154 286,142"
            fill={c.uiTop}
            stroke={tierStroke("client-ui")}
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>

        {/* TIER 3: AUTOMATION (Manhattan Data Rails & Signal Pulse Cubes) */}
        <g
          transform={tierLift("automation")}
          style={transitionStyle}
          className={onSelectTier ? "cursor-pointer" : undefined}
          onClick={() => handleTierClick("automation")}
          onMouseEnter={() => onHoverTier?.("automation")}
          onMouseLeave={() => onHoverTier?.(null)}
        >
          {/* Orthogonal routing rails */}
          <polyline
            points="146,262 146,192 192,172 192,130"
            fill="none"
            stroke={focused === "automation" ? c.accent : c.stroke}
            strokeWidth={focused === "automation" ? 2 : 1.4}
            strokeLinejoin="round"
          />
          <polyline
            points="372,262 372,196 334,180 334,142"
            fill="none"
            stroke={focused === "automation" ? c.accent : c.stroke}
            strokeWidth={focused === "automation" ? 2 : 1.4}
            strokeLinejoin="round"
          />
          {/* Pulse nodes along Manhattan rails */}
          <rect x="142" y="218" width="8" height="8" rx="1.5" fill={c.accent} />
          <rect x="188" y="148" width="8" height="8" rx="1.5" fill={c.accent} />
          <rect x="368" y="220" width="8" height="8" rx="1.5" fill={c.accent} />
          <rect x="330" y="158" width="8" height="8" rx="1.5" fill={c.accent} />
          {/* Telemetry beacon cap */}
          <polygon
            points="334,124 348,130 334,136 320,130"
            fill={c.accent}
          />
        </g>
      </svg>
    </div>
  );
}

export default SystemArchitectureFallback;
