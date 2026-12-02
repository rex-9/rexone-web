import React from "react";
import { cn } from "../../helpers";
import { Tooltip } from "../common/Tooltip";

export interface ICheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  children?: React.ReactNode;
  containerClassName?: string;
  tooltip?: string;
}

export type CheckboxProps = ICheckboxProps;

export const Checkbox: React.FC<CheckboxProps> = ({
  children,
  className,
  containerClassName,
  tooltip,
  ...props
}) => {
  const checkboxInput = (
    <input
      {...props}
      type="checkbox"
      className={cn(
        "checkbox checkbox-primary checkbox-sm border-2 border-base-content/60 bg-base-200/60 hover:border-primary focus:border-primary checked:border-primary checked:bg-primary transition-colors disabled:opacity-60",
        className,
      )}
    />
  );

  if (!children && !containerClassName && !tooltip) {
    return checkboxInput;
  }

  return (
    <label
      className={cn(
        "flex cursor-pointer select-none items-center gap-2 rounded-xl border border-glass-border bg-glass-card hover:bg-glass-card-hover shadow-glass-card backdrop-blur-md px-3 py-2 text-body-s font-medium text-base-content transition-colors",
        containerClassName,
      )}
    >
      {checkboxInput}
      {(children || tooltip) && (
        <span className="inline-flex flex-1 items-center gap-1.5 min-w-0">
          {children ? <span className="truncate">{children}</span> : null}
          <Tooltip content={tooltip} />
        </span>
      )}
    </label>
  );
};

export default Checkbox;
