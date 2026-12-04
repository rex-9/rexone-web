// src/modules/landing/components/LaunchScalerBadge.tsx

import React from "react";
import { TextLink } from "../../../design";

export interface ILaunchScalerBadgeProps {
  className?: string;
}

export const LaunchScalerBadge: React.FC<ILaunchScalerBadgeProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`relative inline-flex group items-center justify-center ${className}`}
    >
      <TextLink
        to="https://www.launchscaler.com/v/rexone.rex9.me?t=SvwcOqDhUv-iBp_wuOySaRArKkYaqPjW_IRML4hZgzU&utm_source=badge&utm_medium=referral"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="RexOne on LaunchScaler"
        className="relative z-10 inline-flex items-center justify-center rounded-2xl border border-glass-border bg-glass-card/90 backdrop-blur-xl p-1 transition-all duration-300 hover:border-primary/60 hover:shadow-[0_4px_18px_rgba(var(--color-primary-rgb),0.25)] hover:-translate-y-0.5 active:scale-95 cursor-pointer select-none no-underline"
        style={{ width: "280px", height: "62px" }}
      >
        <img
          src="https://www.launchscaler.com/api/badge/rexone.rex9.me/image?theme=light&variant=credential&tone=outline"
          alt="RexOne on LaunchScaler"
          width={272}
          height={58}
          loading="lazy"
          className="h-13.5 w-auto rounded-xl object-contain transition-all duration-300"
        />
      </TextLink>
    </div>
  );
};

export default LaunchScalerBadge;
