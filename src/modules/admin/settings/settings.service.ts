// src/modules/admin/settings/settings.service.ts
import AppRoutes from "../../../AppRoutes";
import { api } from "../../../services/api.service";
import type {
  IApiEnvelope,
  IApiResponse,
  IJsonApiResource,
} from "../../../models";
import type {
  IAdminSetting,
  IAdminSettingFilters,
  IUpdateSettingPayload,
} from "./types";

class SettingsService {
  async getSettings(
    params?: IAdminSettingFilters,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminSetting>[]>>> {
    return api.get<IJsonApiResource<IAdminSetting>[]>(
      AppRoutes.server.protected.admin.SETTINGS,
      params as Record<string, unknown>,
    );
  }

  async getSetting(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminSetting>>>> {
    return api.get<IJsonApiResource<IAdminSetting>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.SETTING_DETAIL, id),
    );
  }

  async updateSetting(
    id: string,
    data: IUpdateSettingPayload,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminSetting>>>> {
    return api.put<IJsonApiResource<IAdminSetting>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.SETTING_DETAIL, id),
      { setting: data },
    );
  }

  async resetSetting(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminSetting>>>> {
    return api.post<IJsonApiResource<IAdminSetting>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.SETTING_RESET, id),
      {},
    );
  }

  async syncSettings(): Promise<
    IApiResponse<IApiEnvelope<IJsonApiResource<IAdminSetting>[]>>
  > {
    return api.post<IJsonApiResource<IAdminSetting>[]>(
      AppRoutes.server.protected.admin.SETTING_SYNC,
      {},
    );
  }
}

export default new SettingsService();
