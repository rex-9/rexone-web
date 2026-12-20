// src/design/components/form/Dropdown.tsx

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { iconsLib } from "../../../assets";
import { DropdownSizes, type DropdownSize } from "../../constants";
import { cn } from "../../helpers";
import { Tooltip } from "../common/Tooltip";

export { DropdownSizes, type DropdownSize };

export const DROPDOWN_SEARCH_AUTO_THRESHOLD = 8;

const PANEL_VIEWPORT_MARGIN = 8;
const PANEL_TRIGGER_OFFSET = 6;
const PANEL_MIN_WIDTH = 220;
const PANEL_PREFERRED_SPACE = 260;
const PANEL_LIST_MAX_HEIGHT = 240;
const PANEL_SEARCH_HEADER_HEIGHT = 56;

export interface IDropdownOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export interface IDropdownTriggerRect {
  top: number;
  bottom: number;
  left: number;
  width: number;
}

export interface IDropdownViewport {
  width: number;
  height: number;
}

export interface IDropdownPanelPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  listMaxHeight: number;
  placement: "bottom" | "top";
}

export function shouldEnableDropdownSearch(
  optionCount: number,
  searchable: boolean | undefined,
  multiple: boolean,
): boolean {
  if (multiple) return false;
  if (typeof searchable === "boolean") return searchable;
  return optionCount >= DROPDOWN_SEARCH_AUTO_THRESHOLD;
}

export function filterDropdownOptions(
  options: IDropdownOption[],
  query: string,
): IDropdownOption[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return options;

  return options.filter((opt) => {
    const labelMatch = opt.label.toLowerCase().includes(normalized);
    const valueMatch = opt.value.toLowerCase().includes(normalized);
    const groupMatch = opt.group
      ? opt.group.toLowerCase().includes(normalized)
      : false;
    return labelMatch || valueMatch || groupMatch;
  });
}

export function groupDropdownOptions(
  options: IDropdownOption[],
): Array<[string, IDropdownOption[]]> | null {
  const hasGroups = options.some((opt) => Boolean(opt.group));
  if (!hasGroups) return null;

  const groups = new Map<string, IDropdownOption[]>();
  options.forEach((opt) => {
    const groupName = opt.group || "";
    const existing = groups.get(groupName);
    if (existing) {
      existing.push(opt);
    } else {
      groups.set(groupName, [opt]);
    }
  });
  return Array.from(groups.entries());
}

export function computeDropdownPanelPosition(
  triggerRect: IDropdownTriggerRect,
  viewport: IDropdownViewport,
): IDropdownPanelPosition {
  const maxWidth = Math.max(160, viewport.width - PANEL_VIEWPORT_MARGIN * 2);
  const width = Math.min(Math.max(triggerRect.width, PANEL_MIN_WIDTH), maxWidth);
  const left = Math.max(
    PANEL_VIEWPORT_MARGIN,
    Math.min(triggerRect.left, viewport.width - width - PANEL_VIEWPORT_MARGIN),
  );

  const spaceBelow =
    viewport.height -
    triggerRect.bottom -
    PANEL_TRIGGER_OFFSET -
    PANEL_VIEWPORT_MARGIN;
  const spaceAbove =
    triggerRect.top - PANEL_TRIGGER_OFFSET - PANEL_VIEWPORT_MARGIN;
  const placement: "bottom" | "top" =
    spaceBelow < PANEL_PREFERRED_SPACE && spaceAbove > spaceBelow
      ? "top"
      : "bottom";

  const availableSpace = placement === "top" ? spaceAbove : spaceBelow;
  const listMaxHeight = Math.max(
    120,
    Math.min(PANEL_LIST_MAX_HEIGHT, availableSpace - PANEL_SEARCH_HEADER_HEIGHT),
  );

  if (placement === "top") {
    return {
      bottom: viewport.height - triggerRect.top + PANEL_TRIGGER_OFFSET,
      left,
      width,
      listMaxHeight,
      placement,
    };
  }

  return {
    top: triggerRect.bottom + PANEL_TRIGGER_OFFSET,
    left,
    width,
    listMaxHeight,
    placement,
  };
}

