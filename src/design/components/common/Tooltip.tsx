// src/design/components/common/Tooltip.tsx

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { iconsLib } from "../../../assets";
import { cn } from "../../helpers";

export const TooltipPositions = {
  TOP: "top",
  BOTTOM: "bottom",
  LEFT: "left",
  RIGHT: "right",
} as const;

export type TooltipPosition =
  (typeof TooltipPositions)[keyof typeof TooltipPositions];

export interface ITooltipProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  "content"
> {
  content?: string;
  position?: TooltipPosition;
  iconClassName?: string;
  floating?: boolean;
}

const POSITION_CLASSES: Record<TooltipPosition, string> = {
  [TooltipPositions.TOP]: "tooltip-top",
  [TooltipPositions.BOTTOM]: "tooltip-bottom",
  [TooltipPositions.LEFT]: "tooltip-left",
  [TooltipPositions.RIGHT]: "tooltip-right",
};

const FLOATING_OFFSET_PX = 10;
const VIEWPORT_PADDING_PX = 12;

export const Tooltip: React.FC<ITooltipProps> = ({
  content,
  position = TooltipPositions.TOP,
  className,
  iconClassName,
  floating = true,
  children,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...props
}) => {
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const tooltipRef = useRef<HTMLSpanElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    resolvedPosition: TooltipPosition;
  } | null>(null);

  const computeCoords = useCallback(() => {
    if (!content || !triggerRef.current || typeof window === "undefined") {
      return;
    }

    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let resolvedPosition = position;

    // Flip top/bottom or left/right if too close to viewport edge
    if (resolvedPosition === TooltipPositions.TOP && rect.top < 84) {
      resolvedPosition = TooltipPositions.BOTTOM;
    } else if (
      resolvedPosition === TooltipPositions.BOTTOM &&
      vh - rect.bottom < 84
    ) {
      resolvedPosition = TooltipPositions.TOP;
    } else if (resolvedPosition === TooltipPositions.LEFT && rect.left < 220) {
      resolvedPosition = TooltipPositions.RIGHT;
    } else if (
      resolvedPosition === TooltipPositions.RIGHT &&
      vw - rect.right < 220
    ) {
      resolvedPosition = TooltipPositions.LEFT;
    }

    const centerX = rect.left + rect.width / 2;
    const clampedX = Math.max(
      VIEWPORT_PADDING_PX + 120,
      Math.min(vw - VIEWPORT_PADDING_PX - 120, centerX),
    );

    if (resolvedPosition === TooltipPositions.RIGHT) {
      setCoords({
        top: Math.max(
          VIEWPORT_PADDING_PX + 24,
          Math.min(vh - VIEWPORT_PADDING_PX - 24, rect.top + rect.height / 2),
        ),
        left: Math.min(
          vw - VIEWPORT_PADDING_PX - 160,
          rect.right + FLOATING_OFFSET_PX,
        ),
        resolvedPosition,
      });
    } else if (resolvedPosition === TooltipPositions.LEFT) {
      setCoords({
        top: Math.max(
          VIEWPORT_PADDING_PX + 24,
          Math.min(vh - VIEWPORT_PADDING_PX - 24, rect.top + rect.height / 2),
        ),
        left: Math.max(
          VIEWPORT_PADDING_PX + 160,
          rect.left - FLOATING_OFFSET_PX,
        ),
        resolvedPosition,
      });
    } else if (resolvedPosition === TooltipPositions.BOTTOM) {
      setCoords({
        top: rect.bottom + FLOATING_OFFSET_PX,
        left: clampedX,
        resolvedPosition,
      });
    } else {
      setCoords({
        top: rect.top - FLOATING_OFFSET_PX,
        left: clampedX,
        resolvedPosition,
      });
    }
  }, [content, position]);

  const openTooltip = useCallback(() => {
    setIsOpen(true);
    computeCoords();
  }, [computeCoords]);

  const closeTooltip = useCallback(() => {
    setIsOpen(false);
    setCoords(null);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleDismiss = () => closeTooltip();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeTooltip();
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        !triggerRef.current?.contains(target) &&
        !tooltipRef.current?.contains(target)
      ) {
        closeTooltip();
      }
    };

    window.addEventListener("scroll", handleDismiss, true);
    window.addEventListener("resize", handleDismiss);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", handleDismiss);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [closeTooltip, isOpen]);

  if (!content) {
    return children ? <>{children}</> : null;
  }

  const usePortal = floating && typeof document !== "undefined";
  const resolvedPos = coords?.resolvedPosition ?? position;
  const isCompactSingleLine =
    (resolvedPos === TooltipPositions.RIGHT ||
      resolvedPos === TooltipPositions.LEFT) &&
    content.length <= 28;

  return (
    <>
      <span
        {...props}
        ref={triggerRef}
        onMouseEnter={(e) => {
          openTooltip();
          onMouseEnter?.(e);
        }}
        onMouseLeave={(e) => {
          closeTooltip();
          onMouseLeave?.(e);
        }}
        onFocus={(e) => {
          openTooltip();
          onFocus?.(e);
        }}
        onBlur={(e) => {
          closeTooltip();
          onBlur?.(e);
        }}
        onClick={(e) => {
          if (!children) {
            e.preventDefault();
            e.stopPropagation();
            if (isOpen) {
              closeTooltip();
            } else {
              openTooltip();
            }
          }
          props.onClick?.(e);
        }}
        className={cn(
          "inline-flex shrink-0 items-center",
          !usePortal && "tooltip",
          !usePortal && POSITION_CLASSES[position],
          !children &&
            "rounded-full p-1 -m-1 text-base-content/55 hover:bg-glass-card hover:text-base-content transition-colors cursor-help",
          className,
        )}
        role={children ? props.role : "button"}
        tabIndex={children ? props.tabIndex : (props.tabIndex ?? 0)}
        aria-label={children ? props["aria-label"] : content}
        data-tip={!usePortal ? content : undefined}
      >
        {children ?? (
          <iconsLib.info className={cn("h-3.5 w-3.5", iconClassName)} />
        )}
      </span>

      {usePortal &&
        isOpen &&
        coords &&
        createPortal(
          <span
            ref={tooltipRef}
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
            className={cn(
              "pointer-events-none fixed z-50 rounded-xl border border-glass-border-hover bg-base-100/95 px-3 py-2 text-xs font-medium leading-relaxed text-base-content shadow-xl backdrop-blur-xl",
              isCompactSingleLine
                ? "whitespace-nowrap"
                : "max-w-72 whitespace-normal text-left",
              resolvedPos === TooltipPositions.RIGHT && "-translate-y-1/2",
              resolvedPos === TooltipPositions.LEFT &&
                "-translate-x-full -translate-y-1/2",
              resolvedPos === TooltipPositions.TOP &&
                "-translate-x-1/2 -translate-y-full",
              resolvedPos === TooltipPositions.BOTTOM && "-translate-x-1/2",
            )}
          >
            {content}
          </span>,
          document.body,
        )}
    </>
  );
};
