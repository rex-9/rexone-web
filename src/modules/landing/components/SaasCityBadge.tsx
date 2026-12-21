// src/modules/landing/components/SaasCityBadge.tsx

import React from "react";

export interface ISaasCityBadgeProps {
  className?: string;
}

export const SaasCityBadge: React.FC<ISaasCityBadgeProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`relative inline-flex group items-center justify-center ${className}`}
    >
      <a
        href="https://saascity.io"
        target="_blank"
        rel="noopener"
        className="relative z-10 inline-flex items-center justify-center rounded-2xl border border-glass-border bg-glass-card/90 backdrop-blur-xl p-1 transition-all duration-300 hover:border-primary/60 hover:shadow-[0_4px_18px_rgba(var(--color-primary-rgb),0.25)] hover:-translate-y-0.5 active:scale-95 cursor-pointer select-none no-underline"
      >
        <img
          src="https://saascity.io/badges/featured-dark.svg"
          alt="Featured on SaaSCity"
          width={150}
          height={54}
          className="h-13.5 w-37.5 rounded-xl object-contain block"
        />
      </a>
    </div>
  );
};

export default SaasCityBadge;
