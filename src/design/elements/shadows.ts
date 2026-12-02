// src/design/elements/shadows.ts
import { colors } from "./colors";

/**
 * RexOne Design System - Shadow & Glow Tokens
 * Single source of truth for box shadows, drop shadows, and text glow effects.
 */

export const themeShadows = {
  day: {
    glassCard: `0 4px 16px ${colors.shadow.slateSm}, 0 1px 3px ${colors.shadow.slateXs}`,
    glassHover: `0 8px 24px ${colors.shadow.glassDayHover}, 0 2px 6px ${colors.shadow.slateSm}`,
  },
  night: {
    glassCard: `0 6px 30px ${colors.shadow.glassNightCard}`,
    glassHover: `0 8px 32px ${colors.shadow.glassNightHover}`,
  },
} as const;

export const shadows = {
  xs: `0px 1px 3px ${colors.shadow.blackXs}`,
  sm: `0px 2px 6px ${colors.shadow.blackSm}`,
  md: `0px 4px 12px ${colors.shadow.blackMd}`,
  glow: `0px 0px 20px ${colors.shadow.glow}`,
  neon: `0 0 8px ${colors.primary}, 0 0 25px ${colors.primaryDark}`,
  "neon-lg": `0 0 8px ${colors.primary}, 0 0 25px ${colors.primaryDark}, 0 0 50px ${colors.glowOuter}`,
  "glass-card": "var(--shadow-glass-card)",
  "glass-hover": "var(--shadow-glass-hover)",
} as const;

export const dropShadows = {
  neon: [
    "0 0 2px var(--color-glow-white)",
    "0 0 6px var(--color-primary)",
    "0 0 14px var(--color-primary-dark)",
  ],
  "neon-hover": [
    "0 0 4px var(--color-glow-white)",
    "0 0 10px var(--color-primary-light)",
    "0 0 22px var(--color-primary)",
    "0 0 34px var(--color-primary-dark)",
  ],
} as const;

export const textShadows = {
  heroSign:
    "0 0 0.6rem var(--color-glow-white), 0 0 1.5rem var(--color-primary), -0.2rem 0.1rem 1rem var(--color-primary), 0.2rem 0.1rem 1rem var(--color-primary), 0 -0.5rem 2rem var(--color-primary-dark), 0 0.5rem 3rem var(--color-primary-dark)",
  headingGlow:
    "0 0 0.6rem var(--color-glow-white), 0 0 1.5rem var(--color-primary), -0.2rem 0.1rem 1rem var(--color-primary), 0.2rem 0.1rem 1rem var(--color-primary), 0 -0.5rem 2rem var(--color-primary-dark), 0 0.5rem 3rem var(--color-primary-dark)",
  cardHeading:
    "0 0 6px var(--color-glow-white), 0 0 12px var(--color-primary), 0 0 18px var(--color-primary-dark)",
  navActive:
    "0 0 6px var(--color-glow-white), 0 0 12px var(--color-primary), 0 0 16px var(--color-primary-dark), 0 0 22px var(--color-glow-outer)",
  flickerFull:
    "-1px -1px 0px var(--color-glow-white), 1px 1px 0px var(--color-glow-white), 0 0 10px var(--color-glow-white), 0 0 20px var(--color-primary), 0 0 30px var(--color-primary), 0 0 40px var(--color-primary), 0 0 50px var(--color-primary-dark), 0 0 70px var(--color-primary-dark), 0 0 80px var(--color-glow-outer), 0 0 100px var(--color-glow-outer)",
} as const;

export type Shadows = typeof shadows;
export type ShadowKey = keyof typeof shadows;
export type DropShadows = typeof dropShadows;
export type DropShadowKey = keyof typeof dropShadows;
export type TextShadowKey = keyof typeof textShadows;
