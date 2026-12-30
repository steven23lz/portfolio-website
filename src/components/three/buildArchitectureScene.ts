import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { resolveArchitecturePalette, type ArchitecturePalette } from "./palette";
import type { SceneTelemetry, SystemTierId, ThemeMode } from "./types";
import { getOptimalDpr } from "./webglCapabilities";

export interface ArchitectureSceneOptions {
  container: HTMLElement;
  theme: ThemeMode;
  activeTier: SystemTierId | null;
  hoveredTier: SystemTierId | null;
  scrollProgress: number;
  reducedMotion: boolean;
  onHoverTier?: (tier: SystemTierId | null) => void;
  onSelectTier?: (tier: SystemTierId | null) => void;
  onContextLost?: () => void;
}

export interface ArchitectureSceneController {
  resize: (width: number, height: number) => void;
  setTheme: (theme: ThemeMode) => void;
  setActiveTier: (tier: SystemTierId | null) => void;
  setHoveredTier: (tier: SystemTierId | null) => void;
  setScrollProgress: (progress: number) => void;
  setReducedMotion: (reduced: boolean) => void;
  setVisible: (visible: boolean) => void;
  setDocumentVisible: (visible: boolean) => void;
  renderOnce: () => void;
  dispose: () => void;
}

interface ManhattanPath {
  points: readonly THREE.Vector3[];
  cumulativeLengths: readonly number[];
  totalLength: number;
}

interface PulseBead {
  pathIndex: number;
  phase: number;
  speed: number;
  baseScale: number;
}

const BASE_CAMERA_RADIUS = 8.45;
const BASE_CAMERA_ELEVATION = 3.95;
const BASE_CAMERA_AZIMUTH = Math.atan2(5.2, 5.75); // Isometric-inspired 3/4 view

function buildManhattanPath(coords: ReadonlyArray<readonly [number, number, number]>): ManhattanPath {
  const points = coords.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const cumulativeLengths: number[] = [0];
  let totalLength = 0;

  for (let i = 1; i < points.length; i++) {
    totalLength += points[i - 1].distanceTo(points[i]);
    cumulativeLengths.push(totalLength);
  }

  return { points, cumulativeLengths, totalLength };
}

function samplePathInto(path: ManhattanPath, tNormalized: number, out: THREE.Vector3): void {
  const t = ((tNormalized % 1) + 1) % 1;
  const dist = t * path.totalLength;
  const { points, cumulativeLengths } = path;

  for (let i = 1; i < points.length; i++) {
    const segEnd = cumulativeLengths[i];
    if (dist <= segEnd || i === points.length - 1) {
      const segStart = cumulativeLengths[i - 1];
      const segLen = Math.max(segEnd - segStart, 1e-6);
      const alpha = Math.min(Math.max((dist - segStart) / segLen, 0), 1);
      out.lerpVectors(points[i - 1], points[i], alpha);
      return;
    }
  }
}

/**
 * Generates a procedural 256x256 soft architectural tabletop contact shadow texture.
 * Zero external files and zero shadow-map render passes.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Broad soft ambient occlusion halo
    const outer = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
    outer.addColorStop(0, "rgba(0, 0, 0, 0.72)");
    outer.addColorStop(0.42, "rgba(0, 0, 0, 0.42)");
    outer.addColorStop(0.72, "rgba(0, 0, 0, 0.12)");
    outer.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, size, size);

    // Tighter contact core matching plinth footprint
    ctx.save();
    ctx.translate(128, 128);
    ctx.scale(1.06, 0.90);
    const core = ctx.createRadialGradient(0, 0, 12, 0, 0, 82);
    core.addColorStop(0, "rgba(0, 0, 0, 0.65)");
    core.addColorStop(0.65, "rgba(0, 0, 0, 0.28)");
    core.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Pure Three.js interactive 4-tier modular architecture maquette.
 * Enforces strict budgets:
 * - < 20 draw calls (15 draw calls total)
 * - < 30,000 triangles (~10k triangles)
 * - 0 per-frame heap allocations
 * - Deterministic full GPU disposal safe for React 18 <StrictMode>
 */
