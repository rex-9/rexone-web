// src/design/components/form/RatingSlider.tsx
import React from "react";
import { cn } from "../../helpers";
import { Badge } from "../common/Badge";
import { Tooltip } from "../common/Tooltip";
import { BadgeVariants, ComponentSizes } from "../../constants";

export interface IRatingSliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
  tooltip?: string;
  className?: string;
  disabled?: boolean;
}

const getSentiment = (rating: number): { emoji: string; text: string } => {
  if (rating <= 2) return { emoji: "😞", text: "Needs Work" };
  if (rating <= 4) return { emoji: "😕", text: "Could Be Better" };
  if (rating <= 6) return { emoji: "😐", text: "Neutral" };
  if (rating <= 8) return { emoji: "🙂", text: "Good" };
  return { emoji: "🤩", text: "Exceptional!" };
};

export const RatingSlider: React.FC<IRatingSliderProps> = ({
  value,
  onChange,
  min = 1,
  max = 10,
  label,
  tooltip,
  className,
  disabled = false,
}) => {
  const sentiment = getSentiment(value);

  return (
    <div className={cn("flex flex-col gap-2 w-full", className)}>
      <div className="flex justify-between items-center gap-2">
        {label && (
          <div className="inline-flex items-center gap-1.5">
            <span className="text-body-s font-medium text-base-content">
              {label}
            </span>
            <Tooltip content={tooltip} />
          </div>
        )}
        <Badge
          variant={BadgeVariants.PRIMARY}
          size={ComponentSizes.SM}
          className="gap-1.5 font-medium py-1.5 px-3"
        >
          <span>{sentiment.emoji}</span>
          <span className="font-bold">
            {value} / {max}
          </span>
          <span className="opacity-80">({sentiment.text})</span>
        </Badge>
      </div>

      <div className="w-full">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          step={1}
          onChange={(e) => onChange(Number(e.target.value))}
          disabled={disabled}
          className="range range-primary text-primary range-xs w-full"
        />
        <div className="flex justify-between text-caption px-1 mt-1 text-base-content/50 font-mono">
          <span>{min} (Low)</span>
          <span>5</span>
          <span>{max} (High)</span>
        </div>
      </div>
    </div>
  );
};

export default RatingSlider;
