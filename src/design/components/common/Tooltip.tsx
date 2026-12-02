// src/design/components/common/Tooltip.tsx

import React from "react";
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
}

const POSITION_CLASSES: Record<TooltipPosition, string> = {
  [TooltipPositions.TOP]: "tooltip-top",
  [TooltipPositions.BOTTOM]: "tooltip-bottom",
  [TooltipPositions.LEFT]: "tooltip-left",
  [TooltipPositions.RIGHT]: "tooltip-right",
};

export const Tooltip: React.FC<ITooltipProps> = ({
  content,
  position = TooltipPositions.TOP,
  className,
  iconClassName,
  children,
  ...props
}) => {
  if (!content) {
    return children ? <>{children}</> : null;
  }

  return (
    <span
      {...props}
      className={cn(
        "tooltip inline-flex shrink-0 items-center",
        POSITION_CLASSES[position],
        !children &&
          "text-base-content/50 hover:text-base-content transition-colors cursor-help",
        className,
      )}
      data-tip={content}
    >
      {children ?? (
        <iconsLib.info className={cn("h-3.5 w-3.5", iconClassName)} />
      )}
    </span>
  );
};
