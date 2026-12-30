import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createStudioEnvironments } from "./buildStudioEnv";
import type {
  DeviceRigMode,
  DeviceScreenInput,
  DeviceStageTelemetry,
  ThemeMode,
} from "./types";
import { getOptimalDpr } from "./webglCapabilities";

export interface DeviceRigOptions {
  container: HTMLElement;
  theme: ThemeMode;
  rigMode: DeviceRigMode;
  projectTitle: string;
  laptopImage?: DeviceScreenInput;
  phoneImage?: DeviceScreenInput;
  brandIcon?: string;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

export interface DeviceRigController {
  setTheme: (theme: ThemeMode) => void;
  setRigMode: (mode: DeviceRigMode) => void;
  setScreens: (
    projectTitle: string,
    laptopImage?: DeviceScreenInput,
    phoneImage?: DeviceScreenInput,
    brandIcon?: string
  ) => void;
  setVisible: (visible: boolean) => void;
  setDocumentVisible: (visible: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  resetView: () => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

interface ScreenCanvasSlot {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  texture: THREE.CanvasTexture;
  currentSrc: string | null;
  aspect: "laptop" | "phone";
}

interface AudioRigHandles {
  group: THREE.Group;
  meterInstanced: THREE.InstancedMesh;
  meterCount: number;
  meterBasePositions: THREE.Vector3[];
  oledCanvas: HTMLCanvasElement;
  oledCtx: CanvasRenderingContext2D | null;
  oledTexture: THREE.CanvasTexture;
  brandImg: HTMLImageElement | null;
  brandSrc: string | null;
}

interface RigFraming {
  camPos: THREE.Vector3;
  camTarget: THREE.Vector3;
  defaultYaw: number;
  defaultPitch: number;
  pedestalY: number;
  pedestalRadius: number;
}

const RIG_FRAMING: Record<DeviceRigMode, RigFraming> = {
  laptop: {
    camPos: new THREE.Vector3(0, 1.15, 5.65),
    camTarget: new THREE.Vector3(0, 0.32, 0),
    defaultYaw: -0.24,
    defaultPitch: 0.05,
    pedestalY: -0.62,
    pedestalRadius: 2.38,
  },
  phone: {
    camPos: new THREE.Vector3(0, 0.28, 4.3),
    camTarget: new THREE.Vector3(0, 0.14, 0),
    defaultYaw: -0.22,
    defaultPitch: 0.03,
    pedestalY: -1.26,
    pedestalRadius: 1.48,
  },
  "dual-laptop-phone": {
    camPos: new THREE.Vector3(0.0, 1.08, 6.85),
    camTarget: new THREE.Vector3(0.02, 0.28, 0.04),
    defaultYaw: -0.1,
    defaultPitch: 0.05,
    pedestalY: -0.66,
    pedestalRadius: 2.68,
  },
  "audio-hardware": {
    camPos: new THREE.Vector3(0, 1.56, 5.35),
    camTarget: new THREE.Vector3(0, 0.04, 0.04),
    defaultYaw: -0.2,
    defaultPitch: 0.08,
    pedestalY: -0.54,
    pedestalRadius: 2.28,
  },
};

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Creates a soft radial contact shadow texture for grounding hardware on the pedestal.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.05,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0.62)");
    grad.addColorStop(0.45, "rgba(0, 0, 0, 0.30)");
    grad.addColorStop(0.78, "rgba(0, 0, 0, 0.08)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a razor-sharp procedural laptop keyboard & Force Touch trackpad texture.
 */
function createKeyboardDeckTexture(theme: ThemeMode): THREE.CanvasTexture {
  const w = 1024;
  const h = 680;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const isDark = theme === "dark";
    // Deck surface base
    ctx.fillStyle = isDark ? "#1C1E24" : "#C4C9D2";
    ctx.fillRect(0, 0, w, h);

    // Subtle speaker grille micro-dots flanking keyboard
    ctx.fillStyle = isDark ? "rgba(0,0,0,0.45)" : "rgba(25,28,36,0.32)";
    for (const startX of [48, 916]) {
      for (let gx = 0; gx < 60; gx += 7) {
        for (let gy = 56; gy < 372; gy += 7) {
          ctx.beginPath();
          ctx.arc(startX + gx, gy, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Recessed keyboard well
    const wellX = 124;
    const wellY = 48;
    const wellW = 776;
    const wellH = 338;
    drawRoundedRectPath(ctx, wellX, wellY, wellW, wellH, 14);
    ctx.fillStyle = isDark ? "#0A0B0E" : "#181A20";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 6-row precision chiseled keycaps
    const rows = [
      { cols: 14, h: 32 },
      { cols: 14, h: 46 },
      { cols: 14, h: 46 },
      { cols: 13, h: 46 },
      { cols: 12, h: 46 },
      { cols: 10, h: 48 },
    ];
    const gap = 8;
    let curY = wellY + 14;
    const innerW = wellW - 28;

    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      let curX = wellX + 14;
      const unitW = (innerW - gap * (row.cols - 1)) / row.cols;

      for (let c = 0; c < row.cols; c++) {
        let keyW = unitW;
        // Spacebar proportion on bottom row
        if (r === 5) {
          if (c === 4) {
            keyW = unitW * 4.2 + gap * 3.2;
          } else if (c > 4 && c < 8) {
            continue;
          }
        }
        if (curX + keyW > wellX + wellW - 12) {
          keyW = Math.max(20, wellX + wellW - 14 - curX);
        }

        drawRoundedRectPath(ctx, curX, curY, keyW, row.h, 6);
        ctx.fillStyle = "#14161B";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.09)";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Subtle key top specular line
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.fillRect(curX + 5, curY + 3, Math.max(4, keyW - 10), 2);

        curX += keyW + gap;
      }
      curY += row.h + gap;
    }

    // Force Touch glass trackpad
    const tpW = 354;
    const tpH = 224;
    const tpX = (w - tpW) / 2;
    const tpY = 414;
    drawRoundedRectPath(ctx, tpX, tpY, tpW, tpH, 16);
    ctx.fillStyle = isDark ? "#15171D" : "#B9BFC9";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.11)" : "rgba(0,0,0,0.16)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws an aspect-fit (`contain`) screenshot onto the dedicated OLED screen canvas
 * so zero UI pixels get stretched or cropped.
 */
function paintScreenSlot(
  slot: ScreenCanvasSlot,
  img: HTMLImageElement | null,
  fallbackTitle: string,
  fallbackLabel: string
) {
  const { canvas, ctx, texture, aspect } = slot;
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const cornerRadius = aspect === "phone" ? 72 : 12;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  drawRoundedRectPath(ctx, 0, 0, w, h, cornerRadius);
  ctx.clip();

  // Deep OLED obsidian backing
  ctx.fillStyle = "#08090D";
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const padX = aspect === "phone" ? 10 : 18;
    const padTop = aspect === "phone" ? 56 : 16;
    const padBottom = aspect === "phone" ? 26 : 16;
    const availW = w - padX * 2;
    const availH = h - padTop - padBottom;

    // Subtle ambient chrome header bar on phone top notch clearance
    if (aspect === "phone") {
      ctx.fillStyle = "#090A0F";
      ctx.fillRect(0, 0, w, padTop);
    }

    const scale = Math.min(availW / img.naturalWidth, availH / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = padX + (availW - drawW) / 2;
    const dy = padTop + (availH - drawH) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, dx, dy, drawW, drawH);

    // Subtle top edge glass sheen
    const sheen = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.45);
    sheen.addColorStop(0, "rgba(255,255,255,0.06)");
    sheen.addColorStop(0.45, "rgba(255,255,255,0.0)");
    sheen.addColorStop(1, "rgba(0,0,0,0.04)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Crisp Obsidian monochrome studio placeholder while screenshot loads
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#101218");
    grad.addColorStop(1, "#07080B");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    ctx.fillStyle = "#F8FAFC";
    ctx.font = aspect === "phone" ? "600 32px 'Space Grotesk', sans-serif" : "600 44px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(fallbackTitle.slice(0, 32), w / 2, h / 2 - 12);

    ctx.fillStyle = "#94A3B8";
    ctx.font = aspect === "phone" ? "400 22px 'JetBrains Mono', monospace" : "400 26px 'JetBrains Mono', monospace";
    ctx.fillText(fallbackLabel.toUpperCase().slice(0, 36), w / 2, h / 2 + 34);
  }

  ctx.restore();
  texture.needsUpdate = true;
}

/**
 * Draws the live angled OLED telemetry display for MicMusicMixer audio hardware.
 */
function paintAudioOled(
  handles: AudioRigHandles,
  t: number,
  projectTitle: string
) {
  const { oledCanvas, oledCtx, oledTexture, brandImg } = handles;
  if (!oledCtx) return;
  const ctx = oledCtx;
  const w = oledCanvas.width;
  const h = oledCanvas.height;

  // Deep OLED black panel
  ctx.fillStyle = "#050609";
  ctx.fillRect(0, 0, w, h);

  // Hairline inner bezel border
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Header strip
  let titleOffsetX = 44;
  if (brandImg && brandImg.naturalWidth > 0) {
    const iconSize = 68;
    ctx.save();
    drawRoundedRectPath(ctx, 42, 36, iconSize, iconSize, 14);
    ctx.clip();
    ctx.drawImage(brandImg, 42, 36, iconSize, iconSize);
    ctx.restore();
    titleOffsetX = 128;
  }

  ctx.fillStyle = "#F8FAFC";
  ctx.font = "700 40px 'Space Grotesk', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(projectTitle || "MicMusicMixer", titleOffsetX, 72);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 22px 'JetBrains Mono', monospace";
  ctx.fillText("48kHz WASAPI · ONNX DirectML · RVC v2", titleOffsetX, 106);

  // Top-right status pill
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  drawRoundedRectPath(ctx, w - 242, 40, 198, 42, 8);
  ctx.fill();
  ctx.fillStyle = "#E2E8F0";
  ctx.font = "600 20px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("GPU · 0-LATENCY", w - 143, 68);

  // Horizontal divider
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(42, 134, w - 84, 2);

  // Live crisp silver-white dual DSP waveform oscilloscope
  const waveTop = 160;
  const waveH = 148;
  const waveMid = waveTop + waveH / 2;
  const waveLeft = 44;
  const waveW = w - 88;

  // Grid hairlines
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(waveLeft, waveMid);
  ctx.lineTo(waveLeft + waveW, waveMid);
  ctx.moveTo(waveLeft, waveTop + 26);
  ctx.lineTo(waveLeft + waveW, waveTop + 26);
  ctx.moveTo(waveLeft, waveTop + waveH - 26);
  ctx.lineTo(waveLeft + waveW, waveTop + waveH - 26);
  ctx.stroke();

  // Primary chrome waveform trace
  ctx.strokeStyle = "#F8FAFC";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  const samples = 96;
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = waveLeft + u * waveW;
    const env = Math.sin(u * Math.PI);
    const yOff =
      (Math.sin(u * 18 + t * 5.2) * 0.55 +
        Math.sin(u * 33 - t * 7.8) * 0.3 +
        Math.cos(u * 9 + t * 2.4) * 0.15) *
      env *
      54;
    const y = waveMid + yOff;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Secondary subtle silver voice-conversion harmonic trace
  ctx.strokeStyle = "rgba(203,213,225,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = waveLeft + u * waveW;
    const env = Math.sin(u * Math.PI);
    const yOff =
      (Math.cos(u * 14 - t * 4.1) * 0.6 + Math.sin(u * 27 + t * 6.3) * 0.35) *
      env *
      38;
    const y = waveMid + yOff;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Bottom telemetry readout bar
  const dbVal = (-11.2 + Math.sin(t * 2.6) * 2.4).toFixed(1);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(42, 330, w - 84, 2);

  ctx.textAlign = "left";
  ctx.fillStyle = "#CBD5E1";
  ctx.font = "500 22px 'JetBrains Mono', monospace";
  ctx.fillText(`OUT: VB-CABLE   DSP: 35 FX   LEVEL: ${dbVal} dB`, 44, 378);

  ctx.textAlign = "right";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(".NET 8 · DIRECTML", w - 44, 378);

  oledTexture.needsUpdate = true;
}

export function createDeviceRigScene(options: DeviceRigOptions): DeviceRigController {
  const { container, onContextLost } = options;

  let currentTheme: ThemeMode = options.theme;
  let currentRigMode: DeviceRigMode = options.rigMode;
  let currentTitle = options.projectTitle;
  let isReducedMotion = options.reducedMotion;
  let isVisible = true;
  let isDocumentVisible = typeof document !== "undefined" ? !document.hidden : true;
  let isDisposed = false;

  // ── WebGL Renderer (Alpha transparent so obsidian/gallery card breathes seamlessly) ──
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(getOptimalDpr());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = currentTheme === "dark" ? 1.12 : 1.04;
  renderer.setClearColor(0x000000, 0);

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "grab";
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const envBundle = createStudioEnvironments(renderer);
  scene.environment = currentTheme === "dark" ? envBundle.darkEnv : envBundle.lightEnv;

  const initW = Math.max(container.clientWidth || 640, 1);
  const initH = Math.max(container.clientHeight || 420, 1);
  const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);
  renderer.setSize(initW, initH, false);

  // ── Studio Product Photography Lights ──
  const keyLight = new THREE.DirectionalLight("#FFFFFF", currentTheme === "dark" ? 2.1 : 1.85);
  keyLight.position.set(4.8, 6.2, 5.4);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#E2ECFF", currentTheme === "dark" ? 2.5 : 1.55);
  rimLight.position.set(-5.2, 3.0, -4.5);
  scene.add(rimLight);

  const frontFill = new THREE.DirectionalLight("#CBD5E1", currentTheme === "dark" ? 0.65 : 0.9);
  frontFill.position.set(0.0, 1.5, 6.5);
  scene.add(frontFill);

  // ── Disposable Registry ──
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposablesTex.push(t);
    return t;
  };

  // ── Shared Precision Industrial Materials ──
  const chassisTitaniumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#262932" : "#CBD0D9",
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: currentTheme === "dark" ? 1.55 : 1.22,
    })
  );

  const brushedChromeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#E2E8F0" : "#B8C0CC",
      metalness: 1.0,
      roughness: 0.12,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: currentTheme === "dark" ? 1.75 : 1.32,
    })
  );

  const darkAnodizedMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#20242E" : "#282C36",
      metalness: 0.88,
      roughness: 0.24,
      clearcoat: 0.4,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.5,
    })
  );

  const blackGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: "#07080B",
      metalness: 0.12,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.35,
    })
  );

  const rearSatinGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#141720" : "#252934",
      metalness: 0.32,
      roughness: 0.24,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
      envMapIntensity: 1.2,
    })
  );

  const pedestalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#0C0E13" : "#E4E7EE",
      metalness: 0.72,
      roughness: 0.26,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      envMapIntensity: currentTheme === "dark" ? 1.3 : 0.95,
    })
  );

  // Keyboard texture (swappable on theme)
  const keyboardDarkTex = trackTex(createKeyboardDeckTexture("dark"));
  const keyboardLightTex = trackTex(createKeyboardDeckTexture("light"));
  keyboardDarkTex.anisotropy = maxAnisotropy;
  keyboardLightTex.anisotropy = maxAnisotropy;

  const keyboardDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: currentTheme === "dark" ? keyboardDarkTex : keyboardLightTex,
      roughness: 0.42,
      metalness: 0.35,
      envMapIntensity: 0.9,
    })
  );

  // ── Aspect-Fit OLED Screen Texture Slots ──
  const createSlot = (aspect: "laptop" | "phone"): ScreenCanvasSlot => {
    const c = document.createElement("canvas");
    c.width = aspect === "laptop" ? 1600 : 720;
    c.height = aspect === "laptop" ? 1000 : 1560;
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return {
      canvas: c,
      ctx: c.getContext("2d"),
      texture: tex,
      currentSrc: null,
      aspect,
    };
  };

  const laptopSlot = createSlot("laptop");
  const phoneSlot = createSlot("phone");

  const laptopScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#090A0E",
      emissive: "#FFFFFF",
      emissiveMap: laptopSlot.texture,
      emissiveIntensity: 0.98,
      roughness: 0.24,
      metalness: 0.02,
      envMapIntensity: 0.16,
    })
  );

  const phoneScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#090A0E",
      emissive: "#FFFFFF",
      emissiveMap: phoneSlot.texture,
      emissiveIntensity: 0.98,
      roughness: 0.22,
      metalness: 0.02,
      envMapIntensity: 0.18,
    })
  );

  // ── Image Loading Cache ──
  const imageCache = new Map<string, HTMLImageElement>();

  const loadImageIntoSlot = (
    slot: ScreenCanvasSlot,
    screen: DeviceScreenInput | undefined,
    title: string,
    onLoaded: () => void
  ) => {
    const src = screen?.src ?? null;
    const label = screen?.label ?? "Live Preview";

    if (!src) {
      slot.currentSrc = null;
      paintScreenSlot(slot, null, title, label);
      onLoaded();
      return;
    }

    if (slot.currentSrc === src && imageCache.has(src)) {
      return;
    }
    slot.currentSrc = src;

    const cached = imageCache.get(src);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      paintScreenSlot(slot, cached, title, label);
      onLoaded();
      return;
    }

    // Immediate obsidian frame while loading
    paintScreenSlot(slot, null, title, label);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (isDisposed) return;
      imageCache.set(src, img);
      if (slot.currentSrc === src) {
        paintScreenSlot(slot, img, title, label);
        onLoaded();
      }
    };
    img.onerror = () => {
      if (isDisposed) return;
      if (slot.currentSrc === src) {
        paintScreenSlot(slot, null, title, label);
        onLoaded();
      }
    };
    img.src = src;
  };

  // ── Build Sculpted Hardware Assemblies ──

  const buildLaptopAssembly = (): THREE.Group => {
    const group = new THREE.Group();

    // Chamfered unibody base deck
    const baseGeo = trackGeo(new RoundedBoxGeometry(3.26, 0.105, 2.2, 4, 0.042));
    const baseMesh = new THREE.Mesh(baseGeo, chassisTitaniumMat);
    baseMesh.position.set(0, 0, 0);
    group.add(baseMesh);

    // Front thumb scoop lip
    const scoopGeo = trackGeo(new RoundedBoxGeometry(0.56, 0.03, 0.05, 2, 0.01));
    const scoopMesh = new THREE.Mesh(scoopGeo, darkAnodizedMat);
    scoopMesh.position.set(0, 0.032, 1.09);
    group.add(scoopMesh);

    // Top keyboard + trackpad deck plane
    const deckGeo = trackGeo(new THREE.PlaneGeometry(3.06, 2.02));
    deckGeo.rotateX(-Math.PI / 2);
    const deckMesh = new THREE.Mesh(deckGeo, keyboardDeckMat);
    deckMesh.position.set(0, 0.054, 0.01);
    group.add(deckMesh);

    // Rear precision hinge barrel
    const hingeGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 2.08, 20));
    hingeGeo.rotateZ(Math.PI / 2);
    const hingeMesh = new THREE.Mesh(hingeGeo, darkAnodizedMat);
    hingeMesh.position.set(0, 0.058, -1.06);
    group.add(hingeMesh);

    // Display lid assembly pivoted cleanly at 106° open angle (16° back from vertical)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.058, -1.06);
    lidPivot.rotation.x = -THREE.MathUtils.degToRad(16);
    group.add(lidPivot);

    const lidH = 2.08;
    const lidCenterY = lidH / 2 + 0.03;

    // Razor-thin anodized aluminum display lid shell
    const lidGeo = trackGeo(new RoundedBoxGeometry(3.24, lidH, 0.064, 4, 0.03));
    const lidMesh = new THREE.Mesh(lidGeo, chassisTitaniumMat);
    lidMesh.position.set(0, lidCenterY, 0);
    lidPivot.add(lidMesh);

    // Glossy edge-to-edge black glass bezel
    const bezelGeo = trackGeo(new RoundedBoxGeometry(3.16, 2.0, 0.014, 3, 0.014));
    const bezelMesh = new THREE.Mesh(bezelGeo, blackGlassMat);
    bezelMesh.position.set(0, lidCenterY, 0.03);
    lidPivot.add(bezelMesh);

    // Subtle webcam pill lens dot
    const camGeo = trackGeo(new THREE.CircleGeometry(0.018, 16));
    const camMesh = new THREE.Mesh(camGeo, brushedChromeMat);
    camMesh.position.set(0, lidCenterY + 0.96, 0.039);
    lidPivot.add(camMesh);

    // 16:10 OLED Screen Plane
    const screenGeo = trackGeo(new THREE.PlaneGeometry(3.0, 1.875));
    const screenMesh = new THREE.Mesh(screenGeo, laptopScreenMat);
    screenMesh.position.set(0, lidCenterY - 0.015, 0.039);
    lidPivot.add(screenMesh);

    // Minimal machined rear lid chrome emblem (visible on 360° orbit!)
    const emblemGeo = trackGeo(new THREE.OctahedronGeometry(0.16, 0));
    emblemGeo.scale(1, 1, 0.08);
    const emblemMesh = new THREE.Mesh(emblemGeo, brushedChromeMat);
    emblemMesh.position.set(0, lidCenterY + 0.04, -0.035);
    lidPivot.add(emblemMesh);

    return group;
  };

  const buildPhoneAssembly = (): THREE.Group => {
    const group = new THREE.Group();

    // Sculpted titanium unibody chassis
    const bodyGeo = trackGeo(new RoundedBoxGeometry(1.16, 2.4, 0.122, 5, 0.056));
    const bodyMesh = new THREE.Mesh(bodyGeo, brushedChromeMat);
    group.add(bodyMesh);

    // Side metallic hardware buttons (power right, action + volume left)
    const powerGeo = trackGeo(new RoundedBoxGeometry(0.024, 0.28, 0.034, 2, 0.008));
    const powerMesh = new THREE.Mesh(powerGeo, brushedChromeMat);
    powerMesh.position.set(0.588, 0.22, 0);
    group.add(powerMesh);

    const actionGeo = trackGeo(new RoundedBoxGeometry(0.022, 0.11, 0.034, 2, 0.008));
    const actionMesh = new THREE.Mesh(actionGeo, brushedChromeMat);
    actionMesh.position.set(-0.588, 0.58, 0);
    group.add(actionMesh);

    const volGeo = trackGeo(new RoundedBoxGeometry(0.022, 0.2, 0.034, 2, 0.008));
    const volUp = new THREE.Mesh(volGeo, brushedChromeMat);
    volUp.position.set(-0.588, 0.32, 0);
    const volDown = new THREE.Mesh(volGeo, brushedChromeMat);
    volDown.position.set(-0.588, 0.05, 0);
    group.add(volUp, volDown);

    // Edge-to-edge black glass front plate
    const frontGlassGeo = trackGeo(new RoundedBoxGeometry(1.09, 2.33, 0.014, 4, 0.044));
    const frontGlass = new THREE.Mesh(frontGlassGeo, blackGlassMat);
    frontGlass.position.set(0, 0, 0.058);
    group.add(frontGlass);

    // 9:19.5 Portrait OLED Screen Plane
    const screenGeo = trackGeo(new THREE.PlaneGeometry(1.02, 2.21));
    const screenMesh = new THREE.Mesh(screenGeo, phoneScreenMat);
    screenMesh.position.set(0, 0, 0.067);
    group.add(screenMesh);

    // Sleek top pill camera island cleanly above screen header
    const pillGeo = trackGeo(new RoundedBoxGeometry(0.22, 0.042, 0.008, 3, 0.018));
    const pillMesh = new THREE.Mesh(pillGeo, blackGlassMat);
    pillMesh.position.set(0, 1.06, 0.07);
    group.add(pillMesh);

    const frontLensGeo = trackGeo(new THREE.CircleGeometry(0.012, 14));
    const frontLens = new THREE.Mesh(frontLensGeo, brushedChromeMat);
    frontLens.position.set(0.056, 1.06, 0.075);
    group.add(frontLens);

    // Rear smoked satin glass backplate
    const backGlassGeo = trackGeo(new RoundedBoxGeometry(1.08, 2.32, 0.012, 4, 0.044));
    const backGlass = new THREE.Mesh(backGlassGeo, rearSatinGlassMat);
    backGlass.position.set(0, 0, -0.059);
    group.add(backGlass);

    // Rear flagship triple-lens camera plateau (rewards 360° orbit inspection)
    const plateauGeo = trackGeo(new RoundedBoxGeometry(0.46, 0.48, 0.036, 4, 0.068));
    const plateau = new THREE.Mesh(plateauGeo, blackGlassMat);
    plateau.position.set(-0.22, 0.76, -0.074);
    group.add(plateau);

    const lensRingGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.092, 0.032, 24));
    lensRingGeo.rotateX(Math.PI / 2);
    const lensGlassGeo = trackGeo(new THREE.CircleGeometry(0.068, 20));

    const lensCoords: Array<[number, number]> = [
      [-0.31, 0.87],
      [-0.31, 0.65],
      [-0.12, 0.76],
    ];
    for (const [lx, ly] of lensCoords) {
      const ring = new THREE.Mesh(lensRingGeo, brushedChromeMat);
      ring.position.set(lx, ly, -0.095);
      const glass = new THREE.Mesh(lensGlassGeo, blackGlassMat);
      glass.rotation.y = Math.PI;
      glass.position.set(lx, ly, -0.112);
      group.add(ring, glass);
    }

    return group;
  };

  const buildAudioHardwareAssembly = (): AudioRigHandles => {
    const group = new THREE.Group();

    // Sculpted trapezoidal studio desktop console wedge (ExtrudeGeometry)
    const profile = new THREE.Shape();
    profile.moveTo(-0.98, 0);
    profile.lineTo(0.98, 0);
    profile.lineTo(0.98, 0.3);
    profile.lineTo(-0.98, 0.84);
    profile.closePath();

    const wedgeGeo = trackGeo(
      new THREE.ExtrudeGeometry(profile, {
        depth: 2.96,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.04,
        bevelSegments: 4,
      })
    );
    // Center & orient so sloped face faces +Z (toward user) and width runs along X
    wedgeGeo.translate(0, 0, -1.48);
    wedgeGeo.rotateY(-Math.PI / 2);
    const wedgeMesh = new THREE.Mesh(wedgeGeo, darkAnodizedMat);
    wedgeMesh.position.y = -0.34;
    group.add(wedgeMesh);

    // Twin machined silver-chrome side cheek plates
    const cheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(profile, {
        depth: 0.075,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 3,
      })
    );
    cheekGeo.translate(0, 0, -0.0375);
    cheekGeo.rotateY(-Math.PI / 2);
    const leftCheek = new THREE.Mesh(cheekGeo, brushedChromeMat);
    leftCheek.position.set(-1.55, -0.34, 0);
    const rightCheek = new THREE.Mesh(cheekGeo, brushedChromeMat);
    rightCheek.position.set(1.55, -0.34, 0);
    group.add(leftCheek, rightCheek);

    // Sloped control surface group aligned exactly with the top inclined plane
    // Slope runs from (z=-0.98, y=0.84) to (z=+0.98, y=0.30) -> dy=-0.54, dz=+1.96
    const slopeAngle = Math.atan2(0.54, 1.96);
    const deckGroup = new THREE.Group();
    deckGroup.position.set(0, -0.34 + 0.57 + 0.046, 0);
    deckGroup.rotation.x = slopeAngle;
    group.add(deckGroup);

    // Recessed glossy OLED screen bezel on upper-left deck
    const oledBezelGeo = trackGeo(new RoundedBoxGeometry(1.66, 0.025, 0.72, 3, 0.012));
    const oledBezel = new THREE.Mesh(oledBezelGeo, blackGlassMat);
    oledBezel.position.set(-0.56, 0.012, -0.44);
    deckGroup.add(oledBezel);

    const oledCanvas = document.createElement("canvas");
    oledCanvas.width = 1024;
    oledCanvas.height = 430;
    const oledTexture = trackTex(new THREE.CanvasTexture(oledCanvas));
    oledTexture.colorSpace = THREE.SRGBColorSpace;
    oledTexture.anisotropy = maxAnisotropy;

    const oledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#050608",
        emissive: "#FFFFFF",
        emissiveMap: oledTexture,
        emissiveIntensity: 1.0,
        roughness: 0.08,
        metalness: 0.04,
      })
    );
    const oledPlaneGeo = trackGeo(new THREE.PlaneGeometry(1.56, 0.64));
    oledPlaneGeo.rotateX(-Math.PI / 2);
    const oledMesh = new THREE.Mesh(oledPlaneGeo, oledMat);
    oledMesh.position.set(-0.56, 0.028, -0.44);
    deckGroup.add(oledMesh);

    // Stereo LED Level Meter Array (2 columns × 14 precision studio silver-white bars)
    const meterCols = 2;
    const meterRows = 14;
    const meterCount = meterCols * meterRows;
    const barGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.014, 0.026));
    const barMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#FFFFFF",
        toneMapped: false,
      })
    );
    const meterInstanced = new THREE.InstancedMesh(barGeo, barMat, meterCount);
    const meterBasePositions: THREE.Vector3[] = [];
    const dummy = new THREE.Object3D();
    const initBarColor = new THREE.Color(0.18, 0.19, 0.22);
    let idx = 0;
    for (let col = 0; col < meterCols; col++) {
      for (let row = 0; row < meterRows; row++) {
        const px = 0.44 + col * 0.16;
        const pz = -0.14 - row * 0.044;
        const pos = new THREE.Vector3(px, 0.018, pz);
        meterBasePositions.push(pos);
        dummy.position.copy(pos);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        meterInstanced.setMatrixAt(idx, dummy.matrix);
        meterInstanced.setColorAt(idx, initBarColor);
        idx++;
      }
    }
    meterInstanced.instanceMatrix.needsUpdate = true;
    if (meterInstanced.instanceColor) {
      meterInstanced.instanceColor.needsUpdate = true;
    }
    deckGroup.add(meterInstanced);

    // Shared knob materials & geometries for low GPU footprint
    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#F8FAFC",
        transparent: true,
        opacity: 0.78,
      })
    );
    const notchMat = trackMat(new THREE.MeshBasicMaterial({ color: "#FFFFFF" }));

    const smallBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.104, 0.11, 0.125, 28));
    const smallCapGeo = trackGeo(new THREE.CylinderGeometry(0.098, 0.104, 0.018, 28));
    const smallNotchGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.012, 0.052));
    const smallHaloGeo = trackGeo(new THREE.RingGeometry(0.126, 0.144, 32));
    smallHaloGeo.rotateX(-Math.PI / 2);

    const heroBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.198, 0.21, 0.16, 32));
    const heroCapGeo = trackGeo(new THREE.CylinderGeometry(0.185, 0.198, 0.018, 32));
    const heroNotchGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.012, 0.1));
    const heroHaloGeo = trackGeo(new THREE.RingGeometry(0.228, 0.246, 36));
    heroHaloGeo.rotateX(-Math.PI / 2);

    const addRotaryKnob = (
      x: number,
      z: number,
      isHero: boolean,
      angleRad: number,
      withHalo = false
    ) => {
      const kGroup = new THREE.Group();
      kGroup.position.set(x, 0.01, z);
      const height = isHero ? 0.16 : 0.125;
      const radius = isHero ? 0.21 : 0.11;

      if (withHalo) {
        const halo = new THREE.Mesh(isHero ? heroHaloGeo : smallHaloGeo, haloMat);
        halo.position.y = 0.008;
        kGroup.add(halo);
      }

      const barrel = new THREE.Mesh(isHero ? heroBarrelGeo : smallBarrelGeo, chassisTitaniumMat);
      barrel.position.y = height / 2;
      kGroup.add(barrel);

      const cap = new THREE.Mesh(isHero ? heroCapGeo : smallCapGeo, brushedChromeMat);
      cap.position.y = height + 0.006;
      kGroup.add(cap);

      const notch = new THREE.Mesh(isHero ? heroNotchGeo : smallNotchGeo, notchMat);
      notch.position.set(0, height + 0.016, -radius * 0.34);
      kGroup.rotation.y = angleRad;
      kGroup.add(notch);

      deckGroup.add(kGroup);
    };

    // Hero Master Gain / RVC Dial
    addRotaryKnob(1.06, -0.44, true, 0.45, true);

    // 5 DSP Channel Encoder Knobs along lower-right bank
    const smallKnobXs = [-0.24, 0.12, 0.48, 0.84, 1.18];
    const smallKnobAngles = [-0.6, 0.35, -0.15, 0.85, -0.45];
    for (let i = 0; i < smallKnobXs.length; i++) {
      addRotaryKnob(smallKnobXs[i], 0.44, false, smallKnobAngles[i], i === 2);
    }

    // 2 Machined Linear Fader Sliders on lower-left deck (Mic + Music)
    const faderSlotGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.012, 0.68));
    const faderCapGeo = trackGeo(new RoundedBoxGeometry(0.16, 0.075, 0.11, 3, 0.016));
    const faderXs = [-1.14, -0.76];
    const faderZs = [0.36, 0.52];
    for (let i = 0; i < faderXs.length; i++) {
      const slot = new THREE.Mesh(faderSlotGeo, blackGlassMat);
      slot.position.set(faderXs[i], 0.008, 0.44);
      const cap = new THREE.Mesh(faderCapGeo, brushedChromeMat);
      cap.position.set(faderXs[i], 0.048, faderZs[i]);
      deckGroup.add(slot, cap);
    }

    // Rear Panel Studio I/O Connectors (XLR/TRS rings + USB-C)
    const xlrRingGeo = trackGeo(new THREE.TorusGeometry(0.12, 0.022, 12, 28));
    const xlrHoleGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20));
    xlrHoleGeo.rotateX(Math.PI / 2);
    for (const rx of [-0.95, -0.52, 0.36, 0.78]) {
      const ring = new THREE.Mesh(xlrRingGeo, brushedChromeMat);
      ring.position.set(rx, 0.12, -1.03);
      const hole = new THREE.Mesh(xlrHoleGeo, blackGlassMat);
      hole.position.set(rx, 0.12, -1.015);
      group.add(ring, hole);
    }

    return {
      group,
      meterInstanced,
      meterCount,
      meterBasePositions,
      oledCanvas,
      oledCtx: oledCanvas.getContext("2d"),
      oledTexture,
      brandImg: null,
      brandSrc: null,
    };
  };

  // ── Master Interactive Rig Pivot + Studio Pedestal ──
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  // Sculpted circular studio pedestal + razor chrome collar + soft contact shadow
  const pedestalGroup = new THREE.Group();
  stageRoot.add(pedestalGroup);

  const pedestalCylGeo = trackGeo(new THREE.CylinderGeometry(1, 1.05, 0.09, 64));
  const pedestalMesh = new THREE.Mesh(pedestalCylGeo, pedestalMat);
  pedestalGroup.add(pedestalMesh);

  const collarGeo = trackGeo(new THREE.TorusGeometry(1.005, 0.008, 12, 96));
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, brushedChromeMat);
  collarMesh.position.y = 0.044;
  pedestalGroup.add(collarMesh);

  const shadowTex = trackTex(createContactShadowTexture());
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: currentTheme === "dark" ? 0.78 : 0.42,
      depthWrite: false,
    })
  );
  const shadowPlaneGeo = trackGeo(new THREE.PlaneGeometry(1.9, 1.9));
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowMat);
  shadowPlane.position.y = 0.048;
  pedestalGroup.add(shadowPlane);

  // Floating Hardware Pivot (gets pointer drag + hover tilt + kinetic spin)
  const hardwarePivot = new THREE.Group();
  stageRoot.add(hardwarePivot);

  // Build all 4 rig assemblies once (instant zero-jank rig switching!)
  const soloLaptopRig = buildLaptopAssembly();
  soloLaptopRig.position.set(0, -0.51, 0.15);

  const soloPhoneRig = buildPhoneAssembly();
  soloPhoneRig.position.set(0, 0.12, 0);

  const dualRig = new THREE.Group();
  const dualLaptop = buildLaptopAssembly();
  dualLaptop.scale.setScalar(0.78);
  dualLaptop.position.set(-0.46, -0.56, -0.24);
  dualLaptop.rotation.y = 0.22;

  const dualPhone = buildPhoneAssembly();
  dualPhone.scale.setScalar(0.78);
  dualPhone.position.set(1.16, 0.46, 0.62);
  dualPhone.rotation.set(-0.07, -0.32, -0.04);

  const syncRingGeo = trackGeo(new THREE.TorusGeometry(0.54, 0.008, 10, 64));
  syncRingGeo.rotateX(Math.PI / 2);
  const syncRing = new THREE.Mesh(syncRingGeo, brushedChromeMat);
  syncRing.position.set(1.16, -0.61, 0.62);
  dualRig.add(dualLaptop, dualPhone, syncRing);

  const audioHandles = buildAudioHardwareAssembly();
  audioHandles.group.position.set(0, -0.14, 0.05);

  const rigMap: Record<DeviceRigMode, THREE.Group> = {
    laptop: soloLaptopRig,
    phone: soloPhoneRig,
    "dual-laptop-phone": dualRig,
    "audio-hardware": audioHandles.group,
  };

  for (const mode of Object.keys(rigMap) as DeviceRigMode[]) {
    rigMap[mode].visible = mode === currentRigMode;
    hardwarePivot.add(rigMap[mode]);
  }

  // Load initial screens & audio brand icon
  const loadBrandIcon = (iconSrc?: string) => {
    if (!iconSrc || audioHandles.brandSrc === iconSrc) return;
    audioHandles.brandSrc = iconSrc;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (isDisposed) return;
      audioHandles.brandImg = img;
      paintAudioOled(audioHandles, elapsedSeconds, currentTitle);
    };
    img.src = iconSrc;
  };

  // ── Orbit, Inertia, Hover & Kinetic Transition State ──
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let pointerHoverX = 0;
  let pointerHoverY = 0;
  let isHovering = false;

  const initialFraming = RIG_FRAMING[currentRigMode];
  let targetYaw = initialFraming.defaultYaw;
  let targetPitch = initialFraming.defaultPitch;
  let currentYaw = targetYaw;
  let currentPitch = targetPitch;
  let velYaw = 0;
  let velPitch = 0;
  let kineticSpinOffset = 0;

  const camPosCurrent = initialFraming.camPos.clone();
  const camTargetCurrent = initialFraming.camTarget.clone();
  const camPosGoal = new THREE.Vector3();

  // Pointer interactions on canvas
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    velYaw = 0;
    velPitch = 0;
    canvas.style.cursor = "grabbing";
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerHoverX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerHoverY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      isHovering = true;
    }

    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    const deltaYaw = dx * 0.0085;
    const deltaPitch = dy * 0.0062;
    targetYaw += deltaYaw;
    targetPitch = THREE.MathUtils.clamp(targetPitch + deltaPitch, -0.42, 0.44);
    velYaw = deltaYaw * 0.72;
    velPitch = deltaPitch * 0.65;

    if (isReducedMotion) {
      renderFrame(0, true);
    }
  };

  const onPointerUpOrCancel = (e: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    canvas.style.cursor = "grab";
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const onPointerLeave = () => {
    isHovering = false;
    pointerHoverX = 0;
    pointerHoverY = 0;
  };

  const onDoubleClick = () => {
    const f = RIG_FRAMING[currentRigMode];
    targetYaw = f.defaultYaw;
    targetPitch = f.defaultPitch;
    velYaw = 0;
    velPitch = 0;
    if (isReducedMotion) {
      renderFrame(0, true);
    }
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUpOrCancel);
  canvas.addEventListener("pointercancel", onPointerUpOrCancel);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("dblclick", onDoubleClick);

  // ── Loop & Telemetry ──
  let rafId = 0;
  let isRendering = false;
  let lastFrameMs = 0;
  let elapsedSeconds = 0;
  let lastOledUpdate = -1;
  let fpsSmoothed = 60;
  let lastMetricsMs = 0;
  const meterDummy = new THREE.Object3D();
  const meterColor = new THREE.Color();

  const publishTelemetry = (renderingNow: boolean) => {
    if (typeof window === "undefined") return;
    const stageMetrics: DeviceStageTelemetry = {
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      dpr: renderer.getPixelRatio(),
      isRendering: renderingNow,
      rigMode: currentRigMode,
      fpsEstimate: renderingNow ? Math.round(fpsSmoothed) : 0,
      theme: currentTheme,
    };
    window.__PORTFOLIO_3D_METRICS__ = {
      ...window.__PORTFOLIO_3D_METRICS__,
      deviceStage: stageMetrics,
    };
  };

  const applyThemeMaterials = () => {
    const isDark = currentTheme === "dark";
    scene.environment = isDark ? envBundle.darkEnv : envBundle.lightEnv;
    renderer.toneMappingExposure = isDark ? 1.12 : 1.04;

    chassisTitaniumMat.color.set(isDark ? "#262932" : "#CBD0D9");
    chassisTitaniumMat.envMapIntensity = isDark ? 1.55 : 1.22;
    brushedChromeMat.color.set(isDark ? "#E2E8F0" : "#B8C0CC");
    brushedChromeMat.envMapIntensity = isDark ? 1.75 : 1.32;
    darkAnodizedMat.color.set(isDark ? "#20242E" : "#282C36");
    rearSatinGlassMat.color.set(isDark ? "#141720" : "#252934");
    pedestalMat.color.set(isDark ? "#0C0E13" : "#E4E7EE");
    pedestalMat.envMapIntensity = isDark ? 1.3 : 0.95;
    shadowMat.opacity = isDark ? 0.78 : 0.42;

    keyboardDeckMat.map = isDark ? keyboardDarkTex : keyboardLightTex;
    keyboardDeckMat.needsUpdate = true;

    keyLight.intensity = isDark ? 2.1 : 1.85;
    rimLight.intensity = isDark ? 2.5 : 1.55;
    frontFill.intensity = isDark ? 0.65 : 0.9;
  };

  const updateAudioMeters = (t: number) => {
    if (currentRigMode !== "audio-hardware") return;

    const leftLevel =
      0.52 +
      Math.sin(t * 4.4) * 0.22 +
      Math.sin(t * 11.3) * 0.14 +
      Math.cos(t * 2.1) * 0.1;
    const rightLevel =
      0.48 +
      Math.cos(t * 4.1 + 0.6) * 0.22 +
      Math.sin(t * 9.8 + 1.2) * 0.15 +
      Math.sin(t * 2.5) * 0.1;

    const rows = 14;
    for (let i = 0; i < audioHandles.meterCount; i++) {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const frac = (row + 0.5) / rows;
      const level = col === 0 ? leftLevel : rightLevel;
      const active = frac <= level;

      meterDummy.position.copy(audioHandles.meterBasePositions[i]);
      meterDummy.scale.set(1, active ? 1.25 : 0.4, 1);
      meterDummy.updateMatrix();
      audioHandles.meterInstanced.setMatrixAt(i, meterDummy.matrix);

      // Studio monochrome silver-white LED palette (bright white active, crisp peak, dark inactive)
      if (active) {
        if (row >= 12) {
          meterColor.setRGB(1.0, 1.0, 1.0);
        } else {
          const b = 0.72 + (row / rows) * 0.26;
          meterColor.setRGB(b, b * 1.01, b * 1.03);
        }
      } else {
        meterColor.setRGB(0.12, 0.13, 0.16);
      }
      audioHandles.meterInstanced.setColorAt(i, meterColor);
    }
    audioHandles.meterInstanced.instanceMatrix.needsUpdate = true;
    if (audioHandles.meterInstanced.instanceColor) {
      audioHandles.meterInstanced.instanceColor.needsUpdate = true;
    }

    // Refresh OLED waveform at ~15Hz for fluid telemetry without canvas churn
    if (t - lastOledUpdate > 0.066 || lastOledUpdate < 0) {
      lastOledUpdate = t;
      paintAudioOled(audioHandles, t, currentTitle);
    }
  };

  const renderFrame = (dt: number, snap = false) => {
    if (isDisposed) return;

    if (!isReducedMotion) {
      elapsedSeconds += dt;
    }

    // Smooth inertia decay after drag release
    if (!isDragging && !isReducedMotion) {
      targetYaw += velYaw;
      targetPitch = THREE.MathUtils.clamp(targetPitch + velPitch, -0.42, 0.44);
      velYaw *= Math.pow(0.08, dt);
      velPitch *= Math.pow(0.08, dt);
      if (Math.abs(velYaw) < 0.0001) velYaw = 0;
      if (Math.abs(velPitch) < 0.0001) velPitch = 0;
    }

    // Decay kinetic spin transition smoothly to 0
    if (Math.abs(kineticSpinOffset) > 0.0005) {
      kineticSpinOffset *= snap ? 0 : Math.pow(0.008, dt);
    } else {
      kineticSpinOffset = 0;
    }

    const hoverYaw = !isDragging && isHovering && !isReducedMotion ? pointerHoverX * 0.14 : 0;
    const hoverPitch = !isDragging && isHovering && !isReducedMotion ? -pointerHoverY * 0.08 : 0;

    const damp = snap ? 1 : Math.min(1, dt * 8.2);
    currentYaw += (targetYaw + hoverYaw + kineticSpinOffset - currentYaw) * damp;
    currentPitch += (targetPitch + hoverPitch - currentPitch) * damp;

    // Gentle idle studio float on the hardware rig
    const floatY = isReducedMotion ? 0 : Math.sin(elapsedSeconds * 1.15) * 0.045;
    hardwarePivot.rotation.set(currentPitch, currentYaw, 0);
    hardwarePivot.position.y = floatY;

    // Subtle secondary phone hover in dual-laptop-phone mode (keeps clean clearance above syncRing)
    if (currentRigMode === "dual-laptop-phone") {
      dualPhone.position.y = 0.46 + (isReducedMotion ? 0 : Math.sin(elapsedSeconds * 1.45 + 1.1) * 0.042);
      syncRing.rotation.y = elapsedSeconds * 0.25;
    }

    // Pedestal sizing & framing per rig
    const framing = RIG_FRAMING[currentRigMode];
    pedestalGroup.position.y += (framing.pedestalY - pedestalGroup.position.y) * damp;
    const targetPedScale = framing.pedestalRadius;
    pedestalGroup.scale.x += (targetPedScale - pedestalGroup.scale.x) * damp;
    pedestalGroup.scale.z += (targetPedScale - pedestalGroup.scale.z) * damp;

    // Responsive camera framing so 4:3 showroom panels & mobile viewports never clip hardware edges
    camPosGoal.copy(framing.camPos);
    const aspect = camera.aspect;
    if (aspect < 1.52) {
      const pullBack = (1.52 / Math.max(aspect, 0.56) - 1) * 1.72;
      camPosGoal.z += pullBack;
    }

    camPosCurrent.lerp(camPosGoal, damp);
    camTargetCurrent.lerp(framing.camTarget, damp);
    camera.position.copy(camPosCurrent);
    camera.lookAt(camTargetCurrent);

    updateAudioMeters(elapsedSeconds);

    renderer.render(scene, camera);

    const now = performance.now();
    if (snap || now - lastMetricsMs > 260) {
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
    if (isDisposed || !isVisible || !isDocumentVisible || isReducedMotion) {
      stopLoop();
      return;
    }
    const rawDt = lastFrameMs > 0 ? (nowMs - lastFrameMs) / 1000 : 1 / 60;
    lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const instantFps = 1 / Math.max(rawDt, 0.001);
    fpsSmoothed = fpsSmoothed * 0.9 + Math.min(instantFps, 120) * 0.1;

    renderFrame(dt, false);
    rafId = window.requestAnimationFrame(tick);
  };

  const syncLoopState = () => {
    if (isDisposed) return;
    if (!isVisible || !isDocumentVisible) {
      stopLoop();
      return;
    }
    if (isReducedMotion) {
      stopLoop();
      renderFrame(0, true);
      return;
    }
    if (rafId !== 0) return;
    isRendering = true;
    lastFrameMs = performance.now();
    rafId = window.requestAnimationFrame(tick);
  };

  const onWebGLContextLost = (event: Event) => {
    event.preventDefault();
    stopLoop();
    onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onWebGLContextLost, false);

  // Hydrate initial screenshots & OLED
  loadImageIntoSlot(laptopSlot, options.laptopImage, currentTitle, () => {
    if (isReducedMotion) renderFrame(0, true);
  });
  loadImageIntoSlot(phoneSlot, options.phoneImage, currentTitle, () => {
    if (isReducedMotion) renderFrame(0, true);
  });
  loadBrandIcon(options.brandIcon);
  paintAudioOled(audioHandles, 0, currentTitle);

  // Render crisp initial frame immediately
  renderFrame(0, true);
  syncLoopState();

  return {
    setTheme(nextTheme: ThemeMode) {
      if (currentTheme === nextTheme) return;
      currentTheme = nextTheme;
      applyThemeMaterials();
      if (isReducedMotion) renderFrame(0, true);
    },

    setRigMode(nextMode: DeviceRigMode) {
      if (currentRigMode === nextMode) return;
      currentRigMode = nextMode;
      for (const mode of Object.keys(rigMap) as DeviceRigMode[]) {
        rigMap[mode].visible = mode === nextMode;
      }
      const f = RIG_FRAMING[nextMode];
      targetYaw = f.defaultYaw;
      targetPitch = f.defaultPitch;
      velYaw = 0;
      velPitch = 0;
      // Kinetic 180°/360° hardware entrance turn on rig switch
      if (!isReducedMotion) {
        kineticSpinOffset = Math.PI * 0.65;
      }
      if (nextMode === "audio-hardware") {
        paintAudioOled(audioHandles, elapsedSeconds, currentTitle);
      }
      if (isReducedMotion) renderFrame(0, true);
      publishTelemetry(isRendering);
    },

    setScreens(
      projectTitle: string,
      laptopImage?: DeviceScreenInput,
      phoneImage?: DeviceScreenInput,
      brandIcon?: string
    ) {
      const prevLaptop = laptopSlot.currentSrc;
      const prevPhone = phoneSlot.currentSrc;
      currentTitle = projectTitle;

      loadImageIntoSlot(laptopSlot, laptopImage, projectTitle, () => {
        if (isReducedMotion) renderFrame(0, true);
      });
      loadImageIntoSlot(phoneSlot, phoneImage, projectTitle, () => {
        if (isReducedMotion) renderFrame(0, true);
      });
      loadBrandIcon(brandIcon);

      if (currentRigMode === "audio-hardware") {
        paintAudioOled(audioHandles, elapsedSeconds, projectTitle);
      }

      // Subtle kinetic 25° turn when switching project screenshots
      const screenChanged =
        (laptopImage?.src ?? null) !== prevLaptop ||
        (phoneImage?.src ?? null) !== prevPhone;
      if (screenChanged && !isReducedMotion) {
        kineticSpinOffset += THREE.MathUtils.degToRad(24);
      }
    },

    setVisible(visible: boolean) {
      if (isVisible === visible) return;
      isVisible = visible;
      syncLoopState();
    },

    setDocumentVisible(visible: boolean) {
      if (isDocumentVisible === visible) return;
      isDocumentVisible = visible;
      syncLoopState();
    },

    setReducedMotion(reduced: boolean) {
      isReducedMotion = reduced;
      syncLoopState();
    },

    resetView() {
      const f = RIG_FRAMING[currentRigMode];
      targetYaw = f.defaultYaw;
      targetPitch = f.defaultPitch;
      velYaw = 0;
      velPitch = 0;
      kineticSpinOffset = 0;
      if (isReducedMotion) renderFrame(0, true);
    },

    resize(width: number, height: number) {
      if (isDisposed || width <= 0 || height <= 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getOptimalDpr());
      renderer.setSize(width, height, false);
      if (isReducedMotion) renderFrame(0, true);
    },

    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      stopLoop();

      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUpOrCancel);
      canvas.removeEventListener("pointercancel", onPointerUpOrCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("dblclick", onDoubleClick);
      canvas.removeEventListener("webglcontextlost", onWebGLContextLost);

      for (const g of disposablesGeo) g.dispose();
      for (const m of disposablesMat) m.dispose();
      for (const t of disposablesTex) t.dispose();
      envBundle.dispose();
      renderer.dispose();

      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