export function getNextEnabledOptionIndex(
  options: IDropdownOption[],
  currentIndex: number,
  direction: 1 | -1,
): number {
  const total = options.length;
  if (total === 0) return -1;

  for (let step = 1; step <= total; step += 1) {
    const start = currentIndex < 0 ? (direction === 1 ? -1 : 0) : currentIndex;
    const candidate = (start + direction * step + total) % total;
    if (!options[candidate]?.disabled) {
      return candidate;
    }
  }

  return -1;
}

interface IDropdownBaseProps {
  options: IDropdownOption[];
  label?: string;
  tooltip?: string;
  error?: string;
  placeholder?: string;
  className?: string;
  containerClassName?: string;
  disabled?: boolean;
  size?: DropdownSize;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  labelAction?: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptySearchText?: string;
}

type TSingleDropdownProps = IDropdownBaseProps & {
  value: string;
  onValueChange: (value: string) => void;
  multiple?: false;
};

type TMultiDropdownProps = IDropdownBaseProps & {
  value: string[];
  onValueChange: (value: string[]) => void;
  multiple: true;
};

export type IDropdownProps = TSingleDropdownProps | TMultiDropdownProps;

const sizeClasses: Record<DropdownSize, string> = {
  sm: "select-sm text-body-s h-9 min-h-9 px-3 py-1",
  md: "select-md text-body-m h-10 min-h-10 px-4 py-2",
  lg: "select-lg text-body-l h-12 min-h-12 px-4 py-2.5",
};

const triggerSizeClasses: Record<DropdownSize, string> = {
  sm: "text-body-s h-9 min-h-9 px-3 py-1",
  md: "text-body-m h-10 min-h-10 px-4 py-2",
  lg: "text-body-l h-12 min-h-12 px-4 py-2.5",
};