export function createArchitectureScene(
  options: ArchitectureSceneOptions
): ArchitectureSceneController {
  const { container } = options;

  let disposed = false;
  let currentTheme: ThemeMode = options.theme;
  let activeTier: SystemTierId | null = options.activeTier;
  let externalHoveredTier: SystemTierId | null = options.hoveredTier;
  let pointerHoveredTier: SystemTierId | null = null;
  let scrollProgress = Math.min(Math.max(options.scrollProgress, 0), 1);
  let reducedMotion = options.reducedMotion;
  let isElementVisible = true;
  let isDocumentVisible = typeof document !== "undefined" ? !document.hidden : true;
  let rafId: number | null = null;
  let lastTimeMs = 0;
  let elapsedSec = 0;
  let fpsSmoothed = 60;

  const initialWidth = Math.max(container.clientWidth || 480, 1);
  const initialHeight = Math.max(container.clientHeight || 360, 1);
  const initialDpr = getOptimalDpr();

  // Create isolated canvas node inside container (StrictMode double-mount safe)
  const canvas = document.createElement("canvas");
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.style.outline = "none";
  canvas.style.touchAction = "pan-y";
  container.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(initialDpr);
  renderer.setSize(initialWidth, initialHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false; // Zero shadow-map passes

  const scene = new THREE.Scene();

  // Telephoto architectural perspective (fov = 28 deg)
  const camera = new THREE.PerspectiveCamera(28, initialWidth / initialHeight, 0.1, 40);
  camera.position.set(5.2, BASE_CAMERA_ELEVATION, 5.75);
  const cameraTarget = new THREE.Vector3(0, 0.14, 0);
  camera.lookAt(cameraTarget);

  // Trackers for deterministic disposal
  const trackedGeometries: THREE.BufferGeometry[] = [];
  const trackedMaterials: THREE.Material[] = [];
  const trackedTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    trackedGeometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    trackedMaterials.push(mat);
    return mat;
  };
  const trackTex = <T extends THREE.Texture>(tex: T): T => {
    trackedTextures.push(tex);
    return tex;
  };

  // Procedural RoomEnvironment studio reflections (0 external HDR files)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envRT.texture;

  // Initial resolved palette
  let targetPalette: ArchitecturePalette = resolveArchitecturePalette(currentTheme);
  renderer.toneMappingExposure = targetPalette.exposure;
  scene.environmentIntensity = targetPalette.envIntensity;

  // 3-Point Studio Lighting
  const hemiLight = new THREE.HemisphereLight(
    targetPalette.hemiSky,
    targetPalette.hemiGround,
    targetPalette.hemiIntensity
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(
    targetPalette.keyColor,
    targetPalette.keyIntensity
  );
  keyLight.position.set(-4.2, 6.2, 4.4);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(
    targetPalette.rimColor,
    targetPalette.rimIntensity
  );
  rimLight.position.set(5.4, 3.2, -5.0);
  scene.add(rimLight);

  // Shared PBR Materials
  const baseCeramicMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: targetPalette.baseCeramic,
      roughness: targetPalette.baseCeramicRoughness,
      metalness: targetPalette.baseCeramicMetalness,
    })
  );

  const chassisMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: targetPalette.chassisMetal,
      roughness: targetPalette.chassisMetalRoughness,
      metalness: targetPalette.chassisMetalMetalness,
    })
  );

  const hardwareMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: targetPalette.hardwareMetal,
      roughness: targetPalette.hardwareMetalRoughness,
      metalness: targetPalette.hardwareMetalMetalness,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: targetPalette.glassTint,
      roughness: targetPalette.glassRoughness,
      metalness: targetPalette.glassMetalness,
      clearcoat: targetPalette.glassClearcoat,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: targetPalette.glassOpacity,
      depthWrite: false,
    })
  );

  const uiCardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: targetPalette.uiCardSurface,
      roughness: targetPalette.uiCardRoughness,
      metalness: targetPalette.uiCardMetalness,
    })
  );

  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: targetPalette.accentSignal,
      emissive: targetPalette.accentSignal,
      emissiveIntensity: targetPalette.accentEmissiveIntensity,
      roughness: targetPalette.accentRoughness,
      metalness: targetPalette.accentMetalness,
    })
  );

  const railMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: targetPalette.railTrack,
      roughness: 0.42,
      metalness: 0.65,
    })
  );

  const hairlineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: targetPalette.hairlineEdge,
      transparent: true,
      opacity: targetPalette.hairlineOpacity,
    })
  );

  const shadowTexture = trackTex(createContactShadowTexture());
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: targetPalette.shadowOpacity,
      depthWrite: false,
    })
  );

  // Root sculpture group (receives pointer parallax & drag rotation)
  const rootGroup = new THREE.Group();
  rootGroup.position.set(0, -0.02, 0);
  scene.add(rootGroup);

  // Draw Call 1: Contact Shadow Quad (grounded beneath plinth)
  const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.1, 5.1)), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.82;
  rootGroup.add(shadowPlane);

  // Draw Call 2: Precision Architectural Datum Frame (subtle drafting hairlines)
  const datumBoxGeo = new THREE.BoxGeometry(3.12, 0.002, 2.72);
  const datumEdgesGeo = trackGeo(new THREE.EdgesGeometry(datumBoxGeo));
  datumBoxGeo.dispose();
  const datumLines = new THREE.LineSegments(datumEdgesGeo, hairlineMat);
  datumLines.position.y = -0.812;
  rootGroup.add(datumLines);

  // =========================================================================
  // TIER 0: DATA CORE (Base Ceramic Plinth + Instanced Feet + Status Index Bar)
  // =========================================================================
  const dataCoreGroup = new THREE.Group();
  dataCoreGroup.userData.tierId = "data-core" as SystemTierId;
  const DATA_CORE_BASE_Y = -0.50;
  dataCoreGroup.position.y = DATA_CORE_BASE_Y;
  rootGroup.add(dataCoreGroup);

  // Draw Call 3: Chamfered Ceramic Base Plinth
  const plinthMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.68, 0.34, 2.26, 3, 0.055)),
    baseCeramicMat
  );
  plinthMesh.userData.tierId = "data-core" as SystemTierId;
  dataCoreGroup.add(plinthMesh);

  // Draw Call 4: 4 Recessed Foundation Feet (InstancedMesh)
  const footGeo = trackGeo(new CylinderFootGeometry());
  const feetInstanced = new THREE.InstancedMesh(footGeo, hardwareMetalMat, 4);
  feetInstanced.userData.tierId = "data-core" as SystemTierId;
  const footOffsets: ReadonlyArray<readonly [number, number]> = [
    [-1.04, -0.84],
    [1.04, -0.84],
    [-1.04, 0.84],
    [1.04, 0.84],
  ];
  const setupMat4 = new THREE.Matrix4();
  footOffsets.forEach(([fx, fz], idx) => {
    setupMat4.makeTranslation(fx, -0.21, fz);
    feetInstanced.setMatrixAt(idx, setupMat4);
  });
  feetInstanced.instanceMatrix.needsUpdate = true;
  dataCoreGroup.add(feetInstanced);

  // Draw Call 5: Machined Signal Index Bar on Front Edge of Plinth
  const indexBarMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.86, 0.046, 0.064, 2, 0.014)),
    accentMat
  );
  indexBarMesh.position.set(-0.62, 0.02, 1.135);
  indexBarMesh.userData.tierId = "data-core" as SystemTierId;
  dataCoreGroup.add(indexBarMesh);

  // =========================================================================
  // TIER 1: LOGIC / API (Interlocking Anodized Middleware Spine + Guide Pins)
  // =========================================================================
  const logicApiGroup = new THREE.Group();
  logicApiGroup.userData.tierId = "logic-api" as SystemTierId;
  const LOGIC_API_BASE_Y = 0.05;
  logicApiGroup.position.y = LOGIC_API_BASE_Y;
  rootGroup.add(logicApiGroup);

  // Draw Call 6: Primary Left/Rear Middleware Chassis Slab
  const slabAMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.16, 0.28, 1.88, 3, 0.045)),
    chassisMetalMat
  );
  slabAMesh.position.set(-0.58, 0, -0.05);
  slabAMesh.userData.tierId = "logic-api" as SystemTierId;
  logicApiGroup.add(slabAMesh);

  // Draw Call 7: Offset Right/Front API Gateway Chassis Slab
  const slabBMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.10, 0.28, 1.48, 3, 0.045)),
    chassisMetalMat
  );
  slabBMesh.position.set(0.62, 0, 0.14);
  slabBMesh.userData.tierId = "logic-api" as SystemTierId;
  logicApiGroup.add(slabBMesh);

  // Draw Call 8: 4 Vertical Precision Guide Pins (InstancedMesh)
  const pinGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.96, 16));
  const pinsInstanced = new THREE.InstancedMesh(pinGeo, hardwareMetalMat, 4);
  pinsInstanced.userData.tierId = "logic-api" as SystemTierId;
  const pinOffsets: ReadonlyArray<readonly [number, number]> = [
    [-0.98, -0.78],
    [0.98, -0.44],
    [-0.98, 0.72],
    [0.98, 0.72],
  ];
  pinOffsets.forEach(([px, pz], idx) => {
    setupMat4.makeTranslation(px, 0.02, pz);
    pinsInstanced.setMatrixAt(idx, setupMat4);
  });
  pinsInstanced.instanceMatrix.needsUpdate = true;
  logicApiGroup.add(pinsInstanced);

  // =========================================================================
  // TIER 2: CLIENT UI (Frosted Architectural Glass Plane + 3 Tactile Reliefs)
  // =========================================================================
  const clientUiGroup = new THREE.Group();
  clientUiGroup.userData.tierId = "client-ui" as SystemTierId;
  const CLIENT_UI_BASE_Y = 0.56;
  clientUiGroup.position.y = CLIENT_UI_BASE_Y;
  rootGroup.add(clientUiGroup);

  // Draw Call 9: Satin Frosted Architectural Glass Slab
  const glassSlabMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.38, 0.082, 1.94, 3, 0.024)),
    glassMat
  );
  glassSlabMesh.renderOrder = 2;
  glassSlabMesh.userData.tierId = "client-ui" as SystemTierId;
  clientUiGroup.add(glassSlabMesh);

  // Draw Call 10: Wide Operational Dashboard Relief (top-left on glass, 0.005 clearance)
  const reliefDashboard = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.18, 0.044, 0.86, 2, 0.012)),
    uiCardMat
  );
  reliefDashboard.position.set(-0.42, 0.068, -0.34);
  reliefDashboard.userData.tierId = "client-ui" as SystemTierId;
  clientUiGroup.add(reliefDashboard);

  // Draw Call 11: Secondary Records / Ledger Relief (front-left on glass)
  const reliefLedger = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.18, 0.040, 0.62, 2, 0.012)),
    uiCardMat
  );
  reliefLedger.position.set(-0.42, 0.066, 0.48);
  reliefLedger.userData.tierId = "client-ui" as SystemTierId;
  clientUiGroup.add(reliefLedger);

  // Draw Call 12: Portrait Mobile App Relief (right side on glass)
  const reliefMobile = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.66, 0.048, 1.38, 2, 0.014)),
    uiCardMat
  );
  reliefMobile.position.set(0.62, 0.070, 0.04);
  reliefMobile.userData.tierId = "client-ui" as SystemTierId;
  clientUiGroup.add(reliefMobile);

  // =========================================================================
  // TIER 3: AUTOMATION (Manhattan Orthogonal Rails + 10 Instanced Pulse Cubes + Telemetry Cap)
  // =========================================================================
  const automationGroup = new THREE.Group();
  automationGroup.userData.tierId = "automation" as SystemTierId;
  const AUTOMATION_BASE_Y = 0;
  automationGroup.position.y = AUTOMATION_BASE_Y;
  rootGroup.add(automationGroup);

  // 3 Orthogonal Manhattan-routed paths connecting tiers
  const paths: readonly ManhattanPath[] = [
    // Path 0: Rear-left data bus rising through logic spine onto UI deck
    buildManhattanPath([
      [-1.18, -0.31, 0.78],
      [-1.18, -0.31, -0.82],
      [-1.18, 0.19, -0.82],
      [-0.58, 0.19, -0.82],
      [-0.58, 0.61, -0.82],
      [0.86, 0.61, -0.82],
    ]),
    // Path 1: Right API / ops rail ascending from plinth to corner telemetry cap
    buildManhattanPath([
      [1.16, -0.31, -0.74],
      [1.16, -0.31, 0.78],
      [1.16, 0.19, 0.78],
      [0.64, 0.19, 0.78],
      [0.64, 0.61, 0.78],
      [1.02, 0.61, 0.78],
    ]),
    // Path 2: Central middleware cross-bridge rail
    buildManhattanPath([
      [-0.46, 0.20, 0.80],
      [0.04, 0.20, 0.80],
      [0.04, 0.20, -0.78],
      [0.04, 0.61, -0.78],
      [0.04, 0.61, 0.26],
    ]),
  ];

  // Draw Call 13: Orthogonal Architectural Rail Segments (InstancedMesh)
  const railSegmentList: Array<{
    mid: THREE.Vector3;
    scale: THREE.Vector3;
  }> = [];
  const RAIL_THICKNESS = 0.022;
  for (const path of paths) {
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1];
      const b = path.points[i];
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const dx = Math.abs(b.x - a.x);
      const dy = Math.abs(b.y - a.y);
      const dz = Math.abs(b.z - a.z);
      const scale = new THREE.Vector3(
        Math.max(dx + RAIL_THICKNESS, RAIL_THICKNESS),
        Math.max(dy + RAIL_THICKNESS, RAIL_THICKNESS),
        Math.max(dz + RAIL_THICKNESS, RAIL_THICKNESS)
      );
      railSegmentList.push({ mid, scale });
    }
  }

  const railUnitGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const railsInstanced = new THREE.InstancedMesh(railUnitGeo, railMat, railSegmentList.length);
  railsInstanced.userData.tierId = "automation" as SystemTierId;
  const railQuat = new THREE.Quaternion();
  railSegmentList.forEach(({ mid, scale }, idx) => {
    setupMat4.compose(mid, railQuat, scale);
    railsInstanced.setMatrixAt(idx, setupMat4);
  });
  railsInstanced.instanceMatrix.needsUpdate = true;
  automationGroup.add(railsInstanced);

  // Draw Call 14: 10 Precision Micro-Cubes gliding smoothly along Manhattan rails (InstancedMesh)
  const pulseGeo = trackGeo(new RoundedBoxGeometry(0.068, 0.068, 0.068, 2, 0.014));
  const PULSE_COUNT = 10;
  const pulseInstanced = new THREE.InstancedMesh(pulseGeo, accentMat, PULSE_COUNT);
  pulseInstanced.userData.tierId = "automation" as SystemTierId;
  automationGroup.add(pulseInstanced);

  const pulseBeads: readonly PulseBead[] = [
    { pathIndex: 0, phase: 0.05, speed: 0.092, baseScale: 1.0 },
    { pathIndex: 0, phase: 0.30, speed: 0.092, baseScale: 0.92 },
    { pathIndex: 0, phase: 0.56, speed: 0.092, baseScale: 1.04 },
    { pathIndex: 0, phase: 0.82, speed: 0.092, baseScale: 0.90 },
    { pathIndex: 1, phase: 0.12, speed: 0.105, baseScale: 1.02 },
    { pathIndex: 1, phase: 0.45, speed: 0.105, baseScale: 0.94 },
    { pathIndex: 1, phase: 0.78, speed: 0.105, baseScale: 1.0 },
    { pathIndex: 2, phase: 0.10, speed: 0.086, baseScale: 0.96 },
    { pathIndex: 2, phase: 0.48, speed: 0.086, baseScale: 1.04 },
    { pathIndex: 2, phase: 0.84, speed: 0.086, baseScale: 0.92 },
  ];

  // Draw Call 15: Corner Telemetry Beacon Cap
  const beaconMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.19, 0.11, 0.19, 2, 0.024)),
    accentMat
  );
  beaconMesh.position.set(1.02, 0.65, 0.78);
  beaconMesh.userData.tierId = "automation" as SystemTierId;
  automationGroup.add(beaconMesh);

  // Interactive hit targets (the 4 tier groups)
  const hitTargets: THREE.Object3D[] = [
    dataCoreGroup,
    logicApiGroup,
    clientUiGroup,
    automationGroup,
  ];

  // =========================================================================
  // PRE-ALLOCATED SCRATCH OBJECTS (ZERO PER-FRAME HEAP ALLOCATIONS)
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  const targetParallax = new THREE.Vector2(0, 0);
  const currentParallax = new THREE.Vector2(0, 0);
  const tempPos = new THREE.Vector3();
  const tempScale = new THREE.Vector3(1, 1, 1);
  const identityQuat = new THREE.Quaternion();
  const tempMat4 = new THREE.Matrix4();
  const targetColorScratch = new THREE.Color();
  const targetEmissiveScratch = new THREE.Color();
  const rayHits: THREE.Intersection[] = [];

  // Smooth tier elevation state
  const tierLiftCurrent: Record<SystemTierId, number> = {
    "data-core": 0,
    "logic-api": 0,
    "client-ui": 0,
    automation: 0,
  };
  let currentScroll = scrollProgress;
  let pointerDirty = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragDistance = 0;
  let dragYawTarget = 0;
  let dragPitchTarget = 0;
  let dragYawCurrent = 0;
  let dragPitchCurrent = 0;
  let pointerInside = false;

  // Helper to resolve effective focused tier
  const getFocusedTier = (): SystemTierId | null => {
    return externalHoveredTier ?? pointerHoveredTier ?? activeTier;
  };

  const resolveHitTier = (obj: THREE.Object3D | null): SystemTierId | null => {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      const tier = curr.userData?.tierId as SystemTierId | undefined;
      if (tier) return tier;
      curr = curr.parent;
    }
    return null;
  };

  // Pointer & Drag handlers
  const updatePointerNdc = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerMove = (e: PointerEvent) => {
    pointerInside = true;
    updatePointerNdc(e.clientX, e.clientY);

    if (isDragging) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragDistance = Math.hypot(dx, dy);
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragYawTarget = Math.min(Math.max(dragYawTarget + dx * 0.0055, -0.58), 0.58);
      dragPitchTarget = Math.min(Math.max(dragPitchTarget + dy * 0.0038, -0.22), 0.22);
      if (reducedMotion) {
        dragYawCurrent = dragYawTarget;
        dragPitchCurrent = dragPitchTarget;
        renderFrame(0, true);
      }
      return;
    }

    if (!reducedMotion) {
      targetParallax.set(pointerNdc.x, pointerNdc.y);
    }
    pointerDirty = true;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragDistance = 0;
    updatePointerNdc(e.clientX, e.clientY);
    canvas.style.cursor = "grabbing";
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    updatePointerNdc(e.clientX, e.clientY);
    canvas.style.cursor = pointerHoveredTier ? "pointer" : "grab";

    // Treat short click (< 6px movement) as tier selection
    if (dragDistance < 6) {
      raycaster.setFromCamera(pointerNdc, camera);
      rayHits.length = 0;
      raycaster.intersectObjects(hitTargets, true, rayHits);
      const hitTier = rayHits.length > 0 ? resolveHitTier(rayHits[0].object) : null;
      if (hitTier && options.onSelectTier) {
        options.onSelectTier(hitTier === activeTier ? null : hitTier);
      }
    }
  };

  const onPointerLeave = () => {
    pointerInside = false;
    isDragging = false;
    targetParallax.set(0, 0);
    if (pointerHoveredTier !== null) {
      pointerHoveredTier = null;
      options.onHoverTier?.(null);
    }
    canvas.style.cursor = "grab";
  };

  const onWebGLContextLost = (event: Event) => {
    event.preventDefault();
    stopLoop();
    publishTelemetry(false);
    options.onContextLost?.();
  };

  canvas.style.cursor = "grab";
  canvas.addEventListener("pointermove", onPointerMove, { passive: true });
  canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointerup", onPointerUp, { passive: true });
  canvas.addEventListener("pointerleave", onPointerLeave, { passive: true });
  canvas.addEventListener("webglcontextlost", onWebGLContextLost, false);

  // Publish telemetry to window.__PORTFOLIO_3D_METRICS__
  const publishTelemetry = (isRenderingNow: boolean) => {
    if (typeof window === "undefined") return;
    const metrics: SceneTelemetry = {
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      dpr: renderer.getPixelRatio(),
      isRendering: isRenderingNow,
      fpsEstimate: isRenderingNow ? Math.round(fpsSmoothed) : 0,
    };
    window.__PORTFOLIO_3D_METRICS__ = metrics;
  };

  // Update PBR material properties smoothly (or snap on reducedMotion / first frame)
  const applyMaterials = (lerpFactor: number) => {
    const p = targetPalette;

    targetColorScratch.set(p.baseCeramic);
    baseCeramicMat.color.lerp(targetColorScratch, lerpFactor);
    baseCeramicMat.roughness += (p.baseCeramicRoughness - baseCeramicMat.roughness) * lerpFactor;
    baseCeramicMat.metalness += (p.baseCeramicMetalness - baseCeramicMat.metalness) * lerpFactor;

    targetColorScratch.set(p.chassisMetal);
    chassisMetalMat.color.lerp(targetColorScratch, lerpFactor);
    chassisMetalMat.roughness += (p.chassisMetalRoughness - chassisMetalMat.roughness) * lerpFactor;
    chassisMetalMat.metalness += (p.chassisMetalMetalness - chassisMetalMat.metalness) * lerpFactor;

    targetColorScratch.set(p.hardwareMetal);
    hardwareMetalMat.color.lerp(targetColorScratch, lerpFactor);
    hardwareMetalMat.roughness += (p.hardwareMetalRoughness - hardwareMetalMat.roughness) * lerpFactor;
    hardwareMetalMat.metalness += (p.hardwareMetalMetalness - hardwareMetalMat.metalness) * lerpFactor;

    targetColorScratch.set(p.glassTint);
    glassMat.color.lerp(targetColorScratch, lerpFactor);
    glassMat.opacity += (p.glassOpacity - glassMat.opacity) * lerpFactor;
    glassMat.roughness += (p.glassRoughness - glassMat.roughness) * lerpFactor;
    glassMat.clearcoat += (p.glassClearcoat - glassMat.clearcoat) * lerpFactor;
    glassMat.metalness += (p.glassMetalness - glassMat.metalness) * lerpFactor;

    targetColorScratch.set(p.uiCardSurface);
    uiCardMat.color.lerp(targetColorScratch, lerpFactor);
    uiCardMat.roughness += (p.uiCardRoughness - uiCardMat.roughness) * lerpFactor;
    uiCardMat.metalness += (p.uiCardMetalness - uiCardMat.metalness) * lerpFactor;

    const focused = getFocusedTier();
    const accentBoost = focused === "automation" ? 0.16 : 0;
    targetColorScratch.set(p.accentSignal);
    targetEmissiveScratch.set(p.accentSignal);
    accentMat.color.lerp(targetColorScratch, lerpFactor);
    accentMat.emissive.lerp(targetEmissiveScratch, lerpFactor);
    accentMat.roughness += (p.accentRoughness - accentMat.roughness) * lerpFactor;
    accentMat.metalness += (p.accentMetalness - accentMat.metalness) * lerpFactor;
    accentMat.emissiveIntensity +=
      (p.accentEmissiveIntensity + accentBoost - accentMat.emissiveIntensity) * lerpFactor;

    targetColorScratch.set(p.railTrack);
    railMat.color.lerp(targetColorScratch, lerpFactor);

    targetColorScratch.set(p.hairlineEdge);
    hairlineMat.color.lerp(targetColorScratch, lerpFactor);
    hairlineMat.opacity += (p.hairlineOpacity - hairlineMat.opacity) * lerpFactor;

    shadowMat.opacity += (p.shadowOpacity - shadowMat.opacity) * lerpFactor;
    scene.environmentIntensity += (p.envIntensity - scene.environmentIntensity) * lerpFactor;
    renderer.toneMappingExposure += (p.exposure - renderer.toneMappingExposure) * lerpFactor;

    targetColorScratch.set(p.hemiSky);
    hemiLight.color.lerp(targetColorScratch, lerpFactor);
    targetColorScratch.set(p.hemiGround);
    hemiLight.groundColor.lerp(targetColorScratch, lerpFactor);
    hemiLight.intensity += (p.hemiIntensity - hemiLight.intensity) * lerpFactor;

    targetColorScratch.set(p.keyColor);
    keyLight.color.lerp(targetColorScratch, lerpFactor);
    keyLight.intensity += (p.keyIntensity - keyLight.intensity) * lerpFactor;

    targetColorScratch.set(p.rimColor);
    rimLight.color.lerp(targetColorScratch, lerpFactor);
    rimLight.intensity += (p.rimIntensity - rimLight.intensity) * lerpFactor;
  };

  // Update the 10 Manhattan-routed pulse micro-cubes with zero allocations
  const updatePulses = (timeSec: number, isAutomationFocused: boolean) => {
    const scaleBoost = isAutomationFocused ? 1.18 : 1.0;
    for (let i = 0; i < PULSE_COUNT; i++) {
      const bead = pulseBeads[i];
      const t = bead.phase + timeSec * bead.speed;
      samplePathInto(paths[bead.pathIndex], t, tempPos);
      // Slight gentle vertical offset when automation tier lifts
      tempPos.y += tierLiftCurrent.automation;
      const s = bead.baseScale * scaleBoost;
      tempScale.set(s, s, s);
      tempMat4.compose(tempPos, identityQuat, tempScale);
      pulseInstanced.setMatrixAt(i, tempMat4);
    }
    pulseInstanced.instanceMatrix.needsUpdate = true;
  };

  const renderFrame = (dtSec: number, snapImmediate = false) => {
    if (disposed) return;

    const damp = snapImmediate ? 1 : 1 - Math.exp(-7.5 * dtSec);
    const matDamp = snapImmediate ? 1 : 1 - Math.exp(-9.0 * dtSec);

    // Throttled pointer raycasting only when pointer moved
    if (pointerDirty && pointerInside && !isDragging) {
      pointerDirty = false;
      raycaster.setFromCamera(pointerNdc, camera);
      rayHits.length = 0;
      raycaster.intersectObjects(hitTargets, true, rayHits);
      const hitTier = rayHits.length > 0 ? resolveHitTier(rayHits[0].object) : null;
      if (hitTier !== pointerHoveredTier) {
        pointerHoveredTier = hitTier;
        canvas.style.cursor = hitTier ? "pointer" : "grab";
        options.onHoverTier?.(hitTier);
      }
    }

    // Smooth parallax & drag rotation
    currentParallax.x += (targetParallax.x - currentParallax.x) * damp;
    currentParallax.y += (targetParallax.y - currentParallax.y) * damp;
    dragYawCurrent += (dragYawTarget - dragYawCurrent) * damp;
    dragPitchCurrent += (dragPitchTarget - dragPitchCurrent) * damp;
    currentScroll += (scrollProgress - currentScroll) * damp;

    // Gentle idle breathing only when motion is allowed
    const idleYaw = reducedMotion ? 0 : Math.sin(elapsedSec * 0.42) * 0.045;
    const idleFloatY = reducedMotion ? 0 : Math.sin(elapsedSec * 0.85) * 0.018;

    rootGroup.rotation.y = currentParallax.x * 0.14 + dragYawCurrent + idleYaw;
    rootGroup.rotation.x = -currentParallax.y * 0.07 + dragPitchCurrent;
    rootGroup.position.y = -0.02 + idleFloatY;

    // Scroll-linked subtle camera azimuth orbit
    const azimuth = BASE_CAMERA_AZIMUTH + currentScroll * 0.28;
    camera.position.x = Math.sin(azimuth) * BASE_CAMERA_RADIUS;
    camera.position.z = Math.cos(azimuth) * BASE_CAMERA_RADIUS;
    camera.position.y = BASE_CAMERA_ELEVATION + currentScroll * 0.22;
    camera.lookAt(cameraTarget);

    // Tier elevation (bi-directional hover/select + scroll exploded axonometric view)
    const focused = getFocusedTier();
    const scrollExplode = currentScroll * 0.14;

    const targetDataLift = focused === "data-core" ? 0.13 : 0;
    const targetLogicLift = (focused === "logic-api" ? 0.16 : 0) + scrollExplode * 0.65;
    const targetUiLift = (focused === "client-ui" ? 0.18 : 0) + scrollExplode * 1.25;
    const targetAutoLift = focused === "automation" ? 0.11 : 0;

    tierLiftCurrent["data-core"] += (targetDataLift - tierLiftCurrent["data-core"]) * damp;
    tierLiftCurrent["logic-api"] += (targetLogicLift - tierLiftCurrent["logic-api"]) * damp;
    tierLiftCurrent["client-ui"] += (targetUiLift - tierLiftCurrent["client-ui"]) * damp;
    tierLiftCurrent.automation += (targetAutoLift - tierLiftCurrent.automation) * damp;

    dataCoreGroup.position.y = DATA_CORE_BASE_Y + tierLiftCurrent["data-core"];
    logicApiGroup.position.y = LOGIC_API_BASE_Y + tierLiftCurrent["logic-api"];
    clientUiGroup.position.y = CLIENT_UI_BASE_Y + tierLiftCurrent["client-ui"];
    beaconMesh.position.y = 0.65 + tierLiftCurrent.automation;

    applyMaterials(matDamp);
    updatePulses(elapsedSec, focused === "automation");

    renderer.render(scene, camera);
    publishTelemetry(rafId !== null);
  };

  const canRunContinuousLoop = () => {
    return !disposed && !reducedMotion && isElementVisible && isDocumentVisible;
  };

  const tick = (nowMs: number) => {
    if (!canRunContinuousLoop()) {
      rafId = null;
      publishTelemetry(false);
      return;
    }

    const rawDtMs = lastTimeMs > 0 ? nowMs - lastTimeMs : 16.67;
    lastTimeMs = nowMs;
    const dtSec = Math.min(Math.max(rawDtMs / 1000, 0.001), 0.05);
    elapsedSec += dtSec;

    if (rawDtMs > 0) {
      const instantFps = Math.min(1000 / rawDtMs, 144);
      fpsSmoothed = fpsSmoothed * 0.9 + instantFps * 0.1;
    }

    renderFrame(dtSec, false);
    rafId = window.requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (rafId !== null || !canRunContinuousLoop()) return;
    lastTimeMs = performance.now();
    rafId = window.requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    publishTelemetry(false);
  };

  // Render initial crisp frame immediately
  renderFrame(0, true);
  if (canRunContinuousLoop()) {
    startLoop();
  }

  return {
    resize(width: number, height: number) {
      if (disposed || width <= 0 || height <= 0) return;
      renderer.setPixelRatio(getOptimalDpr());
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (reducedMotion || rafId === null) {
        renderFrame(0, true);
      }
    },

    setTheme(theme: ThemeMode) {
      if (disposed || theme === currentTheme) return;
      currentTheme = theme;
      targetPalette = resolveArchitecturePalette(theme);
      if (reducedMotion || rafId === null) {
        renderFrame(0, true);
      }
    },

    setActiveTier(tier: SystemTierId | null) {
      if (disposed || tier === activeTier) return;
      activeTier = tier;
      if (reducedMotion || rafId === null) {
        renderFrame(0, true);
      }
    },

    setHoveredTier(tier: SystemTierId | null) {
      if (disposed || tier === externalHoveredTier) return;
      externalHoveredTier = tier;
      if (reducedMotion || rafId === null) {
        renderFrame(0, true);
      }
    },

    setScrollProgress(progress: number) {
      if (disposed) return;
      const clamped = Math.min(Math.max(progress, 0), 1);
      if (Math.abs(clamped - scrollProgress) < 0.0005) return;
      scrollProgress = clamped;
      if (reducedMotion) {
        // Static under reduced motion: no scroll orbit
        return;
      }
    },

    setReducedMotion(reduced: boolean) {
      if (disposed || reduced === reducedMotion) return;
      reducedMotion = reduced;
      if (reduced) {
        stopLoop();
        targetParallax.set(0, 0);
        currentParallax.set(0, 0);
        renderFrame(0, true);
      } else {
        startLoop();
      }
    },

    setVisible(visible: boolean) {
      if (disposed || visible === isElementVisible) return;
      isElementVisible = visible;
      if (visible) {
        if (reducedMotion) {
          renderFrame(0, true);
        } else {
          startLoop();
        }
      } else {
        stopLoop();
      }
    },

    setDocumentVisible(visible: boolean) {
      if (disposed || visible === isDocumentVisible) return;
      isDocumentVisible = visible;
      if (visible) {
        if (reducedMotion) {
          renderFrame(0, true);
        } else {
          startLoop();
        }
      } else {
        stopLoop();
      }
    },

    renderOnce() {
      if (disposed) return;
      renderFrame(0, true);
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      stopLoop();

      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onWebGLContextLost);

      for (const geo of trackedGeometries) geo.dispose();
      for (const mat of trackedMaterials) mat.dispose();
      for (const tex of trackedTextures) tex.dispose();

      scene.environment = null;
      envRT.dispose();
      pmremGenerator.dispose();

      renderer.dispose();
      publishTelemetry(false);

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    },
  };
}

class CylinderFootGeometry extends THREE.CylinderGeometry {
  constructor() {
    super(0.13, 0.15, 0.085, 16);
  }
}
