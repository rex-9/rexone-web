import AppRoutes from "../../../AppRoutes";
import {
  IApiEnvelope,
  IApiResponse,
  IJsonApiResource,
} from "../../../models";
import { api } from "../../../services";
import {
  IAdminAiConfig,
  IAdminAiPrice,
  IAdminAiPriceFormValues,
  IAdminAiPriceListParams,
  IAdminAiProfile,
  IAdminAiProfileFormValues,
  IAdminAiProfileListParams,
  IAdminAiRun,
  IAdminAiRunListParams,
} from "./types";

class AiService {
  async getConfig(): Promise<IApiResponse<IApiEnvelope<IAdminAiConfig>>> {
    return api.get<IAdminAiConfig>(
      AppRoutes.server.protected.admin.AI_PROFILES_CONFIG,
    );
  }

  async syncPrices(): Promise<IApiResponse<IApiEnvelope<IAdminAiConfig>>> {
    return api.post<IAdminAiConfig>(
      AppRoutes.server.protected.admin.AI_PROFILES_SYNC_PRICES,
      {},
    );
  }

  async getProfiles(
    params?: IAdminAiProfileListParams,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiProfile>[]>>> {
    return api.get<IJsonApiResource<IAdminAiProfile>[]>(
      AppRoutes.server.protected.admin.AI_PROFILES,
      params as Record<string, unknown>,
    );
  }

  async getProfile(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiProfile>>>> {
    return api.get<IJsonApiResource<IAdminAiProfile>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_PROFILE_DETAIL, id),
    );
  }

  async createProfile(
    values: IAdminAiProfileFormValues,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiProfile>>>> {
    return api.post<IJsonApiResource<IAdminAiProfile>>(
      AppRoutes.server.protected.admin.AI_PROFILES,
      { profile: values },
    );
  }

  async updateProfile(
    id: string,
    values: IAdminAiProfileFormValues,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiProfile>>>> {
    return api.put<IJsonApiResource<IAdminAiProfile>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_PROFILE_DETAIL, id),
      { profile: values },
    );
  }

  async destroyProfile(id: string): Promise<IApiResponse<IApiEnvelope<null>>> {
    return api.delete<null>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_PROFILE_DETAIL, id),
    );
  }

  async getRuns(
    params?: IAdminAiRunListParams,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiRun>[]>>> {
    return api.get<IJsonApiResource<IAdminAiRun>[]>(
      AppRoutes.server.protected.admin.AI_RUNS,
      params as Record<string, unknown>,
    );
  }

  async getRun(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiRun>>>> {
    return api.get<IJsonApiResource<IAdminAiRun>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_RUN_DETAIL, id),
    );
  }

  async getPrices(
    params?: IAdminAiPriceListParams,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiPrice>[]>>> {
    return api.get<IJsonApiResource<IAdminAiPrice>[]>(
      AppRoutes.server.protected.admin.AI_PRICES,
      params as Record<string, unknown>,
    );
  }

  async getPrice(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiPrice>>>> {
    return api.get<IJsonApiResource<IAdminAiPrice>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_PRICE_DETAIL, id),
    );
  }

  async createPrice(
    values: IAdminAiPriceFormValues,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiPrice>>>> {
    return api.post<IJsonApiResource<IAdminAiPrice>>(
      AppRoutes.server.protected.admin.AI_PRICES,
      { price: values },
    );
  }

  async updatePrice(
    id: string,
    values: IAdminAiPriceFormValues,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiPrice>>>> {
    return api.put<IJsonApiResource<IAdminAiPrice>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_PRICE_DETAIL, id),
      { price: values },
    );
  }

  async discardPrice(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiPrice>>>> {
    return api.post<IJsonApiResource<IAdminAiPrice>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_PRICE_DISCARD, id),
    );
  }

  async undiscardPrice(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAdminAiPrice>>>> {
    return api.post<IJsonApiResource<IAdminAiPrice>>(
      AppRoutes.withId(
        AppRoutes.server.protected.admin.AI_PRICE_UNDISCARD,
        id,
      ),
    );
  }

  async destroyPrice(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<unknown>>> {
    return api.delete<unknown>(
      AppRoutes.withId(AppRoutes.server.protected.admin.AI_PRICE_DETAIL, id),
    );
  }

  async syncPriceCatalog(): Promise<
    IApiResponse<IApiEnvelope<{ synced_count?: number }>>
  > {
    return api.post<{ synced_count?: number }>(
      AppRoutes.server.protected.admin.AI_PRICES_SYNC,
    );
  }
}

export default new AiService();
