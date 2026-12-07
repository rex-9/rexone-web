// src/modules/admin/settings/types.ts

export type TSettingCategory =
  | "general"
  | "auth"
  | "email"
  | "notification"
  | "payment"
  | "ai"
  | "speech"
  | "media";

export type TSettingValueType =
  | "string"
  | "integer"
  | "decimal"
  | "boolean"
  | "url";

export interface IAdminSetting {
  id: string;
  key: string;
  category: TSettingCategory | string;
  label: string;
  description: string;
  value_type: TSettingValueType | string;
  value: string;
  default_value: string;
  allowed_values: string[];
  is_public: boolean;
  typed_value: string | number | boolean | null;
  customized: boolean;
  created_at: string;
  updated_at: string;
}

export interface IAdminSettingIntegrationStatus {
  key: string;
  category: TSettingCategory | string;
  label: string;
  active: boolean;
  configured: boolean;
  missing_env_keys: string[];
  setting_keys: string[];
}

export interface IAdminSettingFilters {
  category?: string;
  search?: string;
  sort_by?: string;
  sort_order?: string;
}

export interface IUpdateSettingPayload {
  value: string;
}
