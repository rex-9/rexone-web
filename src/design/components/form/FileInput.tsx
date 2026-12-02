// src/design/components/form/FileInput.tsx

import React, { useRef } from "react";
import { cn } from "../../helpers";
import { Button } from "../button";
import { Tooltip } from "../common/Tooltip";
import {
  ButtonVariant,
  ButtonVariants,
  ComponentSize,
  ComponentSizes,
} from "../../constants";

export interface IFileInputProps {
  label?: string;
  tooltip?: string;
  accept?: string;
  buttonText?: React.ReactNode;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  multiple?: boolean;
  trigger?: React.ReactNode;
  size?: ComponentSize;
  variant?: ButtonVariant;
  buttonClassName?: string;
  onChange?: (file: File | null) => void;
  onFilesChange?: (files: File[]) => void;
}

export const FileInput: React.FC<IFileInputProps> = ({
  label,
  tooltip,
  accept,
  buttonText = "Choose File",
  helperText,
  error,
  disabled = false,
  fullWidth = true,
  className,
  multiple = false,
  trigger,
  size = ComponentSizes.MD,
  variant = ButtonVariants.SECONDARY,
  buttonClassName,
  onChange,
  onFilesChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasError = !!error;
  const displayText = error || helperText;

  const handleClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (onFilesChange) {
      onFilesChange(files);
    }
    if (onChange) {
      onChange(files.length > 0 ? files[0] : null);
    }
    e.target.value = "";
  };

  const triggerControl = trigger ? (
    <div
      className="inline-flex"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        handleClick();
      }}
    >
      {trigger}
    </div>
  ) : (
    <Button
      variant={variant}
      size={size}
      disabled={disabled}
      onClick={handleClick}
      className={cn(fullWidth ? "w-full sm:w-auto" : "w-auto", buttonClassName)}
    >
      {buttonText}
    </Button>
  );

  return (
    <div
      className={cn(
        "flex flex-col",
        fullWidth ? "w-full" : "w-auto",
        className,
      )}
    >
      {label && (
        <div className="flex items-center gap-1.5 mb-1">
          <span className="text-body-s font-medium text-base-content">
            {label}
          </span>
          <Tooltip content={tooltip} />
        </div>
      )}

      <input
        type="file"
        ref={fileInputRef}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />

      {triggerControl}

      {displayText && (
        <span
          className={cn(
            "text-caption text-xs mt-1 transition-colors duration-200",
            hasError ? "text-error font-medium" : "text-base-content/60",
          )}
        >
          {displayText}
        </span>
      )}
    </div>
  );
};
