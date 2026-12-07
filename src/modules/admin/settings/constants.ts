// src/modules/admin/settings/constants.ts
import type { TSettingCategory, TSettingValueType } from "./types";

export const SETTINGS_TABS = {
  RUNTIME: "runtime",
  PREFERENCES: "preferences",
} as const;

export type TSettingsTab = (typeof SETTINGS_TABS)[keyof typeof SETTINGS_TABS];

export const SETTING_CATEGORIES = {
  ALL: "all",
  GENERAL: "general",
  AUTH: "auth",
  EMAIL: "email",
  NOTIFICATION: "notification",
  PAYMENT: "payment",
  AI: "ai",
  SPEECH: "speech",
  STORAGE: "storage",
  MEDIA: "media",
} as const;

export const SETTING_CATEGORY_ORDER: readonly TSettingCategory[] = [
  SETTING_CATEGORIES.GENERAL,
  SETTING_CATEGORIES.AUTH,
  SETTING_CATEGORIES.EMAIL,
  SETTING_CATEGORIES.NOTIFICATION,
  SETTING_CATEGORIES.PAYMENT,
  SETTING_CATEGORIES.AI,
  SETTING_CATEGORIES.SPEECH,
  SETTING_CATEGORIES.STORAGE,
  SETTING_CATEGORIES.MEDIA,
];

export const SETTING_VALUE_TYPES: Record<
  "STRING" | "INTEGER" | "DECIMAL" | "BOOLEAN" | "URL",
  TSettingValueType
> = {
  STRING: "string",
  INTEGER: "integer",
  DECIMAL: "decimal",
  BOOLEAN: "boolean",
  URL: "url",
};
