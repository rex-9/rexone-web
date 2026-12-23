// src/modules/landing/components/ArchitectureSection.tsx

import React, { useEffect, useRef, useState } from "react";
import AppConfig from "../../../AppConfig";
import { iconsLib } from "../../../assets";
import { Button, ButtonVariants, ComponentSizes } from "../../../design";

export interface IArchitectureSectionProps {
  id?: string;
}

type ArchitectureViewMode = "2d" | "3d";

interface IArchitectureViewConfig {
  embedSrc: string;
  standaloneSrc: string;
  title: string;
  loadingLabel: string;
}

const VIEW_CONFIG: Record<ArchitectureViewMode, IArchitectureViewConfig> = {
  "2d": {
    embedSrc: "/architecture.html?theme=dark&landing=1",
    standaloneSrc: "/architecture.html?theme=dark",
    title: `${AppConfig.APP_NAME} Interactive 2D System Architecture Map`,
    loadingLabel: "Loading interactive 2D architecture map...",
  },
  "3d": {
    embedSrc: "/architecture-3d.html?theme=dark&landing=1",
    standaloneSrc: "/architecture-3d.html?theme=dark",
    title: `${AppConfig.APP_NAME} Interactive 3D System Architecture Atlas`,
    loadingLabel: "Initializing WebGL 3D particle atlas...",
  },
};

