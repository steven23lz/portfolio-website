import { useCallback, useEffect, useRef } from "react";
import { isCoarsePointerDevice, prefersReducedMotion } from "@/components/three/webglCapabilities";

export interface UseSpatialTiltOptions {
  /** Maximum tilt in degrees (hard-clamped to <= 5deg for crisp screenshot legibility). */
  maxTiltDeg?: number;
  /** Disable tilt explicitly. */
  disabled?: boolean;
}

/**
 * Ref-driven GPU-composited CSS 3D tilt hook.
 * Updates CSS custom properties (--tilt-x, --tilt-y, --glare-x, --glare-y)
 * directly on the target DOM element via rAF with 0 React re-renders.
 * Automatically disabled on touch/coarse pointers and prefers-reduced-motion: reduce.
 */
export function useSpatialTilt<T extends HTMLElement = HTMLDivElement>(
  options: UseSpatialTiltOptions = {}
) {
  const maxTilt = Math.min(Math.max(options.maxTiltDeg ?? 4.5, 0), 5);
  const disabled = Boolean(options.disabled);

  const stageRef = useRef<T | null>(null);
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef({ tiltX: 0, tiltY: 0, glareX: 50, glareY: 50, glareOpacity: 0 });
  const currentRef = useRef({ tiltX: 0, tiltY: 0, glareX: 50, glareY: 50, glareOpacity: 0 });
  const activeRef = useRef(false);

  const writeVars = useCallback(
    (el: T, tx: number, ty: number, gx: number, gy: number, glareOpacity: number) => {
      el.style.setProperty("--tilt-x", `${tx.toFixed(3)}deg`);
      el.style.setProperty("--tilt-y", `${ty.toFixed(3)}deg`);
      el.style.setProperty("--glare-x", `${gx.toFixed(2)}%`);
      el.style.setProperty("--glare-y", `${gy.toFixed(2)}%`);
      el.style.setProperty("--glare-opacity", glareOpacity.toFixed(3));
    },
    []
  );

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const step = () => {
      const el = stageRef.current;
      if (!el) {
        rafRef.current = null;
        return;
      }

      const t = targetRef.current;
      const c = currentRef.current;
      const ease = 0.14;

      c.tiltX += (t.tiltX - c.tiltX) * ease;
      c.tiltY += (t.tiltY - c.tiltY) * ease;
      c.glareX += (t.glareX - c.glareX) * ease;
      c.glareY += (t.glareY - c.glareY) * ease;
      c.glareOpacity += (t.glareOpacity - c.glareOpacity) * ease;

      writeVars(el, c.tiltX, c.tiltY, c.glareX, c.glareY, c.glareOpacity);

      const settled =
        Math.abs(t.tiltX - c.tiltX) < 0.015 &&
        Math.abs(t.tiltY - c.tiltY) < 0.015 &&
        Math.abs(t.glareX - c.glareX) < 0.08 &&
        Math.abs(t.glareY - c.glareY) < 0.08 &&
        Math.abs(t.glareOpacity - c.glareOpacity) < 0.01;

      if (settled && !activeRef.current) {
        c.tiltX = t.tiltX;
        c.tiltY = t.tiltY;
        c.glareX = t.glareX;
        c.glareY = t.glareY;
        c.glareOpacity = t.glareOpacity;
        writeVars(el, c.tiltX, c.tiltY, c.glareX, c.glareY, c.glareOpacity);
        rafRef.current = null;
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [writeVars]);

  const shouldBypass = useCallback(() => {
    return disabled || maxTilt <= 0 || prefersReducedMotion() || isCoarsePointerDevice();
  }, [disabled, maxTilt]);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<T>) => {
      if (event.pointerType !== "mouse" || shouldBypass()) return;
      const el = stageRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
      const ny = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);

      const dx = (nx - 0.5) * 2; // [-1, 1]
      const dy = (ny - 0.5) * 2; // [-1, 1]

      activeRef.current = true;
      targetRef.current.tiltX = Math.min(Math.max(-dy * maxTilt, -maxTilt), maxTilt);
      targetRef.current.tiltY = Math.min(Math.max(dx * maxTilt, -maxTilt), maxTilt);
      targetRef.current.glareX = nx * 100;
      targetRef.current.glareY = ny * 100;
      targetRef.current.glareOpacity = 1;
      startLoop();
    },
    [maxTilt, shouldBypass, startLoop]
  );

  const onPointerLeave = useCallback(() => {
    activeRef.current = false;
    targetRef.current.tiltX = 0;
    targetRef.current.tiltY = 0;
    targetRef.current.glareX = 50;
    targetRef.current.glareY = 50;
    targetRef.current.glareOpacity = 0;
    if (shouldBypass()) {
      const el = stageRef.current;
      if (el) writeVars(el, 0, 0, 50, 50, 0);
      stopLoop();
      return;
    }
    startLoop();
  }, [shouldBypass, startLoop, stopLoop, writeVars]);

  useEffect(() => {
    const el = stageRef.current;
    if (el) {
      writeVars(el, 0, 0, 50, 50, 0);
    }
    return () => {
      stopLoop();
    };
  }, [stopLoop, writeVars]);

  return {
    stageRef,
    tiltHandlers: {
      onPointerMove,
      onPointerLeave,
    },
  };
}
