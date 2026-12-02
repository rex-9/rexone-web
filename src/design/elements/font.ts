// src/design/elements/font.ts

/**
 * RexOne Design System - Typography Tokens
 *
 * Primary UI: Quicksand
 * Display: Clip
 * Handwritten: Storytime
 */

export const font = {
  fontFamily: {
    primary: '"Quicksand", sans-serif',
    display: '"Clip", cursive, sans-serif',
    handwritten: '"Storytime", cursive',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  },

  fontWeight: {
    light: 300,
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },

  fontSize: {
    "display-xl": ["56px", { lineHeight: "64px" }],
    "display-l": ["48px", { lineHeight: "56px" }],
    "display-m": ["36px", { lineHeight: "44px" }],
    h1: ["32px", { lineHeight: "40px" }],
    h2: ["28px", { lineHeight: "36px" }],
    h3: ["24px", { lineHeight: "32px" }],
    h4: ["20px", { lineHeight: "28px" }],
    "body-l": ["18px", { lineHeight: "28px" }],
    "body-m": ["16px", { lineHeight: "24px" }],
    "body-s": ["14px", { lineHeight: "20px" }],
    caption: ["12px", { lineHeight: "16px" }],
  } as Record<string, [string, { lineHeight: string }]>,
} as const;

export type Font = typeof font;
export type FontSizeKey = keyof typeof font.fontSize;
export type FontWeightKey = keyof typeof font.fontWeight;
export type FontFamilyKey = keyof typeof font.fontFamily;