export const Dropdown: React.FC<IDropdownProps> = ({
  options,
  value,
  onValueChange,
  label,
  tooltip,
  error,
  placeholder,
  className,
  containerClassName,
  disabled,
  size = DropdownSizes.MD,
  icon,
  fullWidth = true,
  labelAction,
  searchable,
  searchPlaceholder = "Search...",
  emptySearchText = "No matches found",
  multiple = false,
  ...props
}) => {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [panelPosition, setPanelPosition] =
    useState<IDropdownPanelPosition | null>(null);

  const isSearchable = shouldEnableDropdownSearch(
    options.length,
    searchable,
    multiple,
  );

  const hasEmptyOption = options.some((opt) => opt.value === "");
  const groupedOptions = useMemo(
    () => groupDropdownOptions(options),
    [options],
  );

  const filteredOptions = useMemo(
    () => filterDropdownOptions(options, searchQuery),
    [options, searchQuery],
  );

  const filteredGroups = useMemo(
    () => groupDropdownOptions(filteredOptions),
    [filteredOptions],
  );

  const flatFilteredIndexByValue = useMemo(() => {
    const indexMap = new Map<string, number>();
    filteredOptions.forEach((opt, idx) => {
      indexMap.set(opt.value, idx);
    });
    return indexMap;
  }, [filteredOptions]);

  const selectedOption = useMemo(() => {
    if (multiple) return undefined;
    return options.find((opt) => opt.value === value);
  }, [multiple, options, value]);

  const updatePanelPosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl || typeof window === "undefined") return;
    const rect = triggerEl.getBoundingClientRect();
    setPanelPosition(
      computeDropdownPanelPosition(
        {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          width: rect.width,
        },
        {
          width: window.innerWidth,
          height: window.innerHeight,
        },
      ),
    );
  }, []);

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    setSearchQuery("");
    setActiveIndex(-1);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    setSearchQuery("");
    const currentSelectedIdx = multiple
      ? -1
      : options.findIndex((opt) => opt.value === value && !opt.disabled);
    const initialIndex =
      currentSelectedIdx >= 0
        ? currentSelectedIdx
        : getNextEnabledOptionIndex(options, -1, 1);
    setActiveIndex(initialIndex);
    setIsOpen(true);
  }, [disabled, multiple, options, value]);

  const handleSelectOption = useCallback(
    (option: IDropdownOption) => {
      if (option.disabled || multiple) return;
      (onValueChange as (next: string) => void)(option.value);
      closeMenu(true);
    },
    [closeMenu, multiple, onValueChange],
  );

  useLayoutEffect(() => {
    if (!isOpen || !isSearchable) return;
    updatePanelPosition();
  }, [isOpen, isSearchable, updatePanelPosition]);

  useEffect(() => {
    if (!isOpen || !isSearchable) return;

    searchInputRef.current?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      closeMenu(false);
    };

    const handleViewportChange = () => {
      updatePanelPosition();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [closeMenu, isOpen, isSearchable, updatePanelPosition]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    const activeEl = optionRefs.current[activeIndex];
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, isOpen]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    setSearchQuery(nextQuery);
    const nextOptions = filterDropdownOptions(options, nextQuery);
    setActiveIndex(getNextEnabledOptionIndex(nextOptions, -1, 1));
  };

  const handlePanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        getNextEnabledOptionIndex(filteredOptions, prev, 1),
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        getNextEnabledOptionIndex(filteredOptions, prev, -1),
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const targetOption = filteredOptions[activeIndex];
      if (targetOption && !targetOption.disabled) {
        handleSelectOption(targetOption);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }

    if (event.key === "Tab") {
      closeMenu(false);
    }
  };

  const handleTriggerKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const direction = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex((prev) =>
          getNextEnabledOptionIndex(filteredOptions, prev, direction),
        );
      }
      return;
    }

    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const handleNativeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (multiple) {
      (onValueChange as (next: string[]) => void)(
        Array.from(event.target.selectedOptions, (option) => option.value),
      );
      return;
    }

    (onValueChange as (next: string) => void)(event.target.value);
  };

  const renderSearchOption = (option: IDropdownOption) => {
    const idx = flatFilteredIndexByValue.get(option.value) ?? -1;
    const isSelected = !multiple && option.value === value;
    const isActive = idx === activeIndex;

    return (
      <button
        key={option.value}
        ref={(el) => {
          if (idx >= 0) {
            optionRefs.current[idx] = el;
          }
        }}
        type="button"
        role="option"
        aria-selected={isSelected}
        aria-disabled={Boolean(option.disabled)}
        disabled={option.disabled}
        onMouseEnter={() => {
          if (!option.disabled && idx >= 0) {
            setActiveIndex(idx);
          }
        }}
        onClick={() => handleSelectOption(option)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-body-s transition-colors duration-150",
          "disabled:cursor-not-allowed disabled:opacity-40",
          isSelected
            ? "bg-primary/12 font-semibold text-primary"
            : "text-base-content",
          isActive && !isSelected && "bg-base-content/8",
          isActive && isSelected && "bg-primary/18",
        )}
      >
        <span className="min-w-0 truncate">{option.label}</span>
        {isSelected && (
          <iconsLib.checkr className="h-4 w-4 shrink-0 text-primary" />
        )}
      </button>
    );
  };

  return (
    <div
      className={cn(
        "min-w-0",
        fullWidth ? "w-full" : "w-auto",
        containerClassName,
      )}
    >
      {(label || labelAction) && (
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {label && (
              <label className="block truncate text-body-s font-medium text-base-content">
                {label}
              </label>
            )}
            <Tooltip content={tooltip} />
          </div>
          {labelAction && <div className="shrink-0">{labelAction}</div>}
        </div>
      )}

      {isSearchable && !multiple ? (
        <div className="relative flex min-w-0 items-center">
          {icon && (
            <div className="pointer-events-none absolute left-3 z-10 flex items-center text-base-content/50">
              {icon}
            </div>
          )}
          <button
            ref={triggerRef}
            type="button"
            role="combobox"
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-controls={isOpen ? listboxId : undefined}
            disabled={disabled}
            onClick={() => (isOpen ? closeMenu(false) : openMenu())}
            onKeyDown={handleTriggerKeyDown}
            className={cn(
              "flex w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-xl font-medium text-left",
              "bg-base-200/90 text-base-content",
              "border border-glass-border shadow-glass-card",
              "hover:border-glass-border-hover focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary",
              "transition-colors duration-150",
              "disabled:opacity-40 disabled:cursor-not-allowed",
              triggerSizeClasses[size],
              icon && "pl-9",
              error && "border-error focus:ring-error/20 focus:border-error",
              className,
            )}
          >
            <span
              className={cn(
                "min-w-0 truncate",
                !selectedOption && "text-base-content/60",
              )}
            >
              {selectedOption ? selectedOption.label : placeholder || ""}
            </span>
            <iconsLib.chevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-base-content/60 transition-transform duration-150",
                isOpen && "rotate-180",
              )}
            />
          </button>

          {isOpen &&
            panelPosition &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={panelRef}
                onKeyDown={handlePanelKeyDown}
                style={{
                  top: panelPosition.top,
                  bottom: panelPosition.bottom,
                  left: panelPosition.left,
                  width: panelPosition.width,
                }}
                className={cn(
                  "fixed z-60 overflow-hidden rounded-xl border border-glass-border bg-base-200 text-base-content shadow-xl",
                  panelPosition.placement === "top"
                    ? "origin-bottom"
                    : "origin-top",
                )}
              >
                <div className="border-b border-glass-border p-2">
                  <div className="relative flex items-center">
                    <iconsLib.search className="pointer-events-none absolute left-2.5 h-4 w-4 text-base-content/50" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={handleSearchChange}
                      placeholder={searchPlaceholder}
                      aria-label={searchPlaceholder}
                      className={cn(
                        "h-9 w-full rounded-lg border border-glass-border bg-base-100 pl-8 pr-8 text-body-s text-base-content",
                        "placeholder:text-base-content/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
                      )}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setActiveIndex(
                            getNextEnabledOptionIndex(options, -1, 1),
                          );
                          searchInputRef.current?.focus();
                        }}
                        aria-label="Clear search"
                        className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-md text-base-content/50 hover:bg-base-content/8 hover:text-base-content"
                      >
                        <iconsLib.close className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div
                  id={listboxId}
                  role="listbox"
                  style={{ maxHeight: panelPosition.listMaxHeight }}
                  className="overflow-y-auto p-1.5"
                >
                  {filteredOptions.length === 0 ? (
                    <div className="px-3 py-4 text-center text-body-s text-base-content/60">
                      {emptySearchText}
                    </div>
                  ) : filteredGroups ? (
                    filteredGroups.map(([groupName, groupOpts]) => (
                      <div key={groupName || "__ungrouped__"} className="mb-1 last:mb-0">
                        {groupName && (
                          <div className="px-2.5 py-1 text-label-s font-semibold uppercase tracking-wide text-base-content/50">
                            {groupName}
                          </div>
                        )}
                        <div className="space-y-0.5">
                          {groupOpts.map(renderSearchOption)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="space-y-0.5">
                      {filteredOptions.map(renderSearchOption)}
                    </div>
                  )}
                </div>
              </div>,
              document.body,
            )}
        </div>
      ) : (
        <div className="relative flex min-w-0 items-center">
          {icon && (
            <div className="pointer-events-none absolute left-3 z-10 flex items-center text-base-content/50">
              {icon}
            </div>
          )}
          <select
            {...props}
            value={value}
            onChange={handleNativeChange}
            disabled={disabled}
            multiple={multiple}
            className={cn(
              "select select-bordered min-w-0 w-full max-w-full truncate rounded-xl font-medium",
              "bg-base-200/90 text-base-content",
              "border border-glass-border shadow-glass-card",
              "hover:border-glass-border-hover focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary",
              "transition-colors duration-150",
              "disabled:opacity-40 disabled:cursor-not-allowed",
              sizeClasses[size],
              icon && "pl-9",
              error && "border-error focus:ring-error/20 focus:border-error",
              className,
            )}
          >
            {placeholder && !hasEmptyOption && (
              <option
                value=""
                disabled
                className="bg-base-200 text-base-content/60"
              >
                {placeholder}
              </option>
            )}
            {groupedOptions
              ? groupedOptions.map(([groupName, groupOpts]) =>
                  groupName ? (
                    <optgroup
                      key={groupName}
                      label={groupName}
                      className="bg-base-200 text-base-content font-semibold"
                    >
                      {groupOpts.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          disabled={opt.disabled}
                          className="bg-base-200 text-base-content py-1.5"
                        >
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : (
                    groupOpts.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        disabled={opt.disabled}
                        className="bg-base-200 text-base-content py-1.5"
                      >
                        {opt.label}
                      </option>
                    ))
                  ),
                )
              : options.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    className="bg-base-200 text-base-content py-1.5"
                  >
                    {option.label}
                  </option>
                ))}
          </select>
        </div>
      )}

      {error && <p className="mt-1 text-body-s text-error">{error}</p>}
    </div>
  );
};

export default Dropdown;
