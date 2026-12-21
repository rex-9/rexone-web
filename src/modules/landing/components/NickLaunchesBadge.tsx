// src/modules/landing/components/NickLaunchesBadge.tsx

import React from "react";

export interface INickLaunchesBadgeProps {
  className?: string;
}

export const NickLaunchesBadge: React.FC<INickLaunchesBadgeProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`relative inline-flex group items-center justify-center ${className}`}
    >
      <a
        href="https://nicklaunches.com/products/rexone/"
        target="_blank"
        rel="noopener"
        className="relative z-10 inline-flex items-center justify-center rounded-2xl border border-glass-border bg-glass-card/90 backdrop-blur-xl p-1 transition-all duration-300 hover:border-primary/60 hover:shadow-[0_4px_18px_rgba(var(--color-primary-rgb),0.25)] hover:-translate-y-0.5 active:scale-95 cursor-pointer select-none no-underline"
      >
        <img
          src="https://nicklaunches.com/badges/featured-dark.png"
          alt="RexOne on Nick Launches"
          width={244}
          height={56}
          className="h-13.5 w-auto rounded-xl object-contain block"
        />
      </a>
    </div>
  );
};

export default NickLaunchesBadge;
