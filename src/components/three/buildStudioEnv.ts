import * as THREE from "three";
import type { ThemeMode } from "./types";

export interface StudioEnvBundle {
  darkEnv: THREE.Texture;
  lightEnv: THREE.Texture;
  dispose: () => void;
}

/**
 * Generates a soft-edged photographic studio softbox luminance texture.
 * A feathered perimeter eliminates harsh jagged reflections on mirror-polished
 * liquid mercury & brushed titanium (`roughness: 0.05–0.22`) while preserving
 * crisp Apple-Keynote architectural highlight ribbons.
 */
function createSoftboxAlphaTexture(edgeSoftness = 0.16): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, size, size);

    const pad = Math.round(size * edgeSoftness);
    const inner = size - pad * 2;

    const gradH = ctx.createLinearGradient(0, 0, size, 0);
    gradH.addColorStop(0, "rgba(255,255,255,0)");
    gradH.addColorStop(edgeSoftness, "rgba(255,255,255,1)");
    gradH.addColorStop(1 - edgeSoftness, "rgba(255,255,255,1)");
    gradH.addColorStop(1, "rgba(255,255,255,0)");

    ctx.fillStyle = gradH;
    ctx.fillRect(0, pad, size, inner);

    ctx.globalCompositeOperation = "destination-in";
    const gradV = ctx.createLinearGradient(0, 0, 0, size);
    gradV.addColorStop(0, "rgba(255,255,255,0)");
    gradV.addColorStop(edgeSoftness, "rgba(255,255,255,1)");
    gradV.addColorStop(1 - edgeSoftness, "rgba(255,255,255,1)");
    gradV.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradV;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = "source-over";
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a vertical cyclorama light-tent dome gradient so metallic surfaces
 * never fall into flat pitch-black voids. Even in Dark Mode, the studio tent
 * reflects rich satin silver/platinum gradients separated by crisp dark studio
 * flags — exactly like real Apple Keynote product photography.
 */
