let cachedWebGLSupport: boolean | null = null;

/**
 * Synchronously checks whether the browser can create a WebGL2 or WebGL1 context.
 * Cleanly releases the probe context immediately to prevent context exhaustion.
 */
export function detectWebGLSupport(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;

    const gl2 = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: true,
      powerPreference: "default",
    });

    if (gl2) {
      const ext = gl2.getExtension("WEBGL_lose_context");
      ext?.loseContext();
      cachedWebGLSupport = true;
      return true;
    }

    const gl1 =
      canvas.getContext("webgl", { alpha: true }) ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

    if (gl1) {
      const ext = gl1.getExtension("WEBGL_lose_context");
      ext?.loseContext();
      cachedWebGLSupport = true;
      return true;
    }
  } catch {
    // Fall through to false
  }

  cachedWebGLSupport = false;
  return false;
}

/**
 * Resets cached probe result (useful in tests or after context loss).
 */
export function resetWebGLSupportCache(): void {
  cachedWebGLSupport = null;
}

export function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth < 768;
}

export function getOptimalDpr(): number {
  if (typeof window === "undefined") return 1;
  const maxCap = isMobileViewport() ? 1.5 : 1.75;
  const dpr = window.devicePixelRatio || 1;
  return Math.min(Math.max(dpr, 1), maxCap);
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isCoarsePointerDevice(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(hover: none), (pointer: coarse)").matches;
}

export function subscribeReducedMotion(callback: (reduced: boolean) => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const handler = (event: MediaQueryListEvent) => callback(event.matches);

  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }
  mq.addListener(handler);
  return () => mq.removeListener(handler);
}
