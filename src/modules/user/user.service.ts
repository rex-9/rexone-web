// src/modules/user/user.service.ts

import AppRoutes from "../../AppRoutes";
import {
  IApiEnvelope,
  IApiResponse,
  IUser,
  IAsset,
  IAssetUploadOptions,
  IJsonApiResource,
} from "../../models";
import { api, directUploadAsset } from "../../services";
import type { ICurrentUserUpdateValues } from "./types";

class UserService {
  async peekUser(email: string): Promise<
    IApiResponse<
      IApiEnvelope<{
        user_exists: boolean;
        confirmed: boolean;
      }>
    >
  > {
    return api.get<{
      user_exists: boolean;
      confirmed: boolean;
    }>(AppRoutes.server.public.PEEK_USER, { email });
  }

  async getCurrentUser(): Promise<
    IApiResponse<IApiEnvelope<IJsonApiResource<IUser>>>
  > {
    return await api.get(
      AppRoutes.server.protected.CURRENT_USER,
    );
  }

  async updateCurrentUser(
    values: ICurrentUserUpdateValues,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IUser>>>> {
    return api.put(AppRoutes.server.protected.CURRENT_USER, {
      user: values,
    });
  }

  async discardCurrentUser(): Promise<
    IApiResponse<IApiEnvelope<IJsonApiResource<IUser>>>
  > {
    return api.delete(AppRoutes.server.protected.CURRENT_USER);
  }

  async uploadImage(
    file: File,
    options?: IAssetUploadOptions,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    const direct = await directUploadAsset(file, {
      type: options?.type,
      assetable_type: options?.assetable_type,
      assetable_id: options?.assetable_id,
      duration_secs: options?.duration_secs,
    });
    if (!direct.unsupported && direct.response) {
      return direct.response;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (options?.type) formData.append("type", options.type);
    if (options?.assetable_type)
      formData.append("assetable_type", options.assetable_type);
    if (options?.assetable_id)
      formData.append("assetable_id", options.assetable_id);
    if (options?.duration_secs !== undefined)
      formData.append("duration_secs", String(options.duration_secs));
    if (options?.folder) formData.append("folder", options.folder);

    const response = await api.post<IJsonApiResource<IAsset>>(
      AppRoutes.server.protected.UPLOAD_ASSET,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response;
  }
}

export default new UserService();
