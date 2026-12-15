// src/modules/admin/settings/settings.controller.ts
import {
  getApiError,
  parsePagyList,
  parseRecord,
} from "../../../services/api.service";
import { Admin } from "..";
import type {
  IAdminSetting,
  IAdminSettingFilters,
  IAdminSettingIntegrationStatus,
} from "./types";

class SettingsController {
  async getSettings(params?: IAdminSettingFilters): Promise<{
    success: boolean;
    settings: IAdminSetting[];
    categories: string[];
    integrations: IAdminSettingIntegrationStatus[];
    error?: string;
  }> {
    const response = await Admin.SettingsService.getSettings(params);
    const { status, meta } = response.data || {};

    if (status?.success) {
      const { records } = parsePagyList<IAdminSetting>(response);
      const rawCategories = meta?.categories;
      const categories = Array.isArray(rawCategories)
        ? rawCategories.filter((item): item is string => typeof item === "string")
        : [];
      const rawIntegrations = meta?.integrations;
      const integrations = Array.isArray(rawIntegrations)
        ? (rawIntegrations as IAdminSettingIntegrationStatus[])
        : [];
      return { success: true, settings: records, categories, integrations };
    }

    return {
      success: false,
      settings: [],
      categories: [],
      integrations: [],
      error: getApiError(response, "Failed to load runtime settings"),
    };
  }

  async updateSetting(
    id: string,
    value: string,
  ): Promise<{
    success: boolean;
    setting?: IAdminSetting;
    error?: string;
  }> {
    const response = await Admin.SettingsService.updateSetting(id, {
      value,
    });
    const { status, data: body } = response.data || {};

    if (status?.success && body) {
      return { success: true, setting: parseRecord<IAdminSetting>(body) };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to update setting"),
    };
  }

  async resetSetting(id: string): Promise<{
    success: boolean;
    setting?: IAdminSetting;
    error?: string;
  }> {
    const response = await Admin.SettingsService.resetSetting(id);
    const { status, data: body } = response.data || {};

    if (status?.success && body) {
      return { success: true, setting: parseRecord<IAdminSetting>(body) };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to reset setting"),
    };
  }

  async syncSettings(): Promise<{
    success: boolean;
    settings: IAdminSetting[];
    categories: string[];
    integrations: IAdminSettingIntegrationStatus[];
    syncedCount: number;
    error?: string;
  }> {
    const response = await Admin.SettingsService.syncSettings();
    const { status, meta } = response.data || {};

    if (status?.success) {
      const { records } = parsePagyList<IAdminSetting>(response);
      const rawCategories = meta?.categories;
      const categories = Array.isArray(rawCategories)
        ? rawCategories.filter((item): item is string => typeof item === "string")
        : [];
      const rawIntegrations = meta?.integrations;
      const integrations = Array.isArray(rawIntegrations)
        ? (rawIntegrations as IAdminSettingIntegrationStatus[])
        : [];
      const syncedCount =
        typeof meta?.synced_count === "number"
          ? meta.synced_count
          : records.length;
      return {
        success: true,
        settings: records,
        categories,
        integrations,
        syncedCount,
      };
    }

    return {
      success: false,
      settings: [],
      categories: [],
      integrations: [],
      syncedCount: 0,
      error: getApiError(response, "Failed to sync default settings"),
    };
  }
}

export default new SettingsController();
