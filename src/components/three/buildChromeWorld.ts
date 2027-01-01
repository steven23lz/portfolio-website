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

interface ShardSeed {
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
const DARK_PORTRAIT_TINT = new THREE.Color("#ADA69F");
const LIGHT_PORTRAIT_TINT = new THREE.Color("#BCB5AE");
const DARK_MEDALLION_DISC = new THREE.Color("#141923");
const LIGHT_MEDALLION_DISC = new THREE.Color("#D5DCE6");
const DARK_TITANIUM_COLOR = new THREE.Color("#D8E0EB");
const LIGHT_TITANIUM_COLOR = new THREE.Color("#7E899B");
const DARK_TITANIUM_DIM = new THREE.Color("#151820");
const LIGHT_TITANIUM_DIM = new THREE.Color("#E6EAF0");
const DARK_SILVER_COLOR = new THREE.Color("#F1F5F9");
const LIGHT_SILVER_COLOR = new THREE.Color("#9AA5B8");
const DARK_SILVER_DIM = new THREE.Color("#191E28");
const LIGHT_SILVER_DIM = new THREE.Color("#E4E9F0");
const DARK_RIM_SILVER = new THREE.Color("#F8FAFC");
const DARK_RIM_ICE = new THREE.Color("#BAE6FD");
const LIGHT_RIM_SILVER = new THREE.Color("#FFFFFF");
const LIGHT_RIM_ICE = new THREE.Color("#94A3B8");
const DARK_LENS_COLOR = new THREE.Color("#EBF4FF");
const LIGHT_LENS_COLOR = new THREE.Color("#CBD5E1");
const DARK_GRID_COLOR = new THREE.Color("#CBD5E1");
const LIGHT_GRID_COLOR = new THREE.Color("#475569");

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

/**
 * Generates a soft monochrome radial volumetric studio spotlight halo texture
 * (pure cool silver/white atmospheric falloff, zero neon purple/pink).
 */
function createStudioHaloTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
    grad.addColorStop(0.0, "rgba(244, 249, 255, 0.56)");
    grad.addColorStop(0.22, "rgba(206, 224, 245, 0.28)");
    grad.addColorStop(0.5, "rgba(148, 168, 194, 0.095)");
    grad.addColorStop(0.78, "rgba(100, 118, 145, 0.024)");
    grad.addColorStop(1.0, "rgba(6, 6, 8, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle concentric brushed-metal radial studio backplate texture
 * for the titanium medallion disc seated behind Steven's 3D sculpted portrait.
 */
function createMedallionBackplateTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy * 0.92, size * 0.04, cx, cy, size * 0.5);
    grad.addColorStop(0.0, "#F4F7FC");
    grad.addColorStop(0.42, "#C8D2E0");
    grad.addColorStop(0.76, "#7A8699");
    grad.addColorStop(1.0, "#434C5C");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Ultra-fine machined concentric lathe grooves
    ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
    ctx.lineWidth = 1;
    for (let r = 18; r < size * 0.49; r += 6) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a subtle receding 3D architectural studio floor grid with custom GLSL
 * anti-aliased grid lines + radial coordinate rings fading cleanly to zero.
 */
function createPerspectiveFloorGrid(theme: ThemeMode): {
  mesh: THREE.Mesh;
  geo: THREE.PlaneGeometry;
  mat: THREE.ShaderMaterial;
  uniforms: {
    uColor: { value: THREE.Color };
    uOpacity: { value: number };
    uTime: { value: number };
  };
} {
  const geo = new THREE.PlaneGeometry(30, 30, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uColor: { value: (theme === "dark" ? DARK_GRID_COLOR : LIGHT_GRID_COLOR).clone() },
    uOpacity: { value: theme === "dark" ? 0.26 : 0.16 },
    uTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vPlanePos;
      void main() {
        vPlanePos = position.xz;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vPlanePos;

      float gridLine(vec2 coord, float stepSize, float thickness) {
        vec2 p = coord / stepSize;
        vec2 grid = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.0005));
        float line = min(grid.x, grid.y);
        return 1.0 - smoothstep(thickness * 0.5, thickness * 1.45, line);
      }

      void main() {
        float dist = length(vPlanePos);
        float radialFade = 1.0 - smoothstep(2.4, 13.8, dist);
        if (radialFade <= 0.001) discard;

        float minor = gridLine(vPlanePos, 0.75, 0.85) * 0.36;
        float major = gridLine(vPlanePos, 3.0, 1.15) * 0.72;

        // Concentric studio calibration arcs around the sculpture axis
        float ringCoord = dist / 2.2;
        float ringDist = abs(fract(ringCoord - 0.5) - 0.5) / max(fwidth(ringCoord), 0.001);
        float rings = (1.0 - smoothstep(0.6, 1.6, ringDist)) * 0.42 * (1.0 - smoothstep(4.5, 9.5, dist));

        // Subtle central studio floor plinth glow directly under the sculpture
        float centerSheen = exp(-dist * dist * 0.14) * 0.22;

        float alpha = (max(max(minor, major), rings) + centerSheen) * radialFade * uOpacity;
        if (alpha <= 0.002) discard;

        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.65));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -2.62, 0);
  return { mesh, geo, mat, uniforms };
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

  // Tactile pointer parallax + spring-damped 3D portrait gaze physics
  const targetPointer = new THREE.Vector2(0, 0);
  const smoothedPointer = new THREE.Vector2(0, 0);
  let hasLastPointer = false;
  let lastPointerNdcX = 0;
  let lastPointerNdcY = 0;
  let spinImpulseX = 0;
  let spinImpulseY = 0;
  let spinAngleX = 0;
  let spinAngleY = 0;
  let gazeYaw = 0;
  let gazePitch = 0;
  let gazeYawVel = 0;
  let gazePitchVel = 0;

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
  renderer.toneMappingExposure = currentTheme === "dark" ? 1.24 : 1.06;

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  // ── Scene, Background, Fog & Luminous Studio Cyclorama PMREM ──
  const scene = new THREE.Scene();
  const bgColor = (currentTheme === "dark" ? DARK_BG : LIGHT_BG).clone();
  scene.background = bgColor;

  const fog = new THREE.FogExp2(bgColor.getHex(), currentTheme === "dark" ? 0.036 : 0.034);
  scene.fog = fog;

  const envBundle = createStudioEnvironments(renderer);
  scene.environment = currentTheme === "dark" ? envBundle.darkEnv : envBundle.lightEnv;

  // ── Camera ──
  const initialW = Math.max(container.clientWidth || window.innerWidth, 1);
  const initialH = Math.max(container.clientHeight || window.innerHeight, 1);
  const camera = new THREE.PerspectiveCamera(40, initialW / initialH, 0.1, 70);
  renderer.setSize(initialW, initialH, false);

  // ── Scroll-Choreographed 3D CatmullRom Splines ──
  // Preserves verified right-5-column Hero framing from #46 (zero overlap with left Hero text)
  const cameraPosCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-2.55, 0.22, 7.85), // 0.00 Hero start — entire Liquid-Mercury core + gyro rings framed cleanly in right 5 cols
      new THREE.Vector3(-1.85, 0.62, 6.95), // 0.18 Hero exit
      new THREE.Vector3(2.95, 2.85, 5.65), // 0.36 Solutions high orbital flyover
      new THREE.Vector3(2.15, 1.38, 8.05), // 0.52 Transition into Work
      new THREE.Vector3(0.55, 0.45, 9.75), // 0.68 Work / 3D Devices calm depth pullback
      new THREE.Vector3(-1.95, -0.35, 9.45), // 0.85 Credentials calm deep ambient glide
      new THREE.Vector3(-2.55, -0.68, 8.95), // 1.00 Contact calm rear-rim silhouette
    ],
    false,
    "centripetal",
    0.5
  );

  const cameraLookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-2.22, 0.02, 0.0), // Keeps left 7 cols unobstructed for Hero headline & copy
      new THREE.Vector3(-1.35, 0.06, 0.0),
      new THREE.Vector3(0.24, -0.15, 0.0),
      new THREE.Vector3(0.12, -0.05, 0.0),
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.32, 0.06, 0.0),
      new THREE.Vector3(0.52, 0.12, 0.0),
    ],
    false,
    "centripetal",
    0.5
  );

  // ── High-Contrast Architectural Studio Lighting ──
  const keyLight = new THREE.DirectionalLight("#FFFFFF", currentTheme === "dark" ? 2.8 : 2.1);
  keyLight.position.set(5.5, 6.8, 6.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#DCEEFF", currentTheme === "dark" ? 3.8 : 1.9);
  rimLight.position.set(-6.5, 3.0, -5.0);
  scene.add(rimLight);

  const sideFill = new THREE.DirectionalLight("#E2E8F0", currentTheme === "dark" ? 1.55 : 1.15);
  sideFill.position.set(-4.5, -1.5, 5.5);
  scene.add(sideFill);

  const hemiLight = new THREE.HemisphereLight(
    "#EEF4FF",
    "#334155",
    currentTheme === "dark" ? 0.72 : 0.85
  );
  scene.add(hemiLight);

  // Track owned disposables cleanly
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  // ── Master Sculpture Group ──
  const sculptureRoot = new THREE.Group();
  scene.add(sculptureRoot);

  // ── 0. Volumetric-Style Studio Spotlight Halo Behind Sculpture (Silver/Cool-White) ──
  const haloTex = createStudioHaloTexture();
  disposablesTex.push(haloTex);
  const haloGeo = new THREE.PlaneGeometry(7.6, 7.6);
  disposablesGeo.push(haloGeo);
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: currentTheme === "dark" ? 0.78 : 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  disposablesMat.push(haloMat);
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.set(0, 0.05, -2.4);
  scene.add(haloMesh);

  // ── 1. Steven's True 3D Depth-Sculpted Portrait Relief + Brushed-Titanium Halo Medallion ──
  const portraitGroup = new THREE.Group();
  sculptureRoot.add(portraitGroup);

  const portraitLoader = new THREE.TextureLoader();
  const onPortraitTexLoaded = () => {
    if (!isDisposed && (isReducedMotion || rafId === 0)) {
      renderSingleFrame(0, true);
    }
  };

  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const portraitColorTex = portraitLoader.load(
    "/assets/steven-portrait-color.png",
    onPortraitTexLoaded
  );
  portraitColorTex.colorSpace = THREE.SRGBColorSpace;
  portraitColorTex.anisotropy = maxAniso;
  portraitColorTex.minFilter = THREE.LinearMipmapLinearFilter;
  portraitColorTex.magFilter = THREE.LinearFilter;
  portraitColorTex.wrapS = THREE.ClampToEdgeWrapping;
  portraitColorTex.wrapT = THREE.ClampToEdgeWrapping;
  disposablesTex.push(portraitColorTex);

  const portraitDepthTex = portraitLoader.load(
    "/assets/steven-portrait-depth.png",
    onPortraitTexLoaded
  );
  portraitDepthTex.colorSpace = THREE.NoColorSpace;
  portraitDepthTex.minFilter = THREE.LinearFilter;
  portraitDepthTex.magFilter = THREE.LinearFilter;
  portraitDepthTex.wrapS = THREE.ClampToEdgeWrapping;
  portraitDepthTex.wrapT = THREE.ClampToEdgeWrapping;
  disposablesTex.push(portraitDepthTex);

  const PORTRAIT_PLANE_SIZE = 2.85;
  const PORTRAIT_DISP_SCALE = 0.36;
  const PORTRAIT_DISP_BIAS = -0.10;

  const portraitUniforms = {
    uFresnelStrength: { value: currentTheme === "dark" ? 0.30 : 0.12 },
    uRimSilverColor: {
      value: (currentTheme === "dark" ? DARK_RIM_SILVER : LIGHT_RIM_SILVER).clone(),
    },
    uRimIceColor: {
      value: (currentTheme === "dark" ? DARK_RIM_ICE : LIGHT_RIM_ICE).clone(),
    },
    uPortraitDim: { value: 0.0 },
    uPortraitKeyFill: { value: currentTheme === "dark" ? 0.03 : 0.02 },
  };

  const portraitGeo = new THREE.PlaneGeometry(PORTRAIT_PLANE_SIZE, PORTRAIT_PLANE_SIZE, 128, 128);
  disposablesGeo.push(portraitGeo);

  const portraitMat = new THREE.MeshStandardMaterial({
    color: (currentTheme === "dark" ? DARK_PORTRAIT_TINT : LIGHT_PORTRAIT_TINT).clone(),
    map: portraitColorTex,
    displacementMap: portraitDepthTex,
    displacementScale: PORTRAIT_DISP_SCALE,
    displacementBias: PORTRAIT_DISP_BIAS,
    roughness: 0.84,
    metalness: 0.0,
    envMapIntensity: currentTheme === "dark" ? 0.08 : 0.06,
    transparent: true,
    opacity: 1.0,
    alphaTest: 0.03,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  portraitMat.onBeforeCompile = (shader) => {
    shader.uniforms.uFresnelStrength = portraitUniforms.uFresnelStrength;
    shader.uniforms.uRimSilverColor = portraitUniforms.uRimSilverColor;
    shader.uniforms.uRimIceColor = portraitUniforms.uRimIceColor;
    shader.uniforms.uPortraitDim = portraitUniforms.uPortraitDim;
    shader.uniforms.uPortraitKeyFill = portraitUniforms.uPortraitKeyFill;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
      varying float vPortraitDepth;
      varying vec2 vPortraitUv;`
    );

    // Derive true 3D surface normals directly from the smooth depth map gradient so studio lighting
    // and silver-ice Fresnel rim highlights physically sculpt Steven's nose, cheeks, hair & shoulders,
    // while keeping vertex displacement strictly along +Z so facial UV alignment never pinches sideways!
    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>
      vPortraitUv = uv;
      #ifdef USE_DISPLACEMENTMAP
      {
        float texel = 1.0 / 256.0;
        float hC = texture2D(displacementMap, vDisplacementMapUv).x;
        float hL = texture2D(displacementMap, clamp(vDisplacementMapUv - vec2(texel, 0.0), 0.0, 1.0)).x;
        float hR = texture2D(displacementMap, clamp(vDisplacementMapUv + vec2(texel, 0.0), 0.0, 1.0)).x;
        float hD = texture2D(displacementMap, clamp(vDisplacementMapUv - vec2(0.0, texel), 0.0, 1.0)).x;
        float hU = texture2D(displacementMap, clamp(vDisplacementMapUv + vec2(0.0, texel), 0.0, 1.0)).x;
        float dx = (hR - hL) * displacementScale / (2.0 * texel * ${PORTRAIT_PLANE_SIZE.toFixed(2)});
        float dy = (hU - hD) * displacementScale / (2.0 * texel * ${PORTRAIT_PLANE_SIZE.toFixed(2)});
        objectNormal = normalize(vec3(-dx * 0.25, -dy * 0.25, 1.0));
        vPortraitDepth = hC;
      }
      #else
        vPortraitDepth = 0.0;
      #endif`
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <displacementmap_vertex>",
      `#ifdef USE_DISPLACEMENTMAP
        transformed.z += texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias;
      #endif`
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
      uniform float uFresnelStrength;
      uniform vec3 uRimSilverColor;
      uniform vec3 uRimIceColor;
      uniform float uPortraitDim;
      uniform float uPortraitKeyFill;
      varying float vPortraitDepth;
      varying vec2 vPortraitUv;`
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `{
        // Preserve natural studio-photo facial lighting without harsh double-shadow bands on nose/cheeks,
        // blending subtle 3D directional curvature with true photographic skin fidelity.
        vec3 studioTrueColor = diffuseColor.rgb * (0.90 + vPortraitDepth * 0.08);
        outgoingLight = mix(studioTrueColor, outgoingLight, 0.24);

        // Tight silver-ice Fresnel rim-light hugging ONLY Steven's outer 3D hair, cheek & shoulder silhouette
        float ndotv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        float geomFresnel = pow(1.0 - ndotv, 4.2);
        float edgeGlow = smoothstep(0.88, 0.22, diffuseColor.a) * 0.30;
        float rimFactor = clamp(geomFresnel + edgeGlow, 0.0, 1.0) * smoothstep(0.05, 0.30, diffuseColor.a);
        vec3 rimColor = mix(uRimIceColor, uRimSilverColor, smoothstep(0.30, 0.88, rimFactor));
        outgoingLight += rimColor * rimFactor * uFresnelStrength * (0.72 + vPortraitDepth * 0.34);

        // Deep ambient presence dim behind scrolled sections past Hero
        outgoingLight *= (1.0 - uPortraitDim * 0.84);
      }
      #include <opaque_fragment>`
    );
  };
  portraitMat.customProgramCacheKey = () => "v4-steven-3d-portrait-relief";
  disposablesMat.push(portraitMat);

  const portraitMesh = new THREE.Mesh(portraitGeo, portraitMat);
  portraitMesh.position.set(0, 0.04, 0.0);
  portraitMesh.renderOrder = 3;
  portraitGroup.add(portraitMesh);

  // ── 2. Architectural Precision Cage: Brushed-Titanium Halo Medallion + 3 Gyroscopic Rings ──
  const ringsRoot = new THREE.Group();
  sculptureRoot.add(ringsRoot);

  const brushedTitaniumMat = new THREE.MeshPhysicalMaterial({
    color: (currentTheme === "dark" ? DARK_TITANIUM_COLOR : LIGHT_TITANIUM_COLOR).clone(),
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: currentTheme === "dark" ? 1.85 : 1.35,
  });
  disposablesMat.push(brushedTitaniumMat);

  const mirrorSilverMat = new THREE.MeshPhysicalMaterial({
    color: (currentTheme === "dark" ? new THREE.Color("#F1F5F9") : new THREE.Color("#9AA5B8")).clone(),
    metalness: 0.98,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: currentTheme === "dark" ? 2.0 : 1.4,
  });
  disposablesMat.push(mirrorSilverMat);

  const dummy = new THREE.Object3D();

  // Sculpted Brushed-Titanium Halo Medallion Frame & Recessed Studio Backplate Disc (z = -0.35)
  const medallionGroup = new THREE.Group();
  medallionGroup.position.set(0, 0.0, -0.35);
  portraitGroup.add(medallionGroup);

  const medallionTex = createMedallionBackplateTexture();
  disposablesTex.push(medallionTex);

  const medallionDiscGeo = new THREE.CircleGeometry(1.36, 96);
  disposablesGeo.push(medallionDiscGeo);
  const medallionDiscMat = new THREE.MeshStandardMaterial({
    color: (currentTheme === "dark" ? DARK_MEDALLION_DISC : LIGHT_MEDALLION_DISC).clone(),
    map: medallionTex,
    metalness: 0.72,
    roughness: 0.34,
    envMapIntensity: currentTheme === "dark" ? 1.1 : 0.95,
    transparent: true,
    opacity: currentTheme === "dark" ? 0.86 : 0.82,
    side: THREE.DoubleSide,
  });
  disposablesMat.push(medallionDiscMat);
  const medallionDiscMesh = new THREE.Mesh(medallionDiscGeo, medallionDiscMat);
  medallionDiscMesh.position.z = -0.025;
  medallionDiscMesh.renderOrder = 1;
  medallionGroup.add(medallionDiscMesh);

  const medallionBezelGeo = new THREE.TorusGeometry(1.38, 0.036, 20, 128);
  medallionBezelGeo.scale(1, 1, 0.65);
  disposablesGeo.push(medallionBezelGeo);
  medallionGroup.add(new THREE.Mesh(medallionBezelGeo, brushedTitaniumMat));

  const medallionChamferGeo = new THREE.TorusGeometry(1.305, 0.011, 12, 128);
  disposablesGeo.push(medallionChamferGeo);
  const medallionChamferMesh = new THREE.Mesh(medallionChamferGeo, mirrorSilverMat);
  medallionChamferMesh.position.z = 0.018;
  medallionGroup.add(medallionChamferMesh);

  // 24 subtle precision index markers around the titanium medallion bezel
  const medallionTickCount = 24;
  const medallionTickGeo = new THREE.BoxGeometry(0.014, 0.068, 0.028);
  disposablesGeo.push(medallionTickGeo);
  const medallionTicks = new THREE.InstancedMesh(medallionTickGeo, mirrorSilverMat, medallionTickCount);
  for (let i = 0; i < medallionTickCount; i++) {
    const a = (i / medallionTickCount) * Math.PI * 2;
    const isCardinal = i % 6 === 0;
    dummy.position.set(Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0.02);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.scale.set(isCardinal ? 1.55 : 0.9, isCardinal ? 1.45 : 0.85, 1.0);
    dummy.updateMatrix();
    medallionTicks.setMatrixAt(i, dummy.matrix);
  }
  medallionTicks.instanceMatrix.needsUpdate = true;
  medallionGroup.add(medallionTicks);

  // Ring A — Outer Beveled Precision Ring + 60 Instanced Machined Radial Tick Marks
  const outerRingGroup = new THREE.Group();
  outerRingGroup.rotation.set(0.46, 0.24, 0.18);
  ringsRoot.add(outerRingGroup);

  const outerRingGeo = new THREE.TorusGeometry(2.44, 0.032, 20, 144);
  outerRingGeo.scale(1, 1, 0.65);
  disposablesGeo.push(outerRingGeo);
  outerRingGroup.add(new THREE.Mesh(outerRingGeo, brushedTitaniumMat));

  const outerHairlineGeo = new THREE.TorusGeometry(2.33, 0.008, 10, 128);
  disposablesGeo.push(outerHairlineGeo);
  outerRingGroup.add(new THREE.Mesh(outerHairlineGeo, mirrorSilverMat));

  const tickCount = 60;
  const tickGeo = new THREE.BoxGeometry(0.017, 0.115, 0.042);
  disposablesGeo.push(tickGeo);
  const tickInstanced = new THREE.InstancedMesh(tickGeo, mirrorSilverMat, tickCount);
  for (let i = 0; i < tickCount; i++) {
    const angle = (i / tickCount) * Math.PI * 2;
    const isCardinal = i % 15 === 0;
    const isMajor = i % 5 === 0;
    const r = 2.44;
    dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
    dummy.rotation.set(0, 0, angle + Math.PI / 2);
    dummy.scale.set(
      isCardinal ? 1.8 : isMajor ? 1.25 : 0.9,
      isCardinal ? 1.9 : isMajor ? 1.25 : 0.78,
      isCardinal ? 1.5 : 1.0
    );
    dummy.updateMatrix();
    tickInstanced.setMatrixAt(i, dummy.matrix);
  }
  tickInstanced.instanceMatrix.needsUpdate = true;
  outerRingGroup.add(tickInstanced);

  // Ring B — Mid Twin-Rail Architectural Gimbal + 8 Machined Cross-Struts
  const midRingGroup = new THREE.Group();
  midRingGroup.rotation.set(-0.54, 0.42, -0.28);
  ringsRoot.add(midRingGroup);

  const midRailOuterGeo = new THREE.TorusGeometry(2.08, 0.019, 14, 128);
  const midRailInnerGeo = new THREE.TorusGeometry(1.94, 0.014, 12, 128);
  disposablesGeo.push(midRailOuterGeo, midRailInnerGeo);
  midRingGroup.add(new THREE.Mesh(midRailOuterGeo, brushedTitaniumMat));
  midRingGroup.add(new THREE.Mesh(midRailInnerGeo, mirrorSilverMat));

  const strutCount = 8;
  const strutGeo = new THREE.BoxGeometry(0.024, 0.16, 0.052);
  disposablesGeo.push(strutGeo);
  const strutInstanced = new THREE.InstancedMesh(strutGeo, brushedTitaniumMat, strutCount);
  for (let i = 0; i < strutCount; i++) {
    const a = (i / strutCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 2.01, Math.sin(a) * 2.01, 0);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    strutInstanced.setMatrixAt(i, dummy.matrix);
  }
  strutInstanced.instanceMatrix.needsUpdate = true;
  midRingGroup.add(strutInstanced);

  // Ring C — Inner Counter-Rotating Calibration Ring + 4 Sculpted Caliper Lugs (r = 1.72, clears portrait cleanly)
  const innerRingGroup = new THREE.Group();
  innerRingGroup.rotation.set(0.24, -0.22, 0.36);
  ringsRoot.add(innerRingGroup);

  const innerRingGeo = new THREE.TorusGeometry(1.72, 0.021, 16, 112);
  disposablesGeo.push(innerRingGeo);
  innerRingGroup.add(new THREE.Mesh(innerRingGeo, brushedTitaniumMat));

  const lugGeo = new THREE.BoxGeometry(0.15, 0.056, 0.082);
  disposablesGeo.push(lugGeo);
  const lugInstanced = new THREE.InstancedMesh(lugGeo, mirrorSilverMat, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lugInstanced.setMatrixAt(i, dummy.matrix);
  }
  lugInstanced.instanceMatrix.needsUpdate = true;
  innerRingGroup.add(lugInstanced);

  // ── 3. Two Floating Refractive Crystal Prism Lenses (Fast, Transmission-Free Physical Glass) ──
  const crystalLensMat = new THREE.MeshPhysicalMaterial({
    color: (currentTheme === "dark" ? DARK_LENS_COLOR : LIGHT_LENS_COLOR).clone(),
    metalness: 0.14,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.72,
    iridescenceIOR: 1.44,
    iridescenceThicknessRange: [180, 380],
    transparent: true,
    opacity: currentTheme === "dark" ? 0.36 : 0.28,
    envMapIntensity: currentTheme === "dark" ? 2.2 : 1.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposablesMat.push(crystalLensMat);

  const buildCrystalLens = (radius: number): THREE.Group => {
    const lensGroup = new THREE.Group();

    // Faceted octagonal crystal optical lens disc
    const facetGeo = new THREE.CylinderGeometry(radius * 0.88, radius, 0.085, 8);
    facetGeo.rotateX(Math.PI / 2);
    disposablesGeo.push(facetGeo);
    lensGroup.add(new THREE.Mesh(facetGeo, crystalLensMat));

    // Machined mirror-chrome lens bezel ring
    const bezelGeo = new THREE.TorusGeometry(radius * 0.99, 0.018, 12, 8);
    bezelGeo.rotateZ(Math.PI / 8);
    disposablesGeo.push(bezelGeo);
    lensGroup.add(new THREE.Mesh(bezelGeo, mirrorSilverMat));

    // Subtle concentric optical reticle ring
    const reticleGeo = new THREE.TorusGeometry(radius * 0.54, 0.007, 8, 48);
    disposablesGeo.push(reticleGeo);
    lensGroup.add(new THREE.Mesh(reticleGeo, brushedTitaniumMat));

    return lensGroup;
  };

  const crystalLensA = buildCrystalLens(0.68);
  crystalLensA.position.set(1.78, 0.72, 1.08);
  crystalLensA.rotation.set(0.28, -0.58, 0.22);
  sculptureRoot.add(crystalLensA);

  const crystalLensB = buildCrystalLens(0.48);
  crystalLensB.position.set(-1.58, -1.32, 0.34);
  crystalLensB.rotation.set(-0.34, 0.62, -0.25);
  sculptureRoot.add(crystalLensB);

  // ── 4. Instanced Floating Micro-Prisms with Depth Parallax (56 Bright Silver Shards) ──
  const shardCount = 56;
  const shardGeo = new THREE.OctahedronGeometry(0.095, 0);
  disposablesGeo.push(shardGeo);

  const shardMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#E8EEF7"),
    metalness: 0.95,
    roughness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.05,
    envMapIntensity: currentTheme === "dark" ? 1.85 : 1.25,
  });
  disposablesMat.push(shardMat);

  const shardField = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const rng = mulberry32(20261231);
  const shardSeeds: ShardSeed[] = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < shardCount; i++) {
    const theta = rng() * Math.PI * 2;
    const radius = 3.35 + rng() * 6.8;
    const ySpread = (rng() - 0.5) * 6.2;
    const zOffset = (rng() - 0.5) * 4.8 - 0.5;

    const basePos = new THREE.Vector3(
      Math.cos(theta) * radius,
      ySpread,
      Math.sin(theta) * radius * 0.7 + zOffset
    );
    const baseRot = new THREE.Euler(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    const s = 0.44 + rng() * 0.95;
    const elongation = 1.5 + rng() * 2.1;
    const scale = new THREE.Vector3(s * 0.36, s * elongation, s * 0.36);

    shardSeeds.push({
      basePos,
      baseRot,
      scale,
      orbitSpeed: (rng() - 0.5) * 0.11,
      bobSpeed: 0.45 + rng() * 0.7,
      bobAmp: 0.08 + rng() * 0.16,
      phase: rng() * Math.PI * 2,
    });

    const shade = 0.68 + rng() * 0.32;
    tmpColor.setRGB(shade, shade * 1.01, Math.min(1, shade * 1.04));
    shardField.setColorAt(i, tmpColor);
  }
  if (shardField.instanceColor) {
    shardField.instanceColor.needsUpdate = true;
  }
  scene.add(shardField);

  // ── 5. Subtle Receding 3D Perspective Studio Floor Grid ──
  const floorGrid = createPerspectiveFloorGrid(currentTheme);
  disposablesGeo.push(floorGrid.geo);
  disposablesMat.push(floorGrid.mat);
  scene.add(floorGrid.mesh);

  // ── Scratch Vectors (zero per-frame heap allocations) ──
  const camPosScratch = new THREE.Vector3();
  const camLookScratch = new THREE.Vector3();
  const haloDirScratch = new THREE.Vector3();
  const targetBgScratch = new THREE.Color();
  const targetPortraitScratch = new THREE.Color();
  const targetMedallionScratch = new THREE.Color();
  const targetTitaniumScratch = new THREE.Color();
  const targetSilverScratch = new THREE.Color();
  const targetLensScratch = new THREE.Color();
  const targetGridScratch = new THREE.Color();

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

  const updateShards = (t: number) => {
    for (let i = 0; i < shardCount; i++) {
      const seed = shardSeeds[i];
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
      shardField.setMatrixAt(i, dummy.matrix);
    }
    shardField.instanceMatrix.needsUpdate = true;
  };

  const renderSingleFrame = (dt: number, snap = false) => {
    if (isDisposed) return;

    const lerpRate = snap ? 1 : Math.min(1, dt * 5.4);
    const themeLerp = snap ? 1 : Math.min(1, dt * 6.5);

    smoothedScroll += (targetScroll - smoothedScroll) * (snap ? 1 : Math.min(1, dt * 6.2));
    smoothedPointer.lerp(targetPointer, snap ? 1 : Math.min(1, dt * 4.5));

    if (!isReducedMotion) {
      elapsedSeconds += dt;

      // Spring-damped cursor velocity physics for orbital rings
      spinAngleY += spinImpulseY * dt * 2.0;
      spinAngleX += spinImpulseX * dt * 1.4;
      const velDecay = Math.pow(0.06, dt);
      spinImpulseX *= velDecay;
      spinImpulseY *= velDecay;
      // Gentle elastic spring-back on extra ring pitch angle
      spinAngleX *= Math.pow(0.45, dt);

      // Spring-damped 3D gaze parallax for Steven's sculpted portrait (±16° yaw, ±10° pitch)
      const MAX_YAW = THREE.MathUtils.degToRad(16);
      const MAX_PITCH = THREE.MathUtils.degToRad(10);
      const targetYaw = THREE.MathUtils.clamp(
        smoothedPointer.x * MAX_YAW + Math.sin(elapsedSeconds * 0.52) * 0.045,
        -MAX_YAW,
        MAX_YAW
      );
      const targetPitch = THREE.MathUtils.clamp(
        -smoothedPointer.y * MAX_PITCH + Math.cos(elapsedSeconds * 0.44) * 0.028,
        -MAX_PITCH,
        MAX_PITCH
      );

      const springK = 36.0;
      const springDamp = 9.2;
      gazeYawVel += ((targetYaw - gazeYaw) * springK - gazeYawVel * springDamp) * dt;
      gazePitchVel += ((targetPitch - gazePitch) * springK - gazePitchVel * springDamp) * dt;
      gazeYaw = THREE.MathUtils.clamp(gazeYaw + gazeYawVel * dt, -MAX_YAW, MAX_YAW);
      gazePitch = THREE.MathUtils.clamp(gazePitch + gazePitchVel * dt, -MAX_PITCH, MAX_PITCH);
    } else if (snap) {
      gazeYaw = 0;
      gazePitch = 0;
      gazeYawVel = 0;
      gazePitchVel = 0;
    }

    // Early, deep ambient presence dim across all scrolled sections past Hero (0.05..0.14)
    // so Steven's 3D portrait + gleaming titanium rings stay 100% vivid on Hero while receding
    // effortlessly behind Solutions, Work, Credentials, and Contact typography.
    const enterWorkDim = smoothstep(0.42, 0.56, smoothedScroll);
    const exitWorkDim = 1 - smoothstep(0.74, 0.88, smoothedScroll);
    const workDimFactor = enterWorkDim * exitWorkDim;
    const postHeroAmbientDim = smoothstep(0.05, 0.14, smoothedScroll) * 0.96;
    const aspect = camera.aspect;
    const mobileFactor = aspect < 0.9 ? smoothstep(0.9, 0.45, aspect) : 0;
    const heroMobileSoften = mobileFactor * (1 - smoothstep(0.18, 0.34, smoothedScroll)) * 0.34;
    const dimFactor = Math.min(1, Math.max(workDimFactor, postHeroAmbientDim, heroMobileSoften));

    // Theme color & studio atmosphere interpolation
    const isDark = currentTheme === "dark";
    targetBgScratch.copy(isDark ? DARK_BG : LIGHT_BG);
    bgColor.lerp(targetBgScratch, themeLerp);
    fog.color.copy(bgColor);

    const baseFogDensity = isDark ? 0.036 : 0.032;
    const targetFogDensity = baseFogDensity + dimFactor * (isDark ? 0.072 : 0.048);
    fog.density += (targetFogDensity - fog.density) * themeLerp;

    const targetExposure = (isDark ? 1.18 : 1.04) * (1 - dimFactor * (isDark ? 0.36 : 0.18));
    renderer.toneMappingExposure += (targetExposure - renderer.toneMappingExposure) * themeLerp;

    targetPortraitScratch.copy(isDark ? DARK_PORTRAIT_TINT : LIGHT_PORTRAIT_TINT);
    portraitMat.color.lerp(targetPortraitScratch, themeLerp);
    portraitMat.envMapIntensity =
      (isDark ? 0.10 : 0.08) * (1 - dimFactor * 0.82);
    // Fade portrait cleanly down to ~0.03 behind scrolled sections so Work/Solutions text has crisp contrast
    portraitMat.opacity = Math.max(0.03, 1 - dimFactor * 0.97);
    portraitMat.depthWrite = portraitMat.opacity > 0.25;

    portraitUniforms.uFresnelStrength.value =
      (isDark ? 0.30 : 0.12) * (1 - dimFactor * 0.92);
    portraitUniforms.uRimSilverColor.value.lerp(
      isDark ? DARK_RIM_SILVER : LIGHT_RIM_SILVER,
      themeLerp
    );
    portraitUniforms.uRimIceColor.value.lerp(isDark ? DARK_RIM_ICE : LIGHT_RIM_ICE, themeLerp);
    portraitUniforms.uPortraitDim.value = dimFactor;
    portraitUniforms.uPortraitKeyFill.value =
      (isDark ? 0.03 : 0.02) * (1 - dimFactor * 0.85);

    targetMedallionScratch.copy(isDark ? DARK_MEDALLION_DISC : LIGHT_MEDALLION_DISC);
    medallionDiscMat.color.lerp(targetMedallionScratch, themeLerp);
    medallionDiscMat.opacity = (isDark ? 0.86 : 0.82) * Math.max(0.04, 1 - dimFactor * 0.96);
    medallionDiscMat.envMapIntensity =
      (isDark ? 1.1 : 0.95) * (1 - dimFactor * 0.84);

    // Dim titanium & mirror-silver rings deeply toward obsidian/soft-white past Hero so rings never clash with scrolled copy
    targetTitaniumScratch
      .copy(isDark ? DARK_TITANIUM_COLOR : LIGHT_TITANIUM_COLOR)
      .lerp(isDark ? DARK_TITANIUM_DIM : LIGHT_TITANIUM_DIM, dimFactor * 0.9);
    brushedTitaniumMat.color.lerp(targetTitaniumScratch, themeLerp);
    brushedTitaniumMat.envMapIntensity =
      (isDark ? 1.85 : 1.35) * (1 - dimFactor * 0.84);

    targetSilverScratch
      .copy(isDark ? DARK_SILVER_COLOR : LIGHT_SILVER_COLOR)
      .lerp(isDark ? DARK_SILVER_DIM : LIGHT_SILVER_DIM, dimFactor * 0.9);
    mirrorSilverMat.color.lerp(targetSilverScratch, themeLerp);
    mirrorSilverMat.envMapIntensity =
      (isDark ? 2.0 : 1.4) * (1 - dimFactor * 0.84);

    targetLensScratch.copy(isDark ? DARK_LENS_COLOR : LIGHT_LENS_COLOR);
    crystalLensMat.color.lerp(targetLensScratch, themeLerp);
    crystalLensMat.opacity = (isDark ? 0.36 : 0.26) * (1 - dimFactor * 0.88);
    crystalLensMat.envMapIntensity =
      (isDark ? 2.2 : 1.5) * (1 - dimFactor * 0.84);

    shardMat.envMapIntensity =
      (isDark ? 1.85 : 1.25) * (1 - dimFactor * 0.78);

    // Volumetric spotlight halo (glows in Dark Mode Hero, dims deeply behind scrolled text)
    const targetHaloOpacity = isDark ? 0.74 * (1 - dimFactor * 0.94) : 0.0;
    haloMat.opacity += (targetHaloOpacity - haloMat.opacity) * themeLerp;

    // Perspective floor grid
    targetGridScratch.copy(isDark ? DARK_GRID_COLOR : LIGHT_GRID_COLOR);
    floorGrid.uniforms.uColor.value.lerp(targetGridScratch, themeLerp);
    floorGrid.uniforms.uOpacity.value = (isDark ? 0.26 : 0.16) * (1 - dimFactor * 0.76);
    floorGrid.uniforms.uTime.value = elapsedSeconds;

    keyLight.intensity = (isDark ? 2.45 : 1.95) * (1 - dimFactor * 0.82);
    rimLight.intensity = (isDark ? 3.4 : 1.75) * (1 - dimFactor * 0.82);
    sideFill.intensity = (isDark ? 1.3 : 1.0) * (1 - dimFactor * 0.82);
    hemiLight.intensity = (isDark ? 0.62 : 0.75) * (1 - dimFactor * 0.78);

    // Evaluate scroll-choreographed CatmullRom spline camera first so Steven's 3D portrait
    // always faces cleanly toward the viewer with clamped ±16° yaw / ±10° pitch gaze parallax!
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

    // Keep Steven's 3D sculpted portrait facing the viewer (never revealing the flat back of the relief!)
    // while applying smooth ±16° yaw / ±10° pitch 3D depth parallax relative to the camera axis.
    const camYaw = Math.atan2(camera.position.x, Math.max(camera.position.z, 0.5));
    const camPitch = -Math.atan2(camera.position.y, Math.max(Math.hypot(camera.position.x, camera.position.z), 0.5));
    const scrollGazeYaw = Math.sin(smoothedScroll * Math.PI * 1.6) * 0.08;
    const totalRelYaw = THREE.MathUtils.clamp(gazeYaw + scrollGazeYaw, -0.28, 0.28);
    const totalRelPitch = THREE.MathUtils.clamp(gazePitch, -0.175, 0.175);
    portraitGroup.rotation.set(
      camPitch * 0.65 + totalRelPitch,
      camYaw * 0.85 + totalRelYaw,
      -totalRelYaw * 0.08
    );

    // Choreographed gyroscopic precision rings frame Steven's 3D bust in oblique planes
    // so the brushed titanium rails & machined ticks orbit cleanly around him without blocking his face!
    const scrollAngle = smoothedScroll * Math.PI * 1.45;

    outerRingGroup.rotation.set(
      0.24 + Math.sin(elapsedSeconds * 0.26) * 0.14 + smoothedPointer.y * 0.16 + spinAngleX * 0.35,
      camYaw * 0.65 - 0.18 + Math.cos(elapsedSeconds * 0.22) * 0.16 - smoothedPointer.x * 0.22,
      0.18 + elapsedSeconds * 0.15 + smoothedScroll * 1.1 + spinAngleY * 0.45
    );

    midRingGroup.rotation.set(
      -0.28 + Math.cos(elapsedSeconds * 0.21) * 0.16 + smoothedPointer.y * 0.14 - spinAngleX * 0.3,
      camYaw * 0.72 + 0.26 + Math.sin(elapsedSeconds * 0.18) * 0.14 + smoothedPointer.x * 0.18,
      -0.28 - elapsedSeconds * 0.19 - smoothedScroll * 1.35 - spinAngleY * 0.4
    );

    innerRingGroup.rotation.set(
      0.16 + Math.sin(elapsedSeconds * 0.3) * 0.12,
      camYaw * 0.8 - 0.12 + Math.cos(elapsedSeconds * 0.25) * 0.12,
      0.52 + elapsedSeconds * 0.24 + smoothedScroll * 1.65 + spinAngleY * 0.3
    );

    // Floating refractive crystal prism lenses flank Steven's 3D bust cleanly at outer orbital flanks
    const lensOrbitA = elapsedSeconds * 0.22 + scrollAngle * 0.35 + spinAngleY * 0.25;
    crystalLensA.position.set(
      2.12 + Math.cos(lensOrbitA) * 0.26,
      0.86 + Math.sin(elapsedSeconds * 0.62) * 0.22,
      0.42 + Math.sin(lensOrbitA) * 0.52
    );
    crystalLensA.rotation.set(
      0.24 + Math.sin(elapsedSeconds * 0.45) * 0.12,
      camYaw - 0.52 + Math.cos(lensOrbitA) * 0.18,
      0.18
    );

    const lensOrbitB = elapsedSeconds * 0.19 + scrollAngle * 0.35 + Math.PI + spinAngleY * 0.2;
    crystalLensB.position.set(
      -1.58 + Math.cos(lensOrbitB) * 0.18,
      -1.32 + Math.cos(elapsedSeconds * 0.56) * 0.16,
      0.34 + Math.sin(lensOrbitB) * 0.42
    );
    crystalLensB.rotation.set(
      -0.28 + Math.cos(elapsedSeconds * 0.42) * 0.12,
      camYaw + 0.56 + Math.sin(lensOrbitB) * 0.18,
      -0.22
    );

    // Subtle vertical breathing on master sculpture
    sculptureRoot.position.y = Math.sin(elapsedSeconds * 0.65) * (isReducedMotion ? 0 : 0.065);
    const scaleSubtle = 1 - workDimFactor * 0.12;
    sculptureRoot.scale.setScalar(scaleSubtle);

    updateShards(elapsedSeconds);

    // Keep volumetric spotlight halo cleanly centered behind the sculpture relative to camera
    haloDirScratch.copy(camera.position).sub(sculptureRoot.position).normalize();
    haloMesh.position.copy(sculptureRoot.position).addScaledVector(haloDirScratch, -2.3);
    haloMesh.quaternion.copy(camera.quaternion);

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
      const clampedX = Math.min(Math.max(x, -1), 1);
      const clampedY = Math.min(Math.max(y, -1), 1);
      if (hasLastPointer && !isReducedMotion) {
        const dx = clampedX - lastPointerNdcX;
        const dy = clampedY - lastPointerNdcY;
        spinImpulseY = THREE.MathUtils.clamp(spinImpulseY + dx * 2.4, -2.8, 2.8);
        spinImpulseX = THREE.MathUtils.clamp(spinImpulseX - dy * 1.8, -2.0, 2.0);
        // Subtle velocity kick on 3D portrait gaze parallax for tactile spring response
        gazeYawVel = THREE.MathUtils.clamp(gazeYawVel + dx * 1.35, -2.2, 2.2);
        gazePitchVel = THREE.MathUtils.clamp(gazePitchVel - dy * 0.95, -1.6, 1.6);
      }
      hasLastPointer = true;
      lastPointerNdcX = clampedX;
      lastPointerNdcY = clampedY;
      targetPointer.set(clampedX, clampedY);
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
      for (const tex of disposablesTex) tex.dispose();
      envBundle.dispose();
      renderer.dispose();

      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
