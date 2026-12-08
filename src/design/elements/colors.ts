// src/design/elements/colors.ts

export const colors = {
  // Brand (Rex9 Neon Scarlet Red Palette - More Red, Less Pink)
  primary: "#FF2238",
  primaryLight: "#FF5263",
  primaryDark: "#CC1125",
  secondary: "#FF4D2E",
  accent: "#FF0D2D",

  // Neon Glow Colors
  glowWhite: "#FFF2F4",
  glowOuter: "#5C0916",

  // Semantic (Unified across Light & Dark themes)
  semantic: {
    success: "#10B981",
    warning: "#F59E0B",
    error: "#EF4444",
    info: "#38BDF8",
  },

  // Shadow & Elevation Alpha Colors (Pure color tokens consumed by shadows.ts)
  shadow: {
    blackXs: "rgba(0, 0, 0, 0.08)",
    blackSm: "rgba(0, 0, 0, 0.08)",
    blackMd: "rgba(0, 0, 0, 0.10)",
    slateXs: "rgba(17, 24, 39, 0.04)",
    slateSm: "rgba(17, 24, 39, 0.06)",
    glow: "rgba(255, 34, 56, 0.4)",
    glassDayHover: "rgba(255, 34, 56, 0.12)",
    glassNightCard: "rgba(255, 34, 56, 0.35)",
    glassNightHover: "rgba(255, 34, 56, 0.45)",
  },

  // Day Theme (White / Light Mode - Red & Black, High Contrast)
  day: {
    primary: "#FF2238",
    primaryRgb: "255, 34, 56",
    primaryLight: "#FF5263",
    primaryDark: "#CC1125",
    background: "#FAFAF8",
    surface: "#FFFFFF",
    card: "#F5F5F3",
    border: "#E5E7EB",
    divider: "#F3F4F6",
    textPrimary: "#000000",
    textPrimaryRgb: "0, 0, 0",
    textSecondary: "#000000",
    textMuted: "#111827",
    glowWhite: "#FFF2F4",
    glowOuter: "#5C0916",
    glowOuterRgb: "92, 9, 22",
  },

  // Night Theme (Dark Mode - Rex9 Scarlet Red & Pure White, High Contrast)
  night: {
    primary: "#FF2238",
    primaryRgb: "255, 34, 56",
    primaryLight: "#FF5263",
    primaryDark: "#CC1125",
    background: "#160b11",
    surface: "#1f1018",
    card: "#26131e",
    border: "#3d1b28",
    divider: "#2c111c",
    textPrimary: "#FFFFFF",
    textPrimaryRgb: "255, 255, 255",
    textSecondary: "#FFFFFF",
    textMuted: "#F8FAFC",
    glowWhite: "#FFF2F4",
    glowOuter: "#5C0916",
    glowOuterRgb: "92, 9, 22",
  },

  // Rex9 Theme-Aware Glassmorphism Tokens (Synced 1:1 with Mobile AppGlassColors - Law U16)
  glass: {
    day: {
      nav: "rgba(255, 255, 255, 0.90)",
      card: "rgba(255, 255, 255, 0.96)",
      cardHover: "rgba(255, 245, 246, 0.98)",
      form: "rgba(255, 255, 255, 0.98)",
      project: "rgba(255, 255, 255, 0.94)",
      projectHover: "rgba(255, 245, 246, 0.98)",
      border: "rgba(229, 231, 235, 0.95)",
      borderHover: "rgba(255, 34, 56, 0.45)",
      tag: "rgba(204, 17, 37, 0.90)",
      tagBg: "rgba(255, 34, 56, 0.08)",
      tagBgHover: "rgba(255, 34, 56, 0.16)",
    },
    night: {
      nav: "rgba(22, 7, 13, 0.75)",
      card: "rgba(35, 12, 20, 0.38)",
      cardHover: "rgba(50, 16, 28, 0.55)",
      form: "rgba(28, 8, 16, 0.65)",
      project: "rgba(18, 6, 12, 0.55)",
      projectHover: "rgba(22, 7, 15, 0.75)",
      border: "rgba(255, 34, 56, 0.22)",
      borderHover: "rgba(255, 34, 56, 0.55)",
      tag: "rgba(255, 34, 56, 0.65)",
      tagBg: "rgba(255, 34, 56, 0.08)",
      tagBgHover: "rgba(255, 34, 56, 0.28)",
    },
  },
} as const;

export const BrandColors = {
  PRIMARY: "primary",
  PRIMARY_LIGHT: "primaryLight",
  PRIMARY_DARK: "primaryDark",
  SECONDARY: "secondary",
  ACCENT: "accent",
} as const;

export type BrandColorKey = (typeof BrandColors)[keyof typeof BrandColors];
export type SemanticColorKey = keyof typeof colors.semantic;
export type GlassTokenKey = keyof typeof colors.glass.night;
