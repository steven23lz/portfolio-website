import * as THREE from "three";
import type { ThemeMode } from "./types";

export interface StudioEnvBundle {
  darkEnv: THREE.Texture;
  lightEnv: THREE.Texture;
  dispose: () => void;
}

/**
 * Generates a soft-edged photographic studio softbox luminance texture.
 * Using a subtle falloff at the panel edges prevents jagged pixel reflections
 * on mirror-polished liquid chrome (`roughness: 0.04–0.10`) while preserving
 * crisp architectural highlight ribbons.
 */
function createSoftboxAlphaTexture(edgeSoftness = 0.14): THREE.CanvasTexture {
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

    // Draw crisp white studio diffuser core with slight feathered perimeter
    const gradH = ctx.createLinearGradient(0, 0, size, 0);
    gradH.addColorStop(0, "rgba(255,255,255,0)");
    gradH.addColorStop(edgeSoftness, "rgba(255,255,255,1)");
    gradH.addColorStop(1 - edgeSoftness, "rgba(255,255,255,1)");
    gradH.addColorStop(1, "rgba(255,255,255,0)");

    ctx.fillStyle = gradH;
    ctx.fillRect(0, pad, size, inner);

    // Multiply vertical feather using destination-in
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

interface LightPanelSpec {
  size: [number, number];
  pos: [number, number, number];
  lookAt: [number, number, number];
  color: string;
  intensity: number;
  soft?: boolean;
}

/**
 * Builds a high-contrast Apple / Unseen-Studio photographic lightbox scene
 * and bakes it into a PMREM cubemap texture.
 *
 * Dark mode: pitch-black photographic enclosure (`#020204`) with razor-sharp
 * pure-white & cool-silver softbox strips for mirror-polished obsidian chrome.
 *
 * Light mode: crisp Gallery White studio (`#DCE0E8`) paired with deliberate
 * dark charcoal negative-fill flags (`#0B0D12`) and bright white overhead
 * lightboxes so metallic chrome reflects bold dark-to-bright ribbons instead
 * of washing out to flat gray.
 */
function bakeLightboxScene(
  pmrem: THREE.PMREMGenerator,
  theme: ThemeMode,
  softboxMap: THREE.CanvasTexture
): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  const isDark = theme === "dark";

  envScene.background = new THREE.Color(isDark ? "#020204" : "#CDD2DC");

  const tempGeos: THREE.BufferGeometry[] = [];
  const tempMats: THREE.Material[] = [];

  // Enclosure studio shell for predictable ambient bounce
  const roomGeo = new THREE.BoxGeometry(36, 26, 36);
  const roomMat = new THREE.MeshBasicMaterial({
    color: isDark ? "#030306" : "#C4C9D4",
    side: THREE.BackSide,
  });
  tempGeos.push(roomGeo);
  tempMats.push(roomMat);
  envScene.add(new THREE.Mesh(roomGeo, roomMat));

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
    // 1. Hero overhead longitudinal softbox ribbon (creates continuous liquid-chrome highlight line)
    addPanel({
      size: [18, 2.2],
      pos: [0, 10.5, 1.5],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 6.8,
      soft: true,
    });

    // 2. Primary key left-front architectural softbox
    addPanel({
      size: [6.4, 9.2],
      pos: [-11.5, 3.2, 8.2],
      lookAt: [0, 0, 0],
      color: "#F8FAFC",
      intensity: 4.8,
      soft: true,
    });

    // 3. Knife-edge cool-silver right rim strip (carves specular edge on dark obsidian)
    addPanel({
      size: [1.4, 13.5],
      pos: [12.5, 2.0, -3.5],
      lookAt: [0, 0, 0],
      color: "#E8F0FF",
      intensity: 7.4,
      soft: true,
    });

    // 4. Secondary diagonal upper-right catchlight
    addPanel({
      size: [5.5, 2.4],
      pos: [8.5, 8.5, 6.0],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 4.2,
      soft: true,
    });

    // 5. Rear-left silhouette strip for rear-view chrome definition
    addPanel({
      size: [2.2, 11.5],
      pos: [-9.0, 1.0, -11.0],
      lookAt: [0, 0, 0],
      color: "#DCE4F2",
      intensity: 5.0,
      soft: true,
    });

    // 6. Subtle cool-titanium floor bounce ribbon so undersides have sculptural metallic volume
    addPanel({
      size: [18, 5.2],
      pos: [0, -9.8, 4.2],
      lookAt: [0, 0, 0],
      color: "#94A3B8",
      intensity: 1.95,
      soft: true,
    });

    // 7. Mid-tone architectural slate side fill so dark liquid chrome reads as polished titanium, not void
    addPanel({
      size: [10, 12],
      pos: [-13.5, -1.5, -2.0],
      lookAt: [0, 0, 0],
      color: "#525C70",
      intensity: 1.35,
      soft: true,
    });

    // 8. Crisp thin horizon reflection wire across back wall
    addPanel({
      size: [22, 0.55],
      pos: [0, 0.4, -14.2],
      lookAt: [0, 0, 0],
      color: "#E2E8F0",
      intensity: 3.6,
      soft: false,
    });
  } else {
    // LIGHT MODE — Gallery White Studio with High-Contrast Negative-Fill Flags
    // Bright pure-white overhead lightbox
    addPanel({
      size: [19, 3.2],
      pos: [0, 10.6, 1.2],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 4.6,
      soft: true,
    });

    // Key left-front bright diffuser
    addPanel({
      size: [7.5, 9.6],
      pos: [-11.5, 3.4, 7.5],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 4.2,
      soft: true,
    });

    // Crisp right specular highlight strip
    addPanel({
      size: [1.8, 13.0],
      pos: [12.0, 2.2, -2.5],
      lookAt: [0, 0, 0],
      color: "#FFFFFF",
      intensity: 5.2,
      soft: true,
    });

    // Negative-fill obsidian photography flags (essential so chrome stays sculptural in light mode!)
    addPanel({
      size: [8.5, 11.5],
      pos: [9.5, -0.5, 8.5],
      lookAt: [0, 0, 0],
      color: "#090A0E",
      intensity: 1.0,
      soft: false,
    });
    addPanel({
      size: [12.0, 7.5],
      pos: [-7.5, -2.5, -10.5],
      lookAt: [0, 0, 0],
      color: "#0E1016",
      intensity: 1.0,
      soft: false,
    });
    addPanel({
      size: [18.0, 2.8],
      pos: [0, 3.2, -13.8],
      lookAt: [0, 0, 0],
      color: "#11131A",
      intensity: 1.0,
      soft: false,
    });

    // Floor soft architectural bounce
    addPanel({
      size: [18, 9],
      pos: [0, -10.0, 0],
      lookAt: [0, 0, 0],
      color: "#E2E5EC",
      intensity: 1.25,
      soft: true,
    });
  }

  const target = pmrem.fromScene(envScene, 0.025);

  for (const geo of tempGeos) geo.dispose();
  for (const mat of tempMats) mat.dispose();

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
