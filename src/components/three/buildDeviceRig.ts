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
  phoneTrioImages?: DeviceScreenInput[];
  activePhoneIndex?: number;
  onSelectPhoneIndex?: (index: number) => void;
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
    brandIcon?: string,
    phoneTrioImages?: DeviceScreenInput[]
  ) => void;
  setActivePhoneIndex: (index: number) => void;
  setOnSelectPhoneIndex: (handler?: (index: number) => void) => void;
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
  pullBackFactor: number;
}

const RIG_FRAMING: Record<DeviceRigMode, RigFraming> = {
  laptop: {
    camPos: new THREE.Vector3(0, 1.12, 5.55),
    camTarget: new THREE.Vector3(0, 0.3, 0),
    defaultYaw: -0.22,
    defaultPitch: 0.05,
    pedestalY: -0.62,
    pedestalRadius: 2.38,
    pullBackFactor: 1.72,
  },
  phone: {
    camPos: new THREE.Vector3(0, 0.26, 4.25),
    camTarget: new THREE.Vector3(0, 0.12, 0),
    defaultYaw: -0.18,
    defaultPitch: 0.03,
    pedestalY: -1.26,
    pedestalRadius: 1.48,
    pullBackFactor: 1.45,
  },
  "phone-trio": {
    camPos: new THREE.Vector3(0, 0.26, 6.2),
    camTarget: new THREE.Vector3(0, 0.02, 0.08),
    defaultYaw: 0.0,
    defaultPitch: 0.03,
    pedestalY: -1.42,
    pedestalRadius: 2.58,
    pullBackFactor: 2.05,
  },
  "dual-laptop-phone": {
    camPos: new THREE.Vector3(0.0, 1.08, 6.85),
    camTarget: new THREE.Vector3(0.02, 0.28, 0.04),
    defaultYaw: -0.1,
    defaultPitch: 0.05,
    pedestalY: -0.66,
    pedestalRadius: 2.68,
    pullBackFactor: 1.78,
  },
  "audio-hardware": {
    camPos: new THREE.Vector3(0, 1.54, 5.32),
    camTarget: new THREE.Vector3(0, 0.04, 0.04),
    defaultYaw: -0.18,
    defaultPitch: 0.08,
    pedestalY: -0.54,
    pedestalRadius: 2.28,
    pullBackFactor: 1.72,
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
      size * 0.04,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0.64)");
    grad.addColorStop(0.42, "rgba(0, 0, 0, 0.30)");
    grad.addColorStop(0.76, "rgba(0, 0, 0, 0.08)");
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
 * Creates a clean monochrome radial cyclorama studio spotlight glow behind the hardware.
 */
function createStageGlowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
    grad.addColorStop(0.0, "rgba(242, 247, 255, 0.44)");
    grad.addColorStop(0.28, "rgba(203, 218, 238, 0.22)");
    grad.addColorStop(0.62, "rgba(138, 156, 182, 0.06)");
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
 * Generates a razor-sharp procedural Natural Titanium / Space Silver laptop keyboard
 * and Force Touch glass trackpad deck texture so the chassis pops in both themes.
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
    // Natural Titanium machined aluminum deck surface (bright & crisp, never pitch black!)
    const deckGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isDark) {
      deckGrad.addColorStop(0, "#BCC6D5");
      deckGrad.addColorStop(0.5, "#B0BACB");
      deckGrad.addColorStop(1, "#A3AEC0");
    } else {
      deckGrad.addColorStop(0, "#D3DAE5");
      deckGrad.addColorStop(0.5, "#C7CFD9");
      deckGrad.addColorStop(1, "#BAC3D0");
    }
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle machined perimeter highlight bevel
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Precision laser-drilled speaker grille micro-dots flanking keyboard
    ctx.fillStyle = "rgba(18, 22, 30, 0.44)";
    for (const startX of [48, 916]) {
      for (let gx = 0; gx < 60; gx += 7) {
        for (let gy = 56; gy < 372; gy += 7) {
          ctx.beginPath();
          ctx.arc(startX + gx, gy, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Recessed anodized black keyboard well
    const wellX = 124;
    const wellY = 48;
    const wellW = 776;
    const wellH = 338;
    drawRoundedRectPath(ctx, wellX, wellY, wellW, wellH, 14);
    ctx.fillStyle = "#111319";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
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
        ctx.fillStyle = "#1B1F28";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Crisp backlit silver-white top edge specular line
        ctx.fillStyle = "rgba(226,232,240,0.14)";
        ctx.fillRect(curX + 5, curY + 3, Math.max(4, keyW - 10), 2.2);

        curX += keyW + gap;
      }
      curY += row.h + gap;
    }

    // Precision machined Force Touch glass trackpad
    const tpW = 354;
    const tpH = 224;
    const tpX = (w - tpW) / 2;
    const tpY = 414;
    drawRoundedRectPath(ctx, tpX, tpY, tpW, tpH, 16);
    ctx.fillStyle = isDark ? "#9CA7B8" : "#B4BDCB";
    ctx.fill();
    ctx.strokeStyle = "rgba(15,23,42,0.28)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws an aspect-fit (`contain`) screenshot onto the dedicated high-res OLED screen canvas
 * so zero UI pixels get stretched or cropped, at vivid full-sRGB clarity.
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
    const padX = aspect === "phone" ? 6 : 12;
    const padTop = aspect === "phone" ? 50 : 12;
    const padBottom = aspect === "phone" ? 20 : 12;
    const availW = w - padX * 2;
    const availH = h - padTop - padBottom;

    if (aspect === "phone") {
      ctx.fillStyle = "#090B10";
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

    // Subtle crisp glass anti-reflective edge sheen
    const sheen = ctx.createLinearGradient(0, 0, w * 0.55, h * 0.35);
    sheen.addColorStop(0, "rgba(255,255,255,0.05)");
    sheen.addColorStop(0.45, "rgba(255,255,255,0.0)");
    sheen.addColorStop(1, "rgba(0,0,0,0.0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Crisp Obsidian monochrome studio placeholder while screenshot loads
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#12151D");
    grad.addColorStop(1, "#080A0F");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    ctx.fillStyle = "#F8FAFC";
    ctx.font =
      aspect === "phone"
        ? "600 32px 'Space Grotesk', sans-serif"
        : "600 44px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(fallbackTitle.slice(0, 32), w / 2, h / 2 - 12);

    ctx.fillStyle = "#CBD5E1";
    ctx.font =
      aspect === "phone"
        ? "400 22px 'JetBrains Mono', monospace"
        : "400 26px 'JetBrains Mono', monospace";
    ctx.fillText(fallbackLabel.toUpperCase().slice(0, 36), w / 2, h / 2 + 34);
  }

  ctx.restore();
  texture.needsUpdate = true;
}

/**
 * Draws the live angled OLED telemetry display for MicMusicMixer audio hardware.
 */
function paintAudioOled(handles: AudioRigHandles, t: number, projectTitle: string) {
  const { oledCanvas, oledCtx, oledTexture, brandImg } = handles;
  if (!oledCtx) return;
  const ctx = oledCtx;
  const w = oledCanvas.width;
  const h = oledCanvas.height;

  ctx.fillStyle = "#05070B";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(226,232,240,0.24)";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, w - 28, h - 28);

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

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 40px 'Space Grotesk', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(projectTitle || "MicMusicMixer", titleOffsetX, 72);

  ctx.fillStyle = "#CBD5E1";
  ctx.font = "500 22px 'JetBrains Mono', monospace";
  ctx.fillText("48kHz WASAPI · ONNX DirectML · RVC v2", titleOffsetX, 106);

  ctx.fillStyle = "rgba(255,255,255,0.14)";
  drawRoundedRectPath(ctx, w - 242, 40, 198, 42, 8);
  ctx.fill();
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "600 20px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("GPU · 0-LATENCY", w - 143, 68);

  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(42, 134, w - 84, 2);

  const waveTop = 160;
  const waveH = 148;
  const waveMid = waveTop + waveH / 2;
  const waveLeft = 44;
  const waveW = w - 88;

  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(waveLeft, waveMid);
  ctx.lineTo(waveLeft + waveW, waveMid);
  ctx.moveTo(waveLeft, waveTop + 26);
  ctx.lineTo(waveLeft + waveW, waveTop + 26);
  ctx.moveTo(waveLeft, waveTop + waveH - 26);
  ctx.lineTo(waveLeft + waveW, waveTop + waveH - 26);
  ctx.stroke();

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3.4;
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

  ctx.strokeStyle = "rgba(186,230,253,0.58)";
  ctx.lineWidth = 2.2;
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

  const dbVal = (-11.2 + Math.sin(t * 2.6) * 2.4).toFixed(1);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(42, 330, w - 84, 2);

  ctx.textAlign = "left";
  ctx.fillStyle = "#E2E8F0";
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
  let currentActivePhoneIndex = ((options.activePhoneIndex ?? 0) % 3 + 3) % 3;
  let onSelectPhoneHandler = options.onSelectPhoneIndex;
  let isReducedMotion = options.reducedMotion;
  let isVisible = true;
  let isDocumentVisible = typeof document !== "undefined" ? !document.hidden : true;
  let isDisposed = false;

  // ── WebGL Renderer ──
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
  renderer.toneMappingExposure = currentTheme === "dark" ? 1.22 : 1.06;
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
  const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 45);
  renderer.setSize(initW, initH, false);

  // ── Apple Keynote Studio Product Photography Lighting ──
  const keyLight = new THREE.DirectionalLight("#FFFFFF", currentTheme === "dark" ? 2.65 : 2.15);
  keyLight.position.set(5.2, 6.8, 6.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#E6F2FF", currentTheme === "dark" ? 3.4 : 2.0);
  rimLight.position.set(-5.6, 4.2, -5.2);
  scene.add(rimLight);

  const frontFill = new THREE.DirectionalLight("#E2E8F0", currentTheme === "dark" ? 1.4 : 1.2);
  frontFill.position.set(4.0, 1.8, 6.5);
  scene.add(frontFill);

  const hemiLight = new THREE.HemisphereLight(
    "#EEF4FF",
    "#334155",
    currentTheme === "dark" ? 0.88 : 0.95
  );
  scene.add(hemiLight);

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

  // ── Apple Keynote Machined Natural Titanium & Mirror-Chamfered Silver Materials ──
  const chassisTitaniumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#C8D0DC" : "#C0C8D6",
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
      envMapIntensity: currentTheme === "dark" ? 1.75 : 1.35,
    })
  );

  const brushedChromeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#F1F5F9" : "#D6DFEB",
      metalness: 0.96,
      roughness: 0.09,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: currentTheme === "dark" ? 2.0 : 1.45,
    })
  );

  const gunmetalTitaniumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#768194" : "#566072",
      metalness: 0.86,
      roughness: 0.24,
      clearcoat: 0.48,
      clearcoatRoughness: 0.16,
      envMapIntensity: currentTheme === "dark" ? 1.65 : 1.25,
    })
  );

  const blackGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: "#0A0C12",
      metalness: 0.12,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.45,
    })
  );

  const rearSatinGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#545E70" : "#6E788A",
      metalness: 0.45,
      roughness: 0.26,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.4,
    })
  );

  const pedestalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: currentTheme === "dark" ? "#222836" : "#E5E9F0",
      metalness: 0.68,
      roughness: 0.22,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
      envMapIntensity: currentTheme === "dark" ? 1.5 : 1.05,
    })
  );

  // Keyboard texture (Natural Titanium aluminum deck with crisp dark keycaps)
  const keyboardDarkTex = trackTex(createKeyboardDeckTexture("dark"));
  const keyboardLightTex = trackTex(createKeyboardDeckTexture("light"));
  keyboardDarkTex.anisotropy = maxAnisotropy;
  keyboardLightTex.anisotropy = maxAnisotropy;

  const keyboardDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: currentTheme === "dark" ? keyboardDarkTex : keyboardLightTex,
      roughness: 0.36,
      metalness: 0.42,
      envMapIntensity: 1.05,
    })
  );

  // ── Aspect-Fit Vivid Full-sRGB OLED Screen Texture Slots ──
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
  const trioSlots: [ScreenCanvasSlot, ScreenCanvasSlot, ScreenCanvasSlot] = [
    createSlot("phone"),
    createSlot("phone"),
    createSlot("phone"),
  ];

  // Full-luminance un-washed OLED display material (toneMapped: false preserves crisp app UI contrast!)
  const createOledScreenMat = (slot: ScreenCanvasSlot) =>
    trackMat(
      new THREE.MeshBasicMaterial({
        map: slot.texture,
        toneMapped: false,
      })
    );

  const laptopScreenMat = createOledScreenMat(laptopSlot);
  const phoneScreenMat = createOledScreenMat(phoneSlot);
  const trioScreenMats: [
    THREE.MeshBasicMaterial,
    THREE.MeshBasicMaterial,
    THREE.MeshBasicMaterial
  ] = [
    createOledScreenMat(trioSlots[0]),
    createOledScreenMat(trioSlots[1]),
    createOledScreenMat(trioSlots[2]),
  ];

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

  // ── Build Sculpted Natural-Titanium Hardware Assemblies ──

  const buildLaptopAssembly = (): THREE.Group => {
    const group = new THREE.Group();

    // Chamfered Natural Titanium unibody base deck
    const baseGeo = trackGeo(new RoundedBoxGeometry(3.28, 0.11, 2.22, 5, 0.044));
    const baseMesh = new THREE.Mesh(baseGeo, chassisTitaniumMat);
    baseMesh.position.set(0, 0, 0);
    group.add(baseMesh);

    // Bright mirror-chrome upper base chamfer accent strip
    const baseTrimGeo = trackGeo(new RoundedBoxGeometry(3.29, 0.014, 2.23, 3, 0.008));
    const baseTrim = new THREE.Mesh(baseTrimGeo, brushedChromeMat);
    baseTrim.position.set(0, 0.044, 0);
    group.add(baseTrim);

    // Front thumb scoop lip
    const scoopGeo = trackGeo(new RoundedBoxGeometry(0.56, 0.032, 0.052, 2, 0.01));
    const scoopMesh = new THREE.Mesh(scoopGeo, gunmetalTitaniumMat);
    scoopMesh.position.set(0, 0.034, 1.1);
    group.add(scoopMesh);

    // Top keyboard + trackpad deck plane
    const deckGeo = trackGeo(new THREE.PlaneGeometry(3.08, 2.04));
    deckGeo.rotateX(-Math.PI / 2);
    const deckMesh = new THREE.Mesh(deckGeo, keyboardDeckMat);
    deckMesh.position.set(0, 0.057, 0.01);
    group.add(deckMesh);

    // Rear precision hinge barrel
    const hingeGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 2.12, 24));
    hingeGeo.rotateZ(Math.PI / 2);
    const hingeMesh = new THREE.Mesh(hingeGeo, gunmetalTitaniumMat);
    hingeMesh.position.set(0, 0.06, -1.07);
    group.add(hingeMesh);

    // Display lid assembly pivoted cleanly at 106° open angle (16° back from vertical)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.06, -1.07);
    lidPivot.rotation.x = -THREE.MathUtils.degToRad(16);
    group.add(lidPivot);

    const lidH = 2.1;
    const lidCenterY = lidH / 2 + 0.03;

    // Razor-thin Natural Titanium display lid shell
    const lidGeo = trackGeo(new RoundedBoxGeometry(3.26, lidH, 0.068, 5, 0.032));
    const lidMesh = new THREE.Mesh(lidGeo, chassisTitaniumMat);
    lidMesh.position.set(0, lidCenterY, 0);
    lidPivot.add(lidMesh);

    // Mirror-chrome chamfered front bezel frame rim (pops brightly against obsidian!)
    const lidRimGeo = trackGeo(new RoundedBoxGeometry(3.275, lidH + 0.014, 0.018, 4, 0.018));
    const lidRim = new THREE.Mesh(lidRimGeo, brushedChromeMat);
    lidRim.position.set(0, lidCenterY, 0.022);
    lidPivot.add(lidRim);

    // Glossy edge-to-edge black glass display bezel
    const bezelGeo = trackGeo(new RoundedBoxGeometry(3.16, 2.0, 0.014, 3, 0.014));
    const bezelMesh = new THREE.Mesh(bezelGeo, blackGlassMat);
    bezelMesh.position.set(0, lidCenterY, 0.032);
    lidPivot.add(bezelMesh);

    // Subtle webcam pill lens dot
    const camGeo = trackGeo(new THREE.CircleGeometry(0.018, 16));
    const camMesh = new THREE.Mesh(camGeo, brushedChromeMat);
    camMesh.position.set(0, lidCenterY + 0.96, 0.041);
    lidPivot.add(camMesh);

    // Vivid 16:10 OLED Screen Plane
    const screenGeo = trackGeo(new THREE.PlaneGeometry(3.02, 1.885));
    const screenMesh = new THREE.Mesh(screenGeo, laptopScreenMat);
    screenMesh.position.set(0, lidCenterY - 0.012, 0.041);
    lidPivot.add(screenMesh);

    // Machined rear lid mirror-chrome emblem (visible on 360° orbit!)
    const emblemGeo = trackGeo(new THREE.OctahedronGeometry(0.17, 0));
    emblemGeo.scale(1, 1, 0.08);
    const emblemMesh = new THREE.Mesh(emblemGeo, brushedChromeMat);
    emblemMesh.position.set(0, lidCenterY + 0.04, -0.037);
    lidPivot.add(emblemMesh);

    return group;
  };

  const buildPhoneAssembly = (
    screenMat: THREE.Material,
    trioIndex?: number
  ): THREE.Group => {
    const group = new THREE.Group();

    // Sculpted Natural Titanium unibody chassis
    const bodyGeo = trackGeo(new RoundedBoxGeometry(1.18, 2.42, 0.126, 5, 0.058));
    const bodyMesh = new THREE.Mesh(bodyGeo, chassisTitaniumMat);
    group.add(bodyMesh);

    // Bright mirror-chamfered platinum outer front & rear frame rails
    const frontRimGeo = trackGeo(new RoundedBoxGeometry(1.192, 2.432, 0.022, 4, 0.055));
    const frontRim = new THREE.Mesh(frontRimGeo, brushedChromeMat);
    frontRim.position.set(0, 0, 0.042);
    group.add(frontRim);

    const rearRim = new THREE.Mesh(frontRimGeo, brushedChromeMat);
    rearRim.position.set(0, 0, -0.042);
    group.add(rearRim);

    // Side metallic hardware buttons (power right, action + volume left)
    const powerGeo = trackGeo(new RoundedBoxGeometry(0.026, 0.28, 0.038, 2, 0.008));
    const powerMesh = new THREE.Mesh(powerGeo, brushedChromeMat);
    powerMesh.position.set(0.598, 0.22, 0);
    group.add(powerMesh);

    const actionGeo = trackGeo(new RoundedBoxGeometry(0.024, 0.11, 0.038, 2, 0.008));
    const actionMesh = new THREE.Mesh(actionGeo, brushedChromeMat);
    actionMesh.position.set(-0.598, 0.58, 0);
    group.add(actionMesh);

    const volGeo = trackGeo(new RoundedBoxGeometry(0.024, 0.2, 0.038, 2, 0.008));
    const volUp = new THREE.Mesh(volGeo, brushedChromeMat);
    volUp.position.set(-0.598, 0.32, 0);
    const volDown = new THREE.Mesh(volGeo, brushedChromeMat);
    volDown.position.set(-0.598, 0.05, 0);
    group.add(volUp, volDown);

    // Edge-to-edge black glass front plate
    const frontGlassGeo = trackGeo(new RoundedBoxGeometry(1.1, 2.34, 0.014, 4, 0.044));
    const frontGlass = new THREE.Mesh(frontGlassGeo, blackGlassMat);
    frontGlass.position.set(0, 0, 0.06);
    group.add(frontGlass);

    // Crisp 9:19.5 Portrait OLED Screen Plane
    const screenGeo = trackGeo(new THREE.PlaneGeometry(1.035, 2.23));
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0, 0.069);
    group.add(screenMesh);

    // Sleek top pill camera island cleanly above screen header
    const pillGeo = trackGeo(new RoundedBoxGeometry(0.22, 0.04, 0.008, 3, 0.018));
    const pillMesh = new THREE.Mesh(pillGeo, blackGlassMat);
    pillMesh.position.set(0, 1.07, 0.072);
    group.add(pillMesh);

    const frontLensGeo = trackGeo(new THREE.CircleGeometry(0.012, 14));
    const frontLens = new THREE.Mesh(frontLensGeo, brushedChromeMat);
    frontLens.position.set(0.056, 1.07, 0.077);
    group.add(frontLens);

    // Rear frosted Natural Titanium satin glass backplate
    const backGlassGeo = trackGeo(new RoundedBoxGeometry(1.09, 2.33, 0.012, 4, 0.044));
    const backGlass = new THREE.Mesh(backGlassGeo, rearSatinGlassMat);
    backGlass.position.set(0, 0, -0.061);
    group.add(backGlass);

    // Rear flagship triple-lens camera plateau (gleams on 360° orbit inspection)
    const plateauGeo = trackGeo(new RoundedBoxGeometry(0.47, 0.49, 0.036, 4, 0.068));
    const plateau = new THREE.Mesh(plateauGeo, gunmetalTitaniumMat);
    plateau.position.set(-0.22, 0.76, -0.076);
    group.add(plateau);

    const lensRingGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.094, 0.034, 24));
    lensRingGeo.rotateX(Math.PI / 2);
    const lensGlassGeo = trackGeo(new THREE.CircleGeometry(0.068, 20));

    const lensCoords: Array<[number, number]> = [
      [-0.31, 0.87],
      [-0.31, 0.65],
      [-0.12, 0.76],
    ];
    for (const [lx, ly] of lensCoords) {
      const ring = new THREE.Mesh(lensRingGeo, brushedChromeMat);
      ring.position.set(lx, ly, -0.096);
      const glass = new THREE.Mesh(lensGlassGeo, blackGlassMat);
      glass.rotation.y = Math.PI;
      glass.position.set(lx, ly, -0.114);
      group.add(ring, glass);
    }

    if (typeof trioIndex === "number") {
      group.userData.trioPhoneIndex = trioIndex;
      group.traverse((child) => {
        child.userData.trioPhoneIndex = trioIndex;
      });
    }

    return group;
  };

  const buildAudioHardwareAssembly = (): AudioRigHandles => {
    const group = new THREE.Group();

    // Sculpted trapezoidal studio desktop console wedge (Brushed Gunmetal Titanium + Natural Titanium faceplate)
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
    wedgeGeo.translate(0, 0, -1.48);
    wedgeGeo.rotateY(-Math.PI / 2);
    const wedgeMesh = new THREE.Mesh(wedgeGeo, gunmetalTitaniumMat);
    wedgeMesh.position.y = -0.34;
    group.add(wedgeMesh);

    // Twin machined bright Natural Titanium side cheek plates
    const cheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(profile, {
        depth: 0.082,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.018,
        bevelSegments: 4,
      })
    );
    cheekGeo.translate(0, 0, -0.041);
    cheekGeo.rotateY(-Math.PI / 2);
    const leftCheek = new THREE.Mesh(cheekGeo, chassisTitaniumMat);
    leftCheek.position.set(-1.55, -0.34, 0);
    const rightCheek = new THREE.Mesh(cheekGeo, chassisTitaniumMat);
    rightCheek.position.set(1.55, -0.34, 0);
    group.add(leftCheek, rightCheek);

    // Sloped control surface group aligned exactly with the top inclined plane
    const slopeAngle = Math.atan2(0.54, 1.96);
    const deckGroup = new THREE.Group();
    deckGroup.position.set(0, -0.34 + 0.57 + 0.046, 0);
    deckGroup.rotation.x = slopeAngle;
    group.add(deckGroup);

    // Bright machined Natural Titanium top faceplate bezel (makes the entire console gleam!)
    const faceplateGeo = trackGeo(new RoundedBoxGeometry(2.94, 0.016, 1.96, 3, 0.01));
    const faceplateMesh = new THREE.Mesh(faceplateGeo, chassisTitaniumMat);
    faceplateMesh.position.set(0, 0.002, 0);
    deckGroup.add(faceplateMesh);

    // Recessed glossy OLED screen bezel on upper-left deck
    const oledBezelGeo = trackGeo(new RoundedBoxGeometry(1.68, 0.028, 0.74, 3, 0.014));
    const oledBezel = new THREE.Mesh(oledBezelGeo, blackGlassMat);
    oledBezel.position.set(-0.56, 0.016, -0.44);
    deckGroup.add(oledBezel);

    const oledCanvas = document.createElement("canvas");
    oledCanvas.width = 1024;
    oledCanvas.height = 430;
    const oledTexture = trackTex(new THREE.CanvasTexture(oledCanvas));
    oledTexture.colorSpace = THREE.SRGBColorSpace;
    oledTexture.anisotropy = maxAnisotropy;

    const oledMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: oledTexture,
        toneMapped: false,
      })
    );
    const oledPlaneGeo = trackGeo(new THREE.PlaneGeometry(1.58, 0.65));
    oledPlaneGeo.rotateX(-Math.PI / 2);
    const oledMesh = new THREE.Mesh(oledPlaneGeo, oledMat);
    oledMesh.position.set(-0.56, 0.032, -0.44);
    deckGroup.add(oledMesh);

    // Stereo LED Level Meter Array (2 columns × 14 studio silver-white bars inside dark recessed bay)
    const meterBayGeo = trackGeo(new RoundedBoxGeometry(0.42, 0.018, 0.72, 2, 0.008));
    const meterBay = new THREE.Mesh(meterBayGeo, blackGlassMat);
    meterBay.position.set(0.52, 0.012, -0.44);
    deckGroup.add(meterBay);

    const meterCols = 2;
    const meterRows = 14;
    const meterCount = meterCols * meterRows;
    const barGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.016, 0.026));
    const barMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#FFFFFF",
        toneMapped: false,
      })
    );
    const meterInstanced = new THREE.InstancedMesh(barGeo, barMat, meterCount);
    const meterBasePositions: THREE.Vector3[] = [];
    const dummy = new THREE.Object3D();
    const initBarColor = new THREE.Color(0.22, 0.24, 0.28);
    let idx = 0;
    for (let col = 0; col < meterCols; col++) {
      for (let row = 0; row < meterRows; row++) {
        const px = 0.44 + col * 0.16;
        const pz = -0.14 - row * 0.044;
        const pos = new THREE.Vector3(px, 0.024, pz);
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

    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#FFFFFF",
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
      })
    );
    const notchMat = trackMat(new THREE.MeshBasicMaterial({ color: "#0B0D12" }));

    const smallBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.104, 0.11, 0.125, 28));
    const smallCapGeo = trackGeo(new THREE.CylinderGeometry(0.098, 0.104, 0.018, 28));
    const smallNotchGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.012, 0.052));
    const smallHaloGeo = trackGeo(new THREE.RingGeometry(0.126, 0.146, 32));
    smallHaloGeo.rotateX(-Math.PI / 2);

    const heroBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.198, 0.21, 0.16, 32));
    const heroCapGeo = trackGeo(new THREE.CylinderGeometry(0.185, 0.198, 0.018, 32));
    const heroNotchGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.012, 0.1));
    const heroHaloGeo = trackGeo(new THREE.RingGeometry(0.228, 0.25, 36));
    heroHaloGeo.rotateX(-Math.PI / 2);

    const addRotaryKnob = (
      x: number,
      z: number,
      isHero: boolean,
      angleRad: number,
      withHalo = false
    ) => {
      const kGroup = new THREE.Group();
      kGroup.position.set(x, 0.014, z);
      const height = isHero ? 0.16 : 0.125;
      const radius = isHero ? 0.21 : 0.11;

      if (withHalo) {
        const halo = new THREE.Mesh(isHero ? heroHaloGeo : smallHaloGeo, haloMat);
        halo.position.y = 0.008;
        kGroup.add(halo);
      }

      const barrel = new THREE.Mesh(isHero ? heroBarrelGeo : smallBarrelGeo, gunmetalTitaniumMat);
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
    const faderSlotGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.014, 0.7));
    const faderCapGeo = trackGeo(new RoundedBoxGeometry(0.17, 0.08, 0.115, 3, 0.016));
    const faderXs = [-1.14, -0.76];
    const faderZs = [0.36, 0.52];
    for (let i = 0; i < faderXs.length; i++) {
      const slot = new THREE.Mesh(faderSlotGeo, blackGlassMat);
      slot.position.set(faderXs[i], 0.012, 0.44);
      const cap = new THREE.Mesh(faderCapGeo, brushedChromeMat);
      cap.position.set(faderXs[i], 0.054, faderZs[i]);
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

  // ── Master Interactive Rig Pivot + Studio Pedestal + Radial Cyclorama Spotlight ──
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  // Subtle radial studio spotlight cyclorama glow directly behind hardware
  const stageGlowTex = trackTex(createStageGlowTexture());
  const stageGlowGeo = trackGeo(new THREE.PlaneGeometry(7.2, 5.8));
  const stageGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: stageGlowTex,
      transparent: true,
      opacity: currentTheme === "dark" ? 0.72 : 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  const stageGlowMesh = new THREE.Mesh(stageGlowGeo, stageGlowMat);
  stageGlowMesh.position.set(0, 0.22, -2.55);
  scene.add(stageGlowMesh);

  // Sculpted circular studio pedestal + mirror-platinum collar + subtle outer ring + soft contact shadow
  const pedestalGroup = new THREE.Group();
  stageRoot.add(pedestalGroup);

  const pedestalCylGeo = trackGeo(new THREE.CylinderGeometry(1, 1.04, 0.085, 64));
  const pedestalMesh = new THREE.Mesh(pedestalCylGeo, pedestalMat);
  pedestalGroup.add(pedestalMesh);

  const collarGeo = trackGeo(new THREE.TorusGeometry(1.005, 0.009, 12, 96));
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, brushedChromeMat);
  collarMesh.position.y = 0.044;
  pedestalGroup.add(collarMesh);

  const outerFloorRingGeo = trackGeo(new THREE.TorusGeometry(1.16, 0.0035, 8, 96));
  outerFloorRingGeo.rotateX(Math.PI / 2);
  const outerFloorRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: currentTheme === "dark" ? "#94A3B8" : "#64748B",
      transparent: true,
      opacity: currentTheme === "dark" ? 0.28 : 0.22,
    })
  );
  const outerFloorRing = new THREE.Mesh(outerFloorRingGeo, outerFloorRingMat);
  outerFloorRing.position.y = -0.036;
  pedestalGroup.add(outerFloorRing);

  const shadowTex = trackTex(createContactShadowTexture());
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: currentTheme === "dark" ? 0.72 : 0.38,
      depthWrite: false,
    })
  );
  const shadowPlaneGeo = trackGeo(new THREE.PlaneGeometry(1.9, 1.9));
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowMat);
  shadowPlane.position.y = 0.046;
  pedestalGroup.add(shadowPlane);

  // Floating Hardware Pivot (gets pointer drag + hover tilt + gentle turntable breathing)
  const hardwarePivot = new THREE.Group();
  stageRoot.add(hardwarePivot);

  // Build all 5 rig assemblies once (instant zero-jank rig switching!)
  const soloLaptopRig = buildLaptopAssembly();
  soloLaptopRig.position.set(0, -0.51, 0.15);

  const soloPhoneRig = buildPhoneAssembly(phoneScreenMat);
  soloPhoneRig.position.set(0, 0.12, 0);

  // ── NEW FLAGSHIP `phone-trio` HERO RIG (3 Large Sculpted Natural-Titanium Smartphones!) ──
  const phoneTrioRig = new THREE.Group();
  const trioPhones: [THREE.Group, THREE.Group, THREE.Group] = [
    buildPhoneAssembly(trioScreenMats[0], 0),
    buildPhoneAssembly(trioScreenMats[1], 1),
    buildPhoneAssembly(trioScreenMats[2], 2),
  ];
  for (const p of trioPhones) {
    phoneTrioRig.add(p);
  }

  // Computes curved Apple-Keynote fan target transform for phone index `i` given active center index
  const getTrioSlotTransform = (phoneIdx: number, activeIdx: number) => {
    const rel = ((phoneIdx - activeIdx) % 3 + 3) % 3;
    // rel === 0: Center Hero Phone (LARGE, dominant front-and-center)
    // rel === 1: Right Flanking Phone (angled inward)
    // rel === 2: Left Flanking Phone (angled inward)
    if (rel === 0) {
      return {
        x: 0.0,
        y: 0.05,
        z: 0.62,
        rotX: -0.03,
        rotY: 0.0,
        scale: 1.08,
      };
    }
    if (rel === 1) {
      return {
        x: 1.42,
        y: -0.04,
        z: -0.22,
        rotX: -0.02,
        rotY: -THREE.MathUtils.degToRad(24),
        scale: 0.88,
      };
    }
    return {
      x: -1.42,
      y: -0.04,
      z: -0.22,
      rotX: -0.02,
      rotY: THREE.MathUtils.degToRad(24),
      scale: 0.88,
    };
  };

  // Snap trio phones into initial curved hero fan
  for (let i = 0; i < 3; i++) {
    const tf = getTrioSlotTransform(i, currentActivePhoneIndex);
    trioPhones[i].position.set(tf.x, tf.y, tf.z);
    trioPhones[i].rotation.set(tf.rotX, tf.rotY, 0);
    trioPhones[i].scale.setScalar(tf.scale);
  }

  const dualRig = new THREE.Group();
  const dualLaptop = buildLaptopAssembly();
  dualLaptop.scale.setScalar(0.78);
  dualLaptop.position.set(-0.46, -0.56, -0.24);
  dualLaptop.rotation.y = 0.22;

  const dualPhone = buildPhoneAssembly(phoneScreenMat);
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
    "phone-trio": phoneTrioRig,
    "dual-laptop-phone": dualRig,
    "audio-hardware": audioHandles.group,
  };

  for (const mode of Object.keys(rigMap) as DeviceRigMode[]) {
    rigMap[mode].visible = mode === currentRigMode;
    hardwarePivot.add(rigMap[mode]);
  }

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

  const loadPhoneTrioScreens = (
    title: string,
    trioImages?: DeviceScreenInput[],
    fallbackPhone?: DeviceScreenInput
  ) => {
    for (let i = 0; i < 3; i++) {
      const imgInput = trioImages?.[i] ?? trioImages?.[0] ?? fallbackPhone;
      loadImageIntoSlot(trioSlots[i], imgInput, title, () => {
        if (isReducedMotion) renderFrame(0, true);
      });
    }
  };

  // ── Orbit, Inertia, Turntable Breathing, Raycast Click & Transition State ──
  const raycaster = new THREE.Raycaster();
  const pointerNdcScratch = new THREE.Vector2();

  let isDragging = false;
  let userHasDragged = false;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let pointerHoverX = 0;
  let pointerHoverY = 0;
  let isHovering = false;
  let idleBreathBlend = 1;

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

  const pickTrioPhoneIndex = (clientX: number, clientY: number): number | null => {
    if (currentRigMode !== "phone-trio") return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdcScratch.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1)
    );
    raycaster.setFromCamera(pointerNdcScratch, camera);
    const hits = raycaster.intersectObjects(trioPhones, true);
    for (const hit of hits) {
      const idx = hit.object.userData?.trioPhoneIndex;
      if (typeof idx === "number") {
        return idx;
      }
    }
    return null;
  };

  // Pointer interactions on canvas
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDragging = true;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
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

    if (!isDragging) {
      if (currentRigMode === "phone-trio") {
        const hoveredIdx = pickTrioPhoneIndex(e.clientX, e.clientY);
        canvas.style.cursor =
          hoveredIdx !== null && hoveredIdx !== currentActivePhoneIndex ? "pointer" : "grab";
      } else {
        canvas.style.cursor = "grab";
      }
      return;
    }

    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 4) {
      userHasDragged = true;
    }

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

    // Raycast click-to-select flanking phone in `phone-trio` when user clicked without dragging
    const travel = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (e.type === "pointerup" && travel < 6 && currentRigMode === "phone-trio") {
      const hitIdx = pickTrioPhoneIndex(e.clientX, e.clientY);
      if (hitIdx !== null && hitIdx !== currentActivePhoneIndex) {
        currentActivePhoneIndex = hitIdx;
        onSelectPhoneHandler?.(hitIdx);
        if (isReducedMotion) {
          renderFrame(0, true);
        }
      }
    }
  };

  const onPointerLeave = () => {
    isHovering = false;
    pointerHoverX = 0;
    pointerHoverY = 0;
    if (!isDragging) {
      canvas.style.cursor = "grab";
    }
  };

  const onDoubleClick = () => {
    const f = RIG_FRAMING[currentRigMode];
    targetYaw = f.defaultYaw;
    targetPitch = f.defaultPitch;
    velYaw = 0;
    velPitch = 0;
    userHasDragged = false;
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
    renderer.toneMappingExposure = isDark ? 1.22 : 1.06;

    chassisTitaniumMat.color.set(isDark ? "#C8D0DC" : "#C0C8D6");
    chassisTitaniumMat.envMapIntensity = isDark ? 1.75 : 1.35;
    brushedChromeMat.color.set(isDark ? "#F1F5F9" : "#D6DFEB");
    brushedChromeMat.envMapIntensity = isDark ? 2.0 : 1.45;
    gunmetalTitaniumMat.color.set(isDark ? "#768194" : "#566072");
    gunmetalTitaniumMat.envMapIntensity = isDark ? 1.65 : 1.25;
    rearSatinGlassMat.color.set(isDark ? "#545E70" : "#6E788A");
    pedestalMat.color.set(isDark ? "#222836" : "#E5E9F0");
    pedestalMat.envMapIntensity = isDark ? 1.5 : 1.05;
    outerFloorRingMat.color.set(isDark ? "#94A3B8" : "#64748B");
    outerFloorRingMat.opacity = isDark ? 0.28 : 0.22;
    shadowMat.opacity = isDark ? 0.72 : 0.38;
    stageGlowMat.opacity = isDark ? 0.72 : 0.0;

    keyboardDeckMat.map = isDark ? keyboardDarkTex : keyboardLightTex;
    keyboardDeckMat.needsUpdate = true;

    keyLight.intensity = isDark ? 2.65 : 2.15;
    rimLight.intensity = isDark ? 3.4 : 2.0;
    frontFill.intensity = isDark ? 1.4 : 1.2;
    hemiLight.intensity = isDark ? 0.88 : 0.95;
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

      if (active) {
        if (row >= 12) {
          meterColor.setRGB(1.0, 1.0, 1.0);
        } else {
          const b = 0.78 + (row / rows) * 0.22;
          meterColor.setRGB(b, b * 1.01, Math.min(1, b * 1.04));
        }
      } else {
        meterColor.setRGB(0.16, 0.18, 0.22);
      }
      audioHandles.meterInstanced.setColorAt(i, meterColor);
    }
    audioHandles.meterInstanced.instanceMatrix.needsUpdate = true;
    if (audioHandles.meterInstanced.instanceColor) {
      audioHandles.meterInstanced.instanceColor.needsUpdate = true;
    }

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

    // Gentle idle turntable breathing (±8° sine drift when idle, immediately yields to drag)
    const wantBreath = !isDragging && !userHasDragged && !isReducedMotion ? 1 : 0;
    idleBreathBlend += (wantBreath - idleBreathBlend) * (snap ? 1 : Math.min(1, dt * 4.5));
    const idleBreathYaw =
      idleBreathBlend *
      Math.sin(elapsedSeconds * 0.52) *
      THREE.MathUtils.degToRad(currentRigMode === "phone-trio" ? 6.5 : 8.0);

    const hoverYaw = !isDragging && isHovering && !isReducedMotion ? pointerHoverX * 0.1 : 0;
    const hoverPitch = !isDragging && isHovering && !isReducedMotion ? -pointerHoverY * 0.06 : 0;

    const damp = snap ? 1 : Math.min(1, dt * 8.2);
    currentYaw += (targetYaw + idleBreathYaw + hoverYaw + kineticSpinOffset - currentYaw) * damp;
    currentPitch += (targetPitch + hoverPitch - currentPitch) * damp;

    // Gentle idle studio float on the hardware rig
    const floatY = isReducedMotion ? 0 : Math.sin(elapsedSeconds * 1.15) * 0.04;
    hardwarePivot.rotation.set(currentPitch, currentYaw, 0);
    hardwarePivot.position.y = floatY;

    // Smooth 3D Carousel Spring Animation for `phone-trio`
    if (currentRigMode === "phone-trio") {
      const trioDamp = snap ? 1 : Math.min(1, dt * 7.8);
      for (let i = 0; i < 3; i++) {
        const phone = trioPhones[i];
        const tf = getTrioSlotTransform(i, currentActivePhoneIndex);
        const bob = isReducedMotion ? 0 : Math.sin(elapsedSeconds * 1.35 + i * 2.1) * 0.028;

        phone.position.x += (tf.x - phone.position.x) * trioDamp;
        phone.position.y += (tf.y + bob - phone.position.y) * trioDamp;
        phone.position.z += (tf.z - phone.position.z) * trioDamp;

        phone.rotation.x += (tf.rotX - phone.rotation.x) * trioDamp;
        phone.rotation.y += (tf.rotY - phone.rotation.y) * trioDamp;

        const nextScale = phone.scale.x + (tf.scale - phone.scale.x) * trioDamp;
        phone.scale.setScalar(nextScale);
      }
    }

    // Subtle secondary phone hover in dual-laptop-phone mode
    if (currentRigMode === "dual-laptop-phone") {
      dualPhone.position.y =
        0.46 + (isReducedMotion ? 0 : Math.sin(elapsedSeconds * 1.45 + 1.1) * 0.042);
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
      const pullBack = (1.52 / Math.max(aspect, 0.56) - 1) * framing.pullBackFactor;
      camPosGoal.z += pullBack;
    }

    camPosCurrent.lerp(camPosGoal, damp);
    camTargetCurrent.lerp(framing.camTarget, damp);
    camera.position.copy(camPosCurrent);
    camera.lookAt(camTargetCurrent);

    // Keep radial studio spotlight glow squarely behind hardware
    stageGlowMesh.position.set(camTargetCurrent.x, camTargetCurrent.y + 0.14, -2.55);
    stageGlowMesh.quaternion.copy(camera.quaternion);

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

  // Hydrate initial screenshots, phone trio & OLED
  loadImageIntoSlot(laptopSlot, options.laptopImage, currentTitle, () => {
    if (isReducedMotion) renderFrame(0, true);
  });
  loadImageIntoSlot(phoneSlot, options.phoneImage, currentTitle, () => {
    if (isReducedMotion) renderFrame(0, true);
  });
  loadPhoneTrioScreens(currentTitle, options.phoneTrioImages, options.phoneImage);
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
      userHasDragged = false;
      if (!isReducedMotion) {
        kineticSpinOffset = nextMode === "phone-trio" ? Math.PI * 0.35 : Math.PI * 0.6;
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
      brandIcon?: string,
      phoneTrioImages?: DeviceScreenInput[]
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
      loadPhoneTrioScreens(projectTitle, phoneTrioImages, phoneImage);
      loadBrandIcon(brandIcon);

      if (currentRigMode === "audio-hardware") {
        paintAudioOled(audioHandles, elapsedSeconds, projectTitle);
      }

      // Subtle kinetic 20° turn when switching laptop/single-phone screenshots (not on phone-trio carousel switch)
      if (currentRigMode !== "phone-trio") {
        const screenChanged =
          (laptopImage?.src ?? null) !== prevLaptop || (phoneImage?.src ?? null) !== prevPhone;
        if (screenChanged && !isReducedMotion) {
          kineticSpinOffset += THREE.MathUtils.degToRad(20);
        }
      }
    },

    setActivePhoneIndex(index: number) {
      const normalized = ((index % 3) + 3) % 3;
      if (currentActivePhoneIndex === normalized) return;
      currentActivePhoneIndex = normalized;
      if (isReducedMotion) {
        renderFrame(0, true);
      }
    },

    setOnSelectPhoneIndex(handler?: (index: number) => void) {
      onSelectPhoneHandler = handler;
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
      userHasDragged = false;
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
