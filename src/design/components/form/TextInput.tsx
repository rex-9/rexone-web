/**
 * RexOne Design System - Input Field Molecule
 *
 * Standard text input with label, helper text, and error states
 */

import React, { useId } from "react";
import { cn } from "../../helpers";
import { InputType, InputVariant, InputVariants } from "../../constants";
import { Tooltip } from "../common/Tooltip";

export interface ITextInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  type?: InputType | (string & {});
  label?: string;
  labelClassName?: string;
  helperText?: string;
  error?: string;
  fullWidth?: boolean;
  variant?: InputVariant;
  tooltip?: string;
  showCounter?: boolean;
}

export const TextInput: React.FC<ITextInputProps> = ({
  label,
  labelClassName,
  helperText,
  error,
  fullWidth = true,
  variant = InputVariants.DEFAULT,
  tooltip,
  showCounter = false,
  className,
  id,
  disabled,
  value,
  maxLength,
  ...props
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const hasError = !!error;
  const displayText = error || helperText;
  const isGlass = variant === InputVariants.GLASS;
  const currentLength =
    typeof value === "string"
      ? value.length
      : typeof value === "number"
        ? String(value).length
        : 0;

  return (
    <div className={cn("flex flex-col", fullWidth && "w-full")}>
      {label && (
        <div className="flex items-center gap-1.5 mb-1">
          <label
            htmlFor={inputId}
            className={cn(
              "text-body-s font-medium text-base-content",
              labelClassName,
            )}
          >
            {label}
          </label>
          <Tooltip content={tooltip} />
        </div>
      )}

      <div className="relative flex items-center w-full">
        <input
          {...props}
          id={inputId}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          className={cn(
            "w-full transition-all duration-200 ease-out focus:outline-none text-body-m font-primary",
            isGlass
              ? "bg-transparent text-base-content border-0 border-b border-glass-border rounded-none px-0 py-3 placeholder:text-base-content/50 focus:border-b-primary focus:ring-0 focus:shadow-[0_1px_0_0_var(--color-primary)]"
              : "px-4 py-3 rounded-xl border bg-glass-card text-base-content placeholder:text-base-content/40 shadow-glass-card backdrop-blur-md hover:border-glass-border-hover focus:ring-1 focus:ring-primary focus:border-primary",
            !label && tooltip ? "pr-10" : "",
            hasError &&
              (isGlass
                ? "border-b-error focus:border-b-error"
                : "border-error focus:ring-error focus:border-error"),
            !hasError && !isGlass && "border-glass-border",
            disabled &&
              (isGlass
                ? "opacity-50 cursor-not-allowed"
                : "opacity-50 cursor-not-allowed bg-glass-card-hover"),
            className,
          )}
        />

        {!label && tooltip && (
          <div className="absolute right-3 flex items-center z-10">
            <Tooltip content={tooltip} iconClassName="h-4 w-4" />
          </div>
        )}
      </div>

      {(displayText || (showCounter && maxLength)) && (
        <div className="flex justify-between items-center gap-2 mt-1">
          {displayText && (
            <span
              className={cn(
                "text-caption text-xs",
                hasError ? "text-error" : "text-base-content/60",
              )}
            >
              {displayText}
            </span>
          )}

          {showCounter && maxLength && (
            <span
              className={cn(
                "text-xs ml-auto font-mono",
                currentLength > maxLength * 0.9
                  ? "text-warning"
                  : "text-base-content/50",
              )}
            >
              {currentLength} / {maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
