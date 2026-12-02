/**
 * RexOne Design System - FormField Molecule
 *
 * Canonical wrapper for grouped form controls (Radio groups, Checkbox grids,
 * Asset pickers, Badge selectors) providing unified label typography,
 * inline tooltip info icon, optional header action, and error/helper text.
 */

import React from "react";
import { cn } from "../../helpers";
import { Tooltip } from "../common/Tooltip";

export interface IFormFieldProps {
  label?: React.ReactNode;
  tooltip?: string;
  action?: React.ReactNode;
  helperText?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<IFormFieldProps> = ({
  label,
  tooltip,
  action,
  helperText,
  error,
  required = false,
  htmlFor,
  className,
  children,
}) => {
  const hasError = !!error;
  const displayText = error || helperText;

  return (
    <div className={cn("flex flex-col w-full", className)}>
      {(label || action) && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          {label && (
            <div className="flex items-center gap-1.5 min-w-0">
              <label
                htmlFor={htmlFor}
                className="text-body-s font-medium text-base-content"
              >
                {label}
                {required && <span className="ml-0.5 text-error">*</span>}
              </label>
              <Tooltip content={tooltip} />
            </div>
          )}
          {action && <div className="flex shrink-0 items-center">{action}</div>}
        </div>
      )}

      {children}

      {displayText && (
        <span
          className={cn(
            "text-caption text-xs mt-1",
            hasError ? "text-error" : "text-base-content/60",
          )}
        >
          {displayText}
        </span>
      )}
    </div>
  );
};

export default FormField;
