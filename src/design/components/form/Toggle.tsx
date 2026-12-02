// src/design/components/form/Toggle.tsx

import React, { useId } from "react";
import { cn } from "../../helpers";
import { ComponentSize, ComponentSizes } from "../../constants";
import { Tooltip } from "../common/Tooltip";

export const TOGGLE_LABEL_POSITIONS = {
  LEFT: "left",
  RIGHT: "right",
} as const;

export type TToggleLabelPosition =
  (typeof TOGGLE_LABEL_POSITIONS)[keyof typeof TOGGLE_LABEL_POSITIONS];

export interface IToggleProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange"
> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: React.ReactNode;
  children?: React.ReactNode;
  description?: React.ReactNode;
  labelPosition?: TToggleLabelPosition;
  size?: ComponentSize;
  tooltip?: string;
  containerClassName?: string;
}

export type ToggleProps = IToggleProps;

const TOGGLE_SIZE_CLASSES: Partial<
  Record<ComponentSize, { track: string; thumb: string; on: string }>
> = {
  [ComponentSizes.SM]: {
    track: "h-5 w-9",
    thumb: "h-4 w-4",
    on: "translate-x-4",
  },
  [ComponentSizes.MD]: {
    track: "h-6 w-11",
    thumb: "h-5 w-5",
    on: "translate-x-5",
  },
  [ComponentSizes.LG]: {
    track: "h-7 w-14",
    thumb: "h-6 w-6",
    on: "translate-x-7",
  },
};

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onCheckedChange,
  label,
  children,
  description,
  labelPosition = TOGGLE_LABEL_POSITIONS.RIGHT,
  size = ComponentSizes.MD,
  tooltip,
  disabled = false,
  className,
  containerClassName,
  id,
  ...props
}) => {
  const generatedId = useId();
  const toggleId = id || generatedId;
  const resolvedLabel = label ?? children;
  const currentSize =
    TOGGLE_SIZE_CLASSES[size] || TOGGLE_SIZE_CLASSES[ComponentSizes.MD]!;

  const toggleButton = (
    <button
      {...props}
      id={toggleId}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onCheckedChange(!checked);
      }}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-all duration-200 ease-out",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100",
        checked
          ? "border-primary bg-primary shadow-neon"
          : "border-base-content/20 bg-base-300 hover:border-primary/50",
        disabled && "cursor-not-allowed opacity-50",
        currentSize.track,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block rounded-full bg-white shadow-sm transition-transform duration-200 ease-out",
          currentSize.thumb,
          checked ? currentSize.on : "translate-x-0",
        )}
      />
    </button>
  );

  if (!resolvedLabel && !description && !tooltip && !containerClassName) {
    return toggleButton;
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3",
        labelPosition === TOGGLE_LABEL_POSITIONS.LEFT && "flex-row-reverse",
        disabled && "opacity-60",
        containerClassName,
      )}
    >
      {toggleButton}
      {(resolvedLabel || description || tooltip) && (
        <div className="flex min-w-0 flex-col">
          <div className="inline-flex items-center gap-1.5">
            {resolvedLabel && (
              <label
                htmlFor={toggleId}
                className={cn(
                  "text-body-s font-medium text-base-content select-none",
                  disabled ? "cursor-not-allowed" : "cursor-pointer",
                )}
              >
                {resolvedLabel}
              </label>
            )}
            <Tooltip content={tooltip} />
          </div>
          {description && (
            <span className="text-caption text-xs text-base-content/60">
              {description}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Toggle;