export const ArchitectureSection: React.FC<IArchitectureSectionProps> = ({
  id = "Architecture",
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ArchitectureViewMode>("2d");

  // Lazy-mount 3D only on first user activation, then keep both mounted for instant switching
  const [hasLoaded3DEmbed, setHasLoaded3DEmbed] = useState(false);
  const [is3DEmbedLoading, setIs3DEmbedLoading] = useState(false);

  // Per-modal-session lazy persistence (cleaned up when modal closes)
  const [hasOpenedModal2D, setHasOpenedModal2D] = useState(false);
  const [hasOpenedModal3D, setHasOpenedModal3D] = useState(false);
  const [isModal2DLoading, setIsModal2DLoading] = useState(false);
  const [isModal3DLoading, setIsModal3DLoading] = useState(false);

  const activeView = VIEW_CONFIG[viewMode];
  const isActiveModalLoading =
    (viewMode === "2d" && isModal2DLoading) ||
    (viewMode === "3d" && isModal3DLoading);

  const handleSelectViewMode = (nextMode: ArchitectureViewMode) => {
    if (nextMode === viewMode) return;

    if (nextMode === "3d" && !hasLoaded3DEmbed) {
      setIs3DEmbedLoading(true);
      setHasLoaded3DEmbed(true);
    }

    if (isFullscreenOpen) {
      if (nextMode === "2d" && !hasOpenedModal2D) {
        setIsModal2DLoading(true);
        setHasOpenedModal2D(true);
      } else if (nextMode === "3d" && !hasOpenedModal3D) {
        setIsModal3DLoading(true);
        setHasOpenedModal3D(true);
      }
    }

    setViewMode(nextMode);
  };

  const openFullscreen = () => {
    setIsModal2DLoading(viewMode === "2d");
    setIsModal3DLoading(viewMode === "3d");
    setHasOpenedModal2D(viewMode === "2d");
    setHasOpenedModal3D(viewMode === "3d");
    setIsFullscreenOpen(true);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const resetModalState = () => {
    setIsFullscreenOpen(false);
    setIsModal2DLoading(false);
    setIsModal3DLoading(false);
    setHasOpenedModal2D(false);
    setHasOpenedModal3D(false);
  };

  const closeFullscreen = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    resetModalState();
  };

  // Progressive fallback for browsers without native dialog closedby="any" (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      resetModalState();
    };

    dialog.addEventListener("close", handleNativeClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener("close", handleNativeClose);
      };
    }

    const isOutsideDialog = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = dialog.open && isOutsideDialog(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && dialog.open && isOutsideDialog(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const renderModeSwitcher = (compact = false) => (
    <div
      role="group"
      aria-label="Architecture view dimension"
      className="inline-flex items-center gap-1 p-1 rounded-xl border border-glass-border bg-base-200/90 shrink-0"
    >
      <button
        type="button"
        aria-pressed={viewMode === "2d"}
        onClick={() => handleSelectViewMode("2d")}
        className={`inline-flex items-center justify-center gap-1.5 min-h-8 px-3 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
          viewMode === "2d"
            ? "bg-primary text-white shadow-[0_0_16px_rgba(var(--color-primary-rgb),0.45)]"
            : "text-base-content/75 hover:text-base-content hover:bg-base-300/60"
        }`}
      >
        <span>{compact ? "2D" : "2D Map"}</span>
      </button>

      <button
        type="button"
        aria-pressed={viewMode === "3d"}
        onClick={() => handleSelectViewMode("3d")}
        className={`inline-flex items-center justify-center gap-1.5 min-h-8 px-3 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
          viewMode === "3d"
            ? "bg-primary text-white shadow-[0_0_16px_rgba(var(--color-primary-rgb),0.45)]"
            : "text-base-content/75 hover:text-base-content hover:bg-base-300/60"
        }`}
      >
        <iconsLib.cube className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? "3D" : "3D View"}</span>
      </button>
    </div>
  );

  return (
    <section id={id} className="py-12 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 space-y-3 px-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-primary/40 bg-primary/15 text-primary-light backdrop-blur-md shadow-[0_0_12px_rgba(var(--color-primary-rgb),0.3)]">
            <iconsLib.cube className="w-4 h-4 text-primary drop-shadow-[0_0_6px_var(--color-primary)]" />
            <span className="text-xs font-bold tracking-wider uppercase drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]">
              Interactive Architecture Map
            </span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-normal tracking-wide text-white">
            System Architecture
          </h2>

          <p className="text-sm sm:text-base text-base-content/80 leading-relaxed font-primary">
            Explore how Web, Mobile, Core API, Fiber Workers, FFmpeg Media
            Transcoding, and Garage S3 connect. Switch between the 2D signal
            diagram and the 3D WebGL particle atlas to trace upstream and
            downstream flows live.
          </p>
        </div>

        {/* Outer Concentric Glass Frame (rounded-3xl + p-2/sm:p-3 + inner rounded-2xl) */}
        <div className="rounded-3xl border border-glass-border bg-glass-card/90 backdrop-blur-xl p-2 sm:p-3 shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
          {/* Compact Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 sm:px-2 pb-2.5 pt-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {renderModeSwitcher(false)}

              <span className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border border-primary/30 bg-primary/10 text-base-content">
                {viewMode === "3d"
                  ? "Drag to orbit, click clusters to inspect"
                  : "Click any node to trace"}
              </span>
              <span className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border border-glass-border bg-base-200/70 text-base-content">
                {viewMode === "3d"
                  ? "Lazy GPU Particles"
                  : "Route Probe & Lens"}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 ml-auto min-w-0">
              <Button
                type="button"
                variant={ButtonVariants.GLASS}
                size={ComponentSizes.SM}
                onClick={openFullscreen}
                className="min-h-9! px-3! py-1.5! text-xs font-semibold gap-1.5 border-primary/40 text-base-content hover:border-primary hover:bg-primary/15"
              >
                <iconsLib.expand className="w-4 h-4 shrink-0 text-primary" />
                <span>Fullscreen</span>
              </Button>

              <a
                href={activeView.standaloneSrc}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg border border-glass-border bg-base-200/80 text-xs font-semibold text-base-content no-underline hover:border-primary hover:bg-primary/15 transition-colors duration-200"
              >
                <iconsLib.externalLink className="w-4 h-4 shrink-0 text-primary" />
                <span>Open Standalone</span>
              </a>
            </div>
          </div>

          {/* Embedded Architecture Viewport (2D always ready; 3D lazy-loaded then kept alive) */}
          <div className="relative rounded-2xl overflow-hidden border border-primary/25 bg-base-100">
            {viewMode === "3d" && is3DEmbedLoading && (
              <div
                aria-hidden="true"
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-base-100/95 backdrop-blur-sm"
              >
                <div className="w-9 h-9 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                <span className="text-xs font-semibold text-base-content/80">
                  {VIEW_CONFIG["3d"].loadingLabel}
                </span>
              </div>
            )}

            <iframe
              src={VIEW_CONFIG["2d"].embedSrc}
              title={VIEW_CONFIG["2d"].title}
              loading="lazy"
              className={`w-full h-135 sm:h-165 lg:h-190 border-0 bg-base-100 ${
                viewMode === "2d" ? "block" : "hidden"
              }`}
            />

            {hasLoaded3DEmbed && (
              <iframe
                src={VIEW_CONFIG["3d"].embedSrc}
                title={VIEW_CONFIG["3d"].title}
                onLoad={() => setIs3DEmbedLoading(false)}
                className={`w-full h-135 sm:h-165 lg:h-190 border-0 bg-base-100 ${
                  viewMode === "3d" ? "block" : "hidden"
                }`}
              />
            )}
          </div>
        </div>
      </div>

      {/* Native Top-Layer Fullscreen Architecture Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="architecture-modal-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="w-[96dvw] h-[92dvh] max-w-none max-h-none m-auto rounded-3xl border border-primary/40 bg-base-100 p-0 text-base-content shadow-[0_24px_80px_rgba(0,0,0,0.85)] backdrop:bg-black/80 backdrop:backdrop-blur-md open:flex open:flex-col"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 border-b border-glass-border bg-base-200 shrink-0 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <iconsLib.cube className="w-5 h-5 shrink-0 text-primary" />
            <h1
              id="architecture-modal-title"
              className="font-display text-base sm:text-xl font-bold tracking-wide text-base-content truncate"
            >
              {AppConfig.APP_NAME} Tri-Platform Architecture
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {renderModeSwitcher(true)}

            <a
              href={activeView.standaloneSrc}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg border border-glass-border bg-base-300 text-xs font-semibold text-base-content no-underline hover:border-primary hover:bg-primary/15 transition-colors duration-200"
            >
              <iconsLib.externalLink className="w-4 h-4 shrink-0 text-primary" />
              <span>Open Tab</span>
            </a>

            <button
              type="button"
              onClick={closeFullscreen}
              aria-label="Close fullscreen architecture map"
              className="inline-flex items-center justify-center min-w-11 min-h-11 rounded-xl border border-glass-border bg-base-300 text-base-content hover:border-primary hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-primary transition-colors duration-150 cursor-pointer"
            >
              <iconsLib.close className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 min-h-0 bg-base-100">
          {isFullscreenOpen && isActiveModalLoading && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-base-100/95 backdrop-blur-sm"
            >
              <div className="w-9 h-9 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
              <span className="text-xs font-semibold text-base-content/80">
                {activeView.loadingLabel}
              </span>
            </div>
          )}

          {isFullscreenOpen && hasOpenedModal2D && (
            <iframe
              src={VIEW_CONFIG["2d"].standaloneSrc}
              title={`${VIEW_CONFIG["2d"].title} Fullscreen`}
              onLoad={() => setIsModal2DLoading(false)}
              className={`w-full h-full border-0 bg-base-100 ${
                viewMode === "2d" ? "block" : "hidden"
              }`}
            />
          )}

          {isFullscreenOpen && hasOpenedModal3D && (
            <iframe
              src={VIEW_CONFIG["3d"].standaloneSrc}
              title={`${VIEW_CONFIG["3d"].title} Fullscreen`}
              onLoad={() => setIsModal3DLoading(false)}
              className={`w-full h-full border-0 bg-base-100 ${
                viewMode === "3d" ? "block" : "hidden"
              }`}
            />
          )}
        </div>
      </dialog>
    </section>
  );
};