function createCycloramaDomeTexture(theme: ThemeMode): THREE.CanvasTexture {
  const w = 64;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (theme === "dark") {
      // Bright silver-ice overhead canopy -> sculpted slate horizon -> lifted floor bounce
      grad.addColorStop(0.0, "#C7D3E6");
      grad.addColorStop(0.22, "#8D9CB3");
      grad.addColorStop(0.45, "#4E5B70");
      grad.addColorStop(0.56, "#1E2532");
      grad.addColorStop(0.68, "#475469");
      grad.addColorStop(0.86, "#6D7B91");
      grad.addColorStop(1.0, "#8B99B0");
    } else {
      // Crisp Gallery White cyclorama dome with subtle architectural mid-band
      grad.addColorStop(0.0, "#FFFFFF");
      grad.addColorStop(0.28, "#E5EAF2");
      grad.addColorStop(0.5, "#B5BFCE");
      grad.addColorStop(0.62, "#CFD6E2");
      grad.addColorStop(1.0, "#E7ECF4");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface LightPanelSpec {
  size: [number, number];
  pos: [number, number, number];
  lookAt: [number, number, number];
  color: string;
  intensity: number;
  soft?: boolean;
}

/**
 * Builds a high-contrast Apple Keynote / luxury watchmaking photographic
 * cyclorama lightbox scene and bakes it into a PMREM environment cubemap.
 *
 * Dark mode: luminous silver-ice cyclorama dome with massive pure-white
 * softboxes, warm-platinum fill scrims, and strategic charcoal negative-fill
 * reflection bands so metallic surfaces gleam as satin liquid platinum
 * (`#E8EEF7`) against `#060608` Obsidian — never pitch-black blobs.
 *
 * Light mode: crisp Gallery White studio paired with bold dark charcoal
 * negative-fill flags (`#0B0E16`) so liquid mercury and brushed titanium
 * retain sculptural dark-to-bright metallic contrast on `#FAFAFA`.
 */
function bakeLightboxScene(
  pmrem: THREE.PMREMGenerator,
  theme: ThemeMode,
  softboxMap: THREE.CanvasTexture
): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  const isDark = theme === "dark";

  envScene.background = new THREE.Color(isDark ? "#455063" : "#DCE2EC");

  const tempGeos: THREE.BufferGeometry[] = [];
  const tempMats: THREE.Material[] = [];
  const tempTex: THREE.Texture[] = [];

  // Smooth photographic cyclorama dome shell
  const domeTex = createCycloramaDomeTexture(theme);
  tempTex.push(domeTex);
  const domeGeo = new THREE.SphereGeometry(24, 32, 24);
  const domeMat = new THREE.MeshBasicMaterial({
    map: domeTex,
    side: THREE.BackSide,
  });
  tempGeos.push(domeGeo);
  tempMats.push(domeMat);
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const addPanel = (spec: LightPanelSpec) => {
    const geo = new THREE.PlaneGeometry(spec.size[0], spec.size[1]);
    const color = new THREE.Color(spec.color).multiplyScalar(spec.intensity);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: Boolean(spec.soft),
      alphaMap: spec.soft ? softboxMap : null,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    mesh.lookAt(spec.lookAt[0], spec.lookAt[1], spec.lookAt[2]);
    envScene.add(mesh);
    tempGeos.push(geo);
    tempMats.push(mat);
  };

  if (isDark) {
    // 1. Massive overhead longitudinal white cyclorama softbox (primary specular crown)
    addPanel({
      size: [22, 9.5],
      pos: [0, 12.2, 2.0],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 4.8,
      soft: true,
    });

    // 2. Wide front-left Apple-Keynote architectural key softbox (illuminates titanium chassis faces)
    addPanel({
      size: [12.5, 13.5],
      pos: [-11.5, 3.8, 9.5],
      lookAt: [0, 0, 0],
      color: "#F4F8FF",
      intensity: 4.2,
      soft: true,
    });

    // 3. Front-right cool ice-silver fill scrim (sculpts right edges & flanking trio phones)
    addPanel({
      size: [10.5, 12.0],
      pos: [11.5, 2.4, 8.8],
      lookAt: [0, 0, 0],
      color: "#DCEBFF",
      intensity: 3.1,
      soft: true,
    });

    // 4. Knife-edge pure-white right-rear rim strip (razor specular outline)
    addPanel({
      size: [2.6, 16.0],
      pos: [13.5, 2.2, -5.0],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 6.8,
      soft: true,
    });

    // 5. Rear-left subtle warm-silver architectural fill (gives titanium refined aerospace warmth)
    addPanel({
      size: [8.5, 13.0],
      pos: [-11.0, 2.5, -10.0],
      lookAt: [0, 0, 0],
      color: "#F6F1E9",
      intensity: 3.0,
      soft: true,
    });

    // 6. Bright overhead-front catchlight bar (creates mirror reflection ribbon on curved liquid mercury)
    addPanel({
      size: [16.0, 2.4],
      pos: [0, 8.6, 10.2],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 5.4,
      soft: true,
    });

    // 7. Lower-front satin silver studio bounce floor card (keeps keyboard decks & chamfers gleaming)
    addPanel({
      size: [20.0, 7.5],
      pos: [0, -10.2, 5.5],
      lookAt: [0, 0, 0],
      color: "#CBD5E1",
      intensity: 2.35,
      soft: true,
    });

    // 8. Crisp silver-ice horizon wire across rear wall
    addPanel({
      size: [24.0, 1.05],
      pos: [0, 0.8, -14.5],
      lookAt: [0, 0, 0],
      color: "#E8F1FF",
      intensity: 4.4,
      soft: false,
    });

    // 9. Intentional high-contrast charcoal negative-fill reflection strips
    //    These carve razor-crisp dark contour ribbons inside bright liquid platinum!
    addPanel({
      size: [4.2, 13.0],
      pos: [6.8, -0.4, 12.2],
      lookAt: [0, 0, 0],
      color: "#0A0D14",
      intensity: 1.0,
      soft: false,
    });
    addPanel({
      size: [16.0, 2.6],
      pos: [-2.0, -3.2, -13.6],
      lookAt: [0, 0, 0],
      color: "#0C1018",
      intensity: 1.0,
      soft: false,
    });
    addPanel({
      size: [3.2, 12.0],
      pos: [-13.8, -0.8, 1.5],
      lookAt: [0, 0, 0],
      color: "#0E131D",
      intensity: 1.0,
      soft: false,
    });
  } else {
    // LIGHT MODE — Gallery White Studio with High-Contrast Sculptural Negative-Fill Flags
    addPanel({
      size: [20, 6.5],
      pos: [0, 11.4, 1.5],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 4.5,
      soft: true,
    });

    addPanel({
      size: [9.5, 11.0],
      pos: [-11.5, 3.6, 8.0],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 4.2,
      soft: true,
    });

    addPanel({
      size: [2.6, 14.0],
      pos: [12.4, 2.2, -2.8],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 5.4,
      soft: true,
    });

    // Bold obsidian studio photography flags so chrome & liquid mercury pop sharply on #FAFAFA
    addPanel({
      size: [8.8, 12.0],
      pos: [9.2, -0.4, 8.8],
      lookAt: [0, 0, 0],
      color: "#090B11",
      intensity: 1.0,
      soft: false,
    });
    addPanel({
      size: [12.5, 8.0],
      pos: [-7.8, -2.2, -10.5],
      lookAt: [0, 0, 0],
      color: "#0D111A",
      intensity: 1.0,
      soft: false,
    });
    addPanel({
      size: [19.0, 3.4],
      pos: [0, 3.4, -13.6],
      lookAt: [0, 0, 0],
      color: "#111622",
      intensity: 1.0,
      soft: false,
    });
    addPanel({
      size: [4.2, 11.0],
      pos: [-12.8, 0.2, -1.5],
      lookAt: [0, 0, 0],
      color: "#141926",
      intensity: 1.0,
      soft: false,
    });

    addPanel({
      size: [18, 9],
      pos: [0, -10.2, 0],
      lookAt: [0, 0, 0],
      color: "#E4E8F0",
      intensity: 1.3,
      soft: true,
    });
  }

  const target = pmrem.fromScene(envScene, 0.024);

  for (const geo of tempGeos) geo.dispose();
  for (const mat of tempMats) mat.dispose();
  for (const tex of tempTex) tex.dispose();

  return target;
}

/**
 * Creates both Dark Obsidian and Light Gallery White PMREM studio environments
 * on a shared WebGLRenderer so live theme toggles swap instantly with zero stutter.
 */
export function createStudioEnvironments(renderer: THREE.WebGLRenderer): StudioEnvBundle {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const softboxMap = createSoftboxAlphaTexture(0.16);
  const darkTarget = bakeLightboxScene(pmrem, "dark", softboxMap);
  const lightTarget = bakeLightboxScene(pmrem, "light", softboxMap);

  softboxMap.dispose();
  pmrem.dispose();

  return {
    darkEnv: darkTarget.texture,
    lightEnv: lightTarget.texture,
    dispose: () => {
      darkTarget.dispose();
      lightTarget.dispose();
    },
  };
}
