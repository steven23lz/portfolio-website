import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import { createDeviceRigScene, type DeviceRigController } from "./buildDeviceRig";
import type { DeviceRigMode, DeviceScreenInput, ThemeMode } from "./types";

export interface DeviceShowcase3DCanvasProps {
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

export interface DeviceShowcase3DCanvasHandle {
  resetView: () => void;
}

export const DeviceShowcase3DCanvas = forwardRef<
  DeviceShowcase3DCanvasHandle,
  DeviceShowcase3DCanvasProps
>(function DeviceShowcase3DCanvas(
  {
    theme,
    rigMode,
    projectTitle,
    laptopImage,
    phoneImage,
    phoneTrioImages,
    activePhoneIndex = 0,
    onSelectPhoneIndex,
    brandIcon,
    reducedMotion,
    onContextLost,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<DeviceRigController | null>(null);
  const onContextLostRef = useRef(onContextLost);
  onContextLostRef.current = onContextLost;
  const onSelectPhoneRef = useRef(onSelectPhoneIndex);
  onSelectPhoneRef.current = onSelectPhoneIndex;

  const initialRef = useRef({
    theme,
    rigMode,
    projectTitle,
    laptopImage,
    phoneImage,
    phoneTrioImages,
    activePhoneIndex,
    brandIcon,
    reducedMotion,
  });

  useImperativeHandle(
    ref,
    () => ({
      resetView: () => controllerRef.current?.resetView(),
    }),
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let controller: DeviceRigController | null = null;
    try {
      controller = createDeviceRigScene({
        container,
        theme: initialRef.current.theme,
        rigMode: initialRef.current.rigMode,
        projectTitle: initialRef.current.projectTitle,
        laptopImage: initialRef.current.laptopImage,
        phoneImage: initialRef.current.phoneImage,
        phoneTrioImages: initialRef.current.phoneTrioImages,
        activePhoneIndex: initialRef.current.activePhoneIndex,
        onSelectPhoneIndex: (idx) => onSelectPhoneRef.current?.(idx),
        brandIcon: initialRef.current.brandIcon,
        reducedMotion: initialRef.current.reducedMotion,
        onContextLost: () => onContextLostRef.current?.(),
      });
      controllerRef.current = controller;
    } catch {
      onContextLostRef.current?.();
      return;
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !controller) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        controller.resize(width, height);
      }
    });
    resizeObserver.observe(container);

    // Hard rAF pause when the 3D Hardware Stage scrolls off-screen (0% GPU idle)
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || !controller) return;
        controller.setVisible(entry.isIntersecting);
      },
      { rootMargin: "120px 0px", threshold: 0.02 }
    );
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      controller?.setDocumentVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      controller?.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    controllerRef.current?.setRigMode(rigMode);
  }, [rigMode]);

  useEffect(() => {
    controllerRef.current?.setScreens(
      projectTitle,
      laptopImage,
      phoneImage,
      brandIcon,
      phoneTrioImages
    );
  }, [projectTitle, laptopImage, phoneImage, brandIcon, phoneTrioImages]);

  useEffect(() => {
    controllerRef.current?.setActivePhoneIndex(activePhoneIndex);
  }, [activePhoneIndex]);

  useEffect(() => {
    controllerRef.current?.setOnSelectPhoneIndex((idx) => onSelectPhoneRef.current?.(idx));
  }, [onSelectPhoneIndex]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Interactive 3D ${rigMode} hardware showcase for ${projectTitle}. Drag to orbit 360 degrees.`}
      className="h-full w-full select-none"
    />
  );
});

export default DeviceShowcase3DCanvas;
