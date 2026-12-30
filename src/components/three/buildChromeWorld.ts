import * as THREE from "three";
import { createStudioEnvironments } from "./buildStudioEnv";
import type { ThemeMode, WorldTelemetry } from "./types";
import { getOptimalDpr } from "./webglCapabilities";

export interface ChromeWorldOptions {
  container: HTMLElement;
  theme: ThemeMode;
  scrollProgress: number;
  activeSection: string;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

export interface ChromeWorldController {
  setTheme: (theme: ThemeMode) => void;
  setScrollProgress: (progress: number) => void;
  setActiveSection: (section: string) => void;
  setReducedMotion: (reduced: boolean) => void;
  setDocumentVisible: (visible: boolean) => void;
  setPointerNdc: (x: number, y: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

interface PrismSeed {
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  scale: THREE.Vector3;
  orbitSpeed: number;
  bobSpeed: number;
  bobAmp: number;
  phase: number;
}

const DARK_BG = new THREE.Color("#060608");
const LIGHT_BG = new THREE.Color("#FAFAFA");
const DARK_CHROME_TINT = new THREE.Color("#F4F6FA");
const LIGHT_CHROME_TINT = new THREE.Color("#B8C0CC");
const DARK_OBSIDIAN_TINT = new THREE.Color("#14171F");
const LIGHT_OBSIDIAN_TINT = new THREE.Color("#363B47");
const DARK_GLASS_TINT = new THREE.Color("#181C26");
const LIGHT_GLASS_TINT = new THREE.Color("#D8DDE6");

/**
 * Deterministic PRNG so floating architectural prism layout is identical
 * across sessions and StrictMode re-mounts.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

export function createChromeWorld(options: ChromeWorldOptions): ChromeWorldController {
  const { container, onContextLost } = options;

  let currentTheme: ThemeMode = options.theme;
  let targetScroll = Math.min(Math.max(options.scrollProgress, 0), 1);
  let smoothedScroll = targetScroll;
  let currentSection = options.activeSection || "home";
  let isReducedMotion = options.reducedMotion;
  let isDocumentVisible = typeof document !== "undefined" ? !document.hidden : true;
  let isDisposed = false;

  const targetPointer = new THREE.Vector2(0, 0);
  const smoothedPointer = new THREE.Vector2(0, 0);

  // ── WebGL Renderer ──
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(getOptimalDpr());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = currentTheme === "dark" ? 1.18 : 1.04;

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  // ── Scene, Background, Fog & Studio Lightbox PMREM ──
  const scene = new THREE.Scene();
  const bgColor = (currentTheme === "dark" ? DARK_BG : LIGHT_BG).clone();
  scene.background = bgColor;

  const fog = new THREE.FogExp2(bgColor.getHex(), currentTheme === "dark" ? 0.052 : 0.042);
  scene.fog = fog;

  const envBundle = createStudioEnvironments(renderer);
  scene.environment = currentTheme === "dark" ? envBundle.darkEnv : envBundle.lightEnv;

  // ── Camera ──
  const initialW = Math.max(container.clientWidth || window.innerWidth, 1);
  const initialH = Math.max(container.clientHeight || window.innerHeight, 1);
  const camera = new THREE.PerspectiveCamera(40, initialW / initialH, 0.1, 60);
  renderer.setSize(initialW, initialH, false);

  // ── Scroll-Choreographed 3D CatmullRom Splines ──
  // 0.00–0.22 Hero: Dramatic right-framed close-up beside bold typography
  // 0.22–0.48 Solutions: Wide architectural orbital flyover of chrome rings & prisms
  // 0.48–0.78 Work/Devices: Calm pulled-back ambient framing so 3D Devices shine
  // 0.78–1.00 Credentials/Contact: Monumental low rear-rim silhouette
  const cameraPosCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-2.55, 0.22, 7.85), // 0.00 Hero start — entire sculpture + gyro rings framed cleanly in right 5 cols
      new THREE.Vector3(-1.85, 0.62, 6.95), // 0.18 Hero exit
      new THREE.Vector3(2.95, 2.85, 5.65), // 0.36 Solutions high orbital flyover
      new THREE.Vector3(2.15, 1.38, 8.05), // 0.52 Transition into Work
      new THREE.Vector3(0.55, 0.45, 9.75), // 0.68 Work / 3D Devices calm depth pullback
      new THREE.Vector3(-1.95, -0.35, 7.35), // 0.85 Credentials glide
      new THREE.Vector3(-2.55, -0.68, 6.35), // 1.00 Contact rear-rim silhouette
    ],
    false,
    "centripetal",
    0.5
  );

  const cameraLookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-2.22, 0.02, 0.0), // Keeps left 7 cols unobstructed for Hero headline & copy
      new THREE.Vector3(-1.35, 0.06, 0.0),
      new THREE.Vector3(0.24, -0.15, 0.0), // Sweeping architectural look-down
      new THREE.Vector3(0.12, -0.05, 0.0),
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.32, 0.06, 0.0),
      new THREE.Vector3(0.52, 0.12, 0.0),
    ],
    false,
    "centripetal",
    0.5
  );

  // ── Sculptural Lighting (High-Contrast Studio Key + Rim) ──
  const keyLight = new THREE.DirectionalLight("#FFFFFF", currentTheme === "dark" ? 2.4 : 1.9);
  keyLight.position.set(5.5, 6.5, 6.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#DCE8FF", currentTheme === "dark" ? 3.1 : 1.65);
  rimLight.position.set(-6.5, 2.2, -5.0);
  scene.add(rimLight);

  const underFill = new THREE.DirectionalLight("#94A3B8", currentTheme === "dark" ? 0.75 : 0.85);
  underFill.position.set(0.0, -5.0, 3.0);
  scene.add(underFill);

  // Track owned disposables cleanly
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];

  // ── Master Sculpture Group ──
  const sculptureRoot = new THREE.Group();
  scene.add(sculptureRoot);

  // 1. Liquid-Chrome Sculpted Organic Torus-Knot Core (with real-time GPU sinusoidal fluid morphing)
  const liquidUniforms = {
    uTime: { value: 0 },
    uMorphAmp: { value: 0.058 },
    uScroll: { value: targetScroll },
  };

  const liquidCoreGeo = new THREE.TorusKnotGeometry(1.32, 0.35, 220, 36, 2, 3);
  disposablesGeo.push(liquidCoreGeo);

  const liquidChromeMat = new THREE.MeshPhysicalMaterial({
    color: (currentTheme === "dark" ? DARK_CHROME_TINT : LIGHT_CHROME_TINT).clone(),
    metalness: 1.0,
    roughness: 0.052,
    clearcoat: 1.0,
    clearcoatRoughness: 0.028,
    envMapIntensity: currentTheme === "dark" ? 1.85 : 1.38,
  });

  liquidChromeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = liquidUniforms.uTime;
    shader.uniforms.uMorphAmp = liquidUniforms.uMorphAmp;
    shader.uniforms.uScroll = liquidUniforms.uScroll;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
      uniform float uTime;
      uniform float uMorphAmp;
      uniform float uScroll;

      float chromeWave(vec3 p, float t) {
        float w1 = sin(p.x * 2.5 + t * 1.15) * cos(p.y * 2.3 - t * 0.9);
        float w2 = sin(p.z * 3.2 + t * 1.45 + uScroll * 3.14159) * 0.45;
        return (w1 + w2) * uMorphAmp;
      }`
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>
      {
        float eps = 0.02;
        float c0 = chromeWave(position, uTime);
        float cx = chromeWave(position + vec3(eps, 0.0, 0.0), uTime);
        float cy = chromeWave(position + vec3(0.0, eps, 0.0), uTime);
        float cz = chromeWave(position + vec3(0.0, 0.0, eps), uTime);
        vec3 grad = vec3(cx - c0, cy - c0, cz - c0) / eps;
        objectNormal = normalize(objectNormal - grad * 0.55);
      }`
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      transformed += normalize(normal) * chromeWave(position, uTime);`
    );
  };
  liquidChromeMat.customProgramCacheKey = () => "obsidian-liquid-chrome-v1";
  disposablesMat.push(liquidChromeMat);

  const liquidCoreMesh = new THREE.Mesh(liquidCoreGeo, liquidChromeMat);
  sculptureRoot.add(liquidCoreMesh);

  // 2. Inner Obsidian Titanium Heart
  const innerCoreGeo = new THREE.IcosahedronGeometry(0.54, 3);
  disposablesGeo.push(innerCoreGeo);

  const obsidianTitaniumMat = new THREE.MeshPhysicalMaterial({
    color: (currentTheme === "dark" ? DARK_OBSIDIAN_TINT : LIGHT_OBSIDIAN_TINT).clone(),
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    envMapIntensity: currentTheme === "dark" ? 1.45 : 1.15,
  });
  disposablesMat.push(obsidianTitaniumMat);

  const innerCoreMesh = new THREE.Mesh(innerCoreGeo, obsidianTitaniumMat);
  sculptureRoot.add(innerCoreMesh);

  // 3. Precision-Machined Gyroscopic Orbital Rings
  const ringsRoot = new THREE.Group();
  sculptureRoot.add(ringsRoot);

  const brushedChromeMat = new THREE.MeshPhysicalMaterial({
    color: (currentTheme === "dark" ? new THREE.Color("#E2E8F0") : new THREE.Color("#8B93A3")).clone(),
    metalness: 1.0,
    roughness: 0.11,
    clearcoat: 0.75,
    clearcoatRoughness: 0.08,
    envMapIntensity: currentTheme === "dark" ? 1.65 : 1.25,
  });
  disposablesMat.push(brushedChromeMat);

  const smokedGlassMat = new THREE.MeshPhysicalMaterial({
    color: (currentTheme === "dark" ? DARK_GLASS_TINT : LIGHT_GLASS_TINT).clone(),
    metalness: 0.24,
    roughness: 0.07,
    transparent: true,
    opacity: currentTheme === "dark" ? 0.44 : 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: currentTheme === "dark" ? 1.7 : 1.2,
    depthWrite: false,
  });
  disposablesMat.push(smokedGlassMat);

  // Outer Gyro Ring + 48 Instanced Precision Tick Flutes
  const outerRingGroup = new THREE.Group();
  outerRingGroup.rotation.set(0.42, 0.25, 0.18);
  ringsRoot.add(outerRingGroup);

  const outerRingGeo = new THREE.TorusGeometry(2.58, 0.028, 18, 144);
  disposablesGeo.push(outerRingGeo);
  outerRingGroup.add(new THREE.Mesh(outerRingGeo, brushedChromeMat));

  const tickCount = 48;
  const tickGeo = new THREE.BoxGeometry(0.016, 0.11, 0.042);
  disposablesGeo.push(tickGeo);
  const tickInstanced = new THREE.InstancedMesh(tickGeo, brushedChromeMat, tickCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const angle = (i / tickCount) * Math.PI * 2;
    const isCardinal = i % 12 === 0;
    const r = 2.58;
    dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
    dummy.rotation.set(0, 0, angle + Math.PI / 2);
    dummy.scale.set(isCardinal ? 1.6 : 1.0, isCardinal ? 1.85 : 0.85, isCardinal ? 1.4 : 1.0);
    dummy.updateMatrix();
    tickInstanced.setMatrixAt(i, dummy.matrix);
  }
  tickInstanced.instanceMatrix.needsUpdate = true;
  outerRingGroup.add(tickInstanced);

  // Mid Smoked-Glass Gimbal Band with twin razor-sharp chrome rims
  const midRingGroup = new THREE.Group();
  midRingGroup.rotation.set(-0.56, 0.44, -0.32);
  ringsRoot.add(midRingGroup);

  const midGlassGeo = new THREE.TorusGeometry(2.14, 0.068, 18, 128);
  midGlassGeo.scale(1, 1, 0.28);
  disposablesGeo.push(midGlassGeo);
  midRingGroup.add(new THREE.Mesh(midGlassGeo, smokedGlassMat));

  const midRimOuterGeo = new THREE.TorusGeometry(2.21, 0.009, 10, 128);
  const midRimInnerGeo = new THREE.TorusGeometry(2.07, 0.009, 10, 128);
  disposablesGeo.push(midRimOuterGeo, midRimInnerGeo);
  midRingGroup.add(new THREE.Mesh(midRimOuterGeo, brushedChromeMat));
  midRingGroup.add(new THREE.Mesh(midRimInnerGeo, brushedChromeMat));

  // Inner Counter-Rotating Calibration Ring + 4 Caliper Lugs
  const innerRingGroup = new THREE.Group();
  innerRingGroup.rotation.set(0.88, -0.38, 0.55);
  ringsRoot.add(innerRingGroup);

  const innerRingGeo = new THREE.TorusGeometry(1.82, 0.018, 14, 112);
  disposablesGeo.push(innerRingGeo);
  innerRingGroup.add(new THREE.Mesh(innerRingGeo, obsidianTitaniumMat));

  const lugGeo = new THREE.BoxGeometry(0.14, 0.055, 0.075);
  disposablesGeo.push(lugGeo);
  const lugInstanced = new THREE.InstancedMesh(lugGeo, brushedChromeMat, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.82, Math.sin(a) * 1.82, 0);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lugInstanced.setMatrixAt(i, dummy.matrix);
  }
  lugInstanced.instanceMatrix.needsUpdate = true;
  innerRingGroup.add(lugInstanced);

  // 4. Instanced Floating Micro-Prisms with Depth Parallax (88 Obsidian/Chrome Monoliths)
  const prismCount = 88;
  const prismGeo = new THREE.OctahedronGeometry(0.11, 0);
  disposablesGeo.push(prismGeo);

  const prismMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#E4E8F0"),
    metalness: 1.0,
    roughness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    envMapIntensity: currentTheme === "dark" ? 1.55 : 1.15,
  });
  disposablesMat.push(prismMat);

  const prismField = new THREE.InstancedMesh(prismGeo, prismMat, prismCount);
  const rng = mulberry32(20260417);
  const prismSeeds: PrismSeed[] = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < prismCount; i++) {
    const theta = rng() * Math.PI * 2;
    const radius = 3.25 + rng() * 7.6;
    const ySpread = (rng() - 0.5) * 6.8;
    const zOffset = (rng() - 0.5) * 5.2 - 0.6;

    const basePos = new THREE.Vector3(
      Math.cos(theta) * radius,
      ySpread,
      Math.sin(theta) * radius * 0.72 + zOffset
    );
    const baseRot = new THREE.Euler(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    const s = 0.48 + rng() * 1.15;
    const elongation = 1.4 + rng() * 2.2;
    const scale = new THREE.Vector3(s * 0.42, s * elongation, s * 0.42);

    prismSeeds.push({
      basePos,
      baseRot,
      scale,
      orbitSpeed: (rng() - 0.5) * 0.12,
      bobSpeed: 0.45 + rng() * 0.75,
      bobAmp: 0.08 + rng() * 0.18,
      phase: rng() * Math.PI * 2,
    });

    const shade = 0.42 + rng() * 0.58;
    tmpColor.setRGB(shade, shade * 1.01, shade * 1.04);
    prismField.setColorAt(i, tmpColor);
  }
  if (prismField.instanceColor) {
    prismField.instanceColor.needsUpdate = true;
  }
  scene.add(prismField);

  // 5. Subtle Architectural Horizon Coordinate Ring below sculpture
  const horizonGeo = new THREE.TorusGeometry(4.9, 0.009, 8, 128);
  horizonGeo.rotateX(Math.PI / 2);
  disposablesGeo.push(horizonGeo);
  const horizonMat = new THREE.MeshBasicMaterial({
    color: currentTheme === "dark" ? "#3F4554" : "#B4BAC6",
    transparent: true,
    opacity: currentTheme === "dark" ? 0.34 : 0.28,
  });
  disposablesMat.push(horizonMat);
  const horizonRing = new THREE.Mesh(horizonGeo, horizonMat);
  horizonRing.position.y = -2.95;
  scene.add(horizonRing);

  // ── Scratch Vectors (zero per-frame heap allocations) ──
  const camPosScratch = new THREE.Vector3();
  const camLookScratch = new THREE.Vector3();
  const targetBgScratch = new THREE.Color();
  const targetChromeScratch = new THREE.Color();
  const targetObsidianScratch = new THREE.Color();
  const targetGlassScratch = new THREE.Color();
  const targetBrushedScratch = new THREE.Color();

  // ── Telemetry & Animation Loop State ──
  let rafId = 0;
  let isRendering = false;
  let lastFrameMs = 0;
  let elapsedSeconds = 0;
  let fpsSmoothed = 60;
  let lastMetricsMs = 0;

  const publishTelemetry = (renderingNow: boolean) => {
    if (typeof window === "undefined") return;
    const worldMetrics: WorldTelemetry = {
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      dpr: renderer.getPixelRatio(),
      isRendering: renderingNow,
      fpsEstimate: renderingNow ? Math.round(fpsSmoothed) : 0,
      scrollProgress: Number(smoothedScroll.toFixed(3)),
      activeSection: currentSection,
      theme: currentTheme,
    };
    window.__PORTFOLIO_3D_METRICS__ = {
      ...window.__PORTFOLIO_3D_METRICS__,
      world: worldMetrics,
    };
  };

  const updatePrisms = (t: number) => {
    for (let i = 0; i < prismCount; i++) {
      const seed = prismSeeds[i];
      const angle = t * seed.orbitSpeed;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const x = seed.basePos.x * cosA - seed.basePos.z * sinA;
      const z = seed.basePos.x * sinA + seed.basePos.z * cosA;
      const y = seed.basePos.y + Math.sin(t * seed.bobSpeed + seed.phase) * seed.bobAmp;

      dummy.position.set(x, y, z);
      dummy.rotation.set(
        seed.baseRot.x + t * 0.14 * (i % 2 === 0 ? 1 : -1),
        seed.baseRot.y + t * 0.18,
        seed.baseRot.z
      );
      dummy.scale.copy(seed.scale);
      dummy.updateMatrix();
      prismField.setMatrixAt(i, dummy.matrix);
    }
    prismField.instanceMatrix.needsUpdate = true;
  };

  const renderSingleFrame = (dt: number, snap = false) => {
    if (isDisposed) return;

    const lerpRate = snap ? 1 : Math.min(1, dt * 5.2);
    const themeLerp = snap ? 1 : Math.min(1, dt * 6.5);

    smoothedScroll += (targetScroll - smoothedScroll) * (snap ? 1 : Math.min(1, dt * 6.2));
    smoothedPointer.lerp(targetPointer, snap ? 1 : Math.min(1, dt * 4.2));

    if (!isReducedMotion) {
      elapsedSeconds += dt;
    }

    // Smooth ambient presence dim during Work/3D Devices section (0.48 – 0.78)
    // plus gentle specular softening on narrow portrait mobile Hero so typography stays crisp
    const enterWorkDim = smoothstep(0.42, 0.56, smoothedScroll);
    const exitWorkDim = 1 - smoothstep(0.74, 0.88, smoothedScroll);
    const workDimFactor = enterWorkDim * exitWorkDim;
    const aspect = camera.aspect;
    const mobileFactor = aspect < 0.9 ? smoothstep(0.9, 0.45, aspect) : 0;
    const heroMobileSoften = mobileFactor * (1 - smoothstep(0.18, 0.34, smoothedScroll)) * 0.42;
    const dimFactor = Math.min(1, Math.max(workDimFactor, heroMobileSoften));

    // Theme color & studio atmosphere interpolation
    const isDark = currentTheme === "dark";
    targetBgScratch.copy(isDark ? DARK_BG : LIGHT_BG);
    bgColor.lerp(targetBgScratch, themeLerp);
    fog.color.copy(bgColor);

    const baseFogDensity = isDark ? 0.052 : 0.04;
    const targetFogDensity = baseFogDensity + dimFactor * 0.024;
    fog.density += (targetFogDensity - fog.density) * themeLerp;

    const targetExposure = (isDark ? 1.18 : 1.04) * (1 - dimFactor * 0.18);
    renderer.toneMappingExposure += (targetExposure - renderer.toneMappingExposure) * themeLerp;

    targetChromeScratch.copy(isDark ? DARK_CHROME_TINT : LIGHT_CHROME_TINT);
    liquidChromeMat.color.lerp(targetChromeScratch, themeLerp);
    liquidChromeMat.envMapIntensity =
      (isDark ? 1.88 : 1.38) * (1 - dimFactor * 0.38);

    targetObsidianScratch.copy(isDark ? DARK_OBSIDIAN_TINT : LIGHT_OBSIDIAN_TINT);
    obsidianTitaniumMat.color.lerp(targetObsidianScratch, themeLerp);

    targetBrushedScratch.set(isDark ? "#E2E8F0" : "#8B93A3");
    brushedChromeMat.color.lerp(targetBrushedScratch, themeLerp);
    brushedChromeMat.envMapIntensity =
      (isDark ? 1.65 : 1.24) * (1 - dimFactor * 0.36);

    targetGlassScratch.copy(isDark ? DARK_GLASS_TINT : LIGHT_GLASS_TINT);
    smokedGlassMat.color.lerp(targetGlassScratch, themeLerp);
    smokedGlassMat.opacity = (isDark ? 0.44 : 0.3) * (1 - dimFactor * 0.44);

    prismMat.envMapIntensity = (isDark ? 1.55 : 1.15) * (1 - dimFactor * 0.36);
    horizonMat.color.set(isDark ? "#3F4554" : "#B4BAC6");
    horizonMat.opacity = (isDark ? 0.32 : 0.24) * (1 - dimFactor * 0.45);

    keyLight.intensity = (isDark ? 2.4 : 1.9) * (1 - dimFactor * 0.28);
    rimLight.intensity = (isDark ? 3.1 : 1.65) * (1 - dimFactor * 0.24);

    // Update GPU morph uniforms
    liquidUniforms.uTime.value = elapsedSeconds;
    liquidUniforms.uScroll.value = smoothedScroll;
    liquidUniforms.uMorphAmp.value = isReducedMotion ? 0.0 : 0.058;

    // Choreographed sculpture & gyroscopic ring rotation
    const scrollAngle = smoothedScroll * Math.PI * 1.45;
    liquidCoreMesh.rotation.set(
      elapsedSeconds * 0.14 + smoothedPointer.y * 0.24,
      elapsedSeconds * 0.22 + scrollAngle + smoothedPointer.x * 0.35,
      elapsedSeconds * 0.07
    );

    innerCoreMesh.rotation.set(
      -elapsedSeconds * 0.28,
      -elapsedSeconds * 0.36 + scrollAngle * 0.5,
      elapsedSeconds * 0.16
    );

    outerRingGroup.rotation.set(
      0.42 + Math.sin(elapsedSeconds * 0.22) * 0.14 + smoothedScroll * 0.85,
      0.25 + elapsedSeconds * 0.12 - smoothedPointer.x * 0.22,
      0.18 + elapsedSeconds * 0.08
    );

    midRingGroup.rotation.set(
      -0.56 + elapsedSeconds * 0.1 + smoothedPointer.y * 0.18,
      0.44 - elapsedSeconds * 0.18 + smoothedScroll * 1.2,
      -0.32 - elapsedSeconds * 0.09
    );

    innerRingGroup.rotation.set(
      0.88 - elapsedSeconds * 0.21,
      -0.38 + elapsedSeconds * 0.25,
      0.55 + smoothedScroll * 1.6
    );

    // Subtle vertical breathing on master sculpture
    sculptureRoot.position.y = Math.sin(elapsedSeconds * 0.65) * (isReducedMotion ? 0 : 0.08);
    const scaleSubtle = 1 - workDimFactor * 0.12;
    sculptureRoot.scale.setScalar(scaleSubtle);

    updatePrisms(elapsedSeconds);

    // Evaluate scroll-choreographed CatmullRom spline camera
    const u = Math.min(Math.max(smoothedScroll, 0), 1);
    cameraPosCurve.getPointAt(u, camPosScratch);
    cameraLookCurve.getPointAt(u, camLookScratch);

    // Responsive mobile adjustment: step back cleanly & drop sculpture into lower third below mobile Hero copy
    if (mobileFactor > 0) {
      const heroPhase = 1 - smoothstep(0.18, 0.38, smoothedScroll);
      camPosScratch.x *= 1 - mobileFactor * 0.9;
      camLookScratch.x *= 1 - mobileFactor * 0.95;
      camPosScratch.z += mobileFactor * 3.45;
      camPosScratch.y += mobileFactor * (0.45 + heroPhase * 0.45);
      camLookScratch.y += mobileFactor * heroPhase * 1.45;
    }

    // Add silky mouse parallax offset
    const parallaxScale = isReducedMotion ? 0 : 0.42;
    camPosScratch.x += smoothedPointer.x * parallaxScale;
    camPosScratch.y += smoothedPointer.y * (parallaxScale * 0.72);

    camera.position.lerp(camPosScratch, lerpRate);
    camera.lookAt(camLookScratch);

    renderer.render(scene, camera);

    const now = performance.now();
    if (snap || now - lastMetricsMs > 280) {
      lastMetricsMs = now;
      publishTelemetry(isRendering);
    }
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (isRendering) {
      isRendering = false;
      publishTelemetry(false);
    }
  };

  const tick = (nowMs: number) => {
    if (isDisposed || !isDocumentVisible || isReducedMotion) {
      stopLoop();
      return;
    }

    const rawDt = lastFrameMs > 0 ? (nowMs - lastFrameMs) / 1000 : 1 / 60;
    lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const instantFps = 1 / Math.max(rawDt, 0.001);
    fpsSmoothed = fpsSmoothed * 0.9 + Math.min(instantFps, 120) * 0.1;

    renderSingleFrame(dt, false);
    rafId = window.requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (isDisposed || !isDocumentVisible) return;
    if (isReducedMotion) {
      stopLoop();
      renderSingleFrame(0, true);
      return;
    }
    if (rafId !== 0) return;
    isRendering = true;
    lastFrameMs = performance.now();
    rafId = window.requestAnimationFrame(tick);
  };

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    stopLoop();
    onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", handleContextLost, false);

  // Initial synchronous frame so zero blank flash occurs
  renderSingleFrame(0, true);
  startLoop();

  return {
    setTheme(nextTheme: ThemeMode) {
      if (currentTheme === nextTheme) return;
      currentTheme = nextTheme;
      scene.environment = currentTheme === "dark" ? envBundle.darkEnv : envBundle.lightEnv;
      if (isReducedMotion) {
        renderSingleFrame(0, true);
      }
    },

    setScrollProgress(progress: number) {
      targetScroll = Math.min(Math.max(progress, 0), 1);
      if (isReducedMotion) {
        renderSingleFrame(0, true);
      }
    },

    setActiveSection(section: string) {
      currentSection = section || "home";
    },

    setReducedMotion(reduced: boolean) {
      isReducedMotion = reduced;
      if (reduced) {
        stopLoop();
        renderSingleFrame(0, true);
      } else {
        startLoop();
      }
    },

    setDocumentVisible(visible: boolean) {
      isDocumentVisible = visible;
      if (!visible) {
        stopLoop();
      } else {
        startLoop();
      }
    },

    setPointerNdc(x: number, y: number) {
      targetPointer.set(
        Math.min(Math.max(x, -1), 1),
        Math.min(Math.max(y, -1), 1)
      );
    },

    resize(width: number, height: number) {
      if (isDisposed || width <= 0 || height <= 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getOptimalDpr());
      renderer.setSize(width, height, false);
      if (isReducedMotion) {
        renderSingleFrame(0, true);
      }
    },

    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      stopLoop();
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);

      for (const geo of disposablesGeo) geo.dispose();
      for (const mat of disposablesMat) mat.dispose();
      envBundle.dispose();
      renderer.dispose();

      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
