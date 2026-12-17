import AppRoutes from "../../../AppRoutes";
import {
  IApiEnvelope,
  IApiResponse,
  IAsset,
  IJsonApiResource,
} from "../../../models";
import { api, directUploadAsset } from "../../../services";
import type { IStorageStats } from "./types";

class AssetService {
  async getAssets(
    params?: Record<string, string | number>,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>[]>>> {
    return api.get<IJsonApiResource<IAsset>[]>(
      AppRoutes.server.protected.admin.ASSETS,
      params,
    );
  }

  async getAsset(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    return api.get<IJsonApiResource<IAsset>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.ASSET_DETAIL, id),
    );
  }

  async getDiscardedAssets(
    params?: Record<string, string | number>,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>[]>>> {
    return api.get<IJsonApiResource<IAsset>[]>(
      AppRoutes.server.protected.admin.ASSETS,
      { ...params, discarded: "true" },
    );
  }

  async uploadAsset(
    file: File,
    options?: {
      type?: string;
      title?: string;
      description?: string;
      assetable_type?: string;
      assetable_id?: string;
      parent_asset_id?: string;
      folder?: string;
      onProgress?: (progress: number) => void;
      signal?: AbortSignal;
    },
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    const direct = await directUploadAsset(file, {
      type: options?.type,
      title: options?.title,
      description: options?.description,
      assetable_type: options?.assetable_type,
      assetable_id: options?.assetable_id,
      parent_asset_id: options?.parent_asset_id,
      admin: true,
      onProgress: options?.onProgress,
      signal: options?.signal,
    });
    if (!direct.unsupported && direct.response) {
      return direct.response;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (options?.type) formData.append("type", options.type);
    if (options?.title) formData.append("title", options.title);
    if (options?.description)
      formData.append("description", options.description);
    if (options?.assetable_type)
      formData.append("assetable_type", options.assetable_type);
    if (options?.assetable_id)
      formData.append("assetable_id", options.assetable_id);
    if (options?.parent_asset_id)
      formData.append("parent_asset_id", options.parent_asset_id);
    if (options?.folder) formData.append("folder", options.folder);

    return api.post<IJsonApiResource<IAsset>>(
      AppRoutes.server.protected.admin.ASSET_UPLOAD,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
  }

  async updateAsset(
    id: string,
    data: Partial<
      Pick<
        IAsset,
        | "name"
        | "title"
        | "description"
        | "type"
        | "assetable_type"
        | "assetable_id"
        | "parent_asset_id"
      >
    >,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    return api.put<IJsonApiResource<IAsset>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.ASSET_DETAIL, id),
      { asset: data },
    );
  }

  async discardAsset(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    return api.post<IJsonApiResource<IAsset>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.ASSET_DISCARD, id),
    );
  }

  async undiscardAsset(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    return api.post<IJsonApiResource<IAsset>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.ASSET_UNDISCARD, id),
    );
  }

  async destroyAsset(id: string): Promise<IApiResponse<IApiEnvelope<void>>> {
    return api.delete<void>(
      AppRoutes.withId(AppRoutes.server.protected.admin.ASSET_DETAIL, id),
    );
  }

  async compressAsset(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    return api.post<IJsonApiResource<IAsset>>(
      AppRoutes.withId(AppRoutes.server.protected.admin.ASSET_COMPRESS, id),
    );
  }

  async getDownloadUrl(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<{ download_url: string }>>> {
    return api.get<{ download_url: string }>(
      AppRoutes.withId(AppRoutes.server.protected.admin.ASSET_DOWNLOAD, id),
    );
  }

  async regenerateThumbnail(
    id: string,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    return api.post<IJsonApiResource<IAsset>>(
      AppRoutes.withId(
        AppRoutes.server.protected.admin.ASSET_THUMBNAIL_REGENERATE,
        id,
      ),
    );
  }

  async uploadThumbnail(
    id: string,
    file: File,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    const formData = new FormData();
    formData.append("file", file);
    return api.post<IJsonApiResource<IAsset>>(
      AppRoutes.withId(
        AppRoutes.server.protected.admin.ASSET_THUMBNAIL_UPLOAD,
        id,
      ),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
  }

  async uploadSubtitle(
    id: string,
    file: File,
  ): Promise<IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>> {
    const formData = new FormData();
    const srtFile =
      file.type === "text/plain"
        ? file
        : new File([file], file.name, { type: "text/plain" });
    formData.append("file", srtFile);
    return api.post<IJsonApiResource<IAsset>>(
      AppRoutes.withId(
        AppRoutes.server.protected.admin.ASSET_SUBTITLE_UPLOAD,
        id,
      ),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
  }

  async getStorageStats(): Promise<
    IApiResponse<IApiEnvelope<IStorageStats>>
  > {
    return api.get<IStorageStats>(
      AppRoutes.server.protected.admin.ASSET_STORAGE_STATS,
    );
  }

  async emptyRecycleBin(): Promise<
    IApiResponse<IApiEnvelope<{ count: number }>>
  > {
    return api.delete<{ count: number }>(
      AppRoutes.server.protected.admin.ASSET_EMPTY_RECYCLE_BIN,
    );
  }

  async discardBatch(
    ids: string[],
  ): Promise<IApiResponse<IApiEnvelope<{ count: number }>>> {
    return api.post<{ count: number }>(
      AppRoutes.server.protected.admin.ASSETS_BATCH_DISCARD,
      { ids },
    );
  }

  async undiscardBatch(
    ids: string[],
  ): Promise<IApiResponse<IApiEnvelope<{ count: number }>>> {
    return api.post<{ count: number }>(
      AppRoutes.server.protected.admin.ASSETS_BATCH_UNDISCARD,
      { ids },
    );
  }

  async destroyBatch(
    ids: string[],
  ): Promise<IApiResponse<IApiEnvelope<{ count: number }>>> {
    return api.post<{ count: number }>(
      AppRoutes.server.protected.admin.ASSETS_BATCH_DESTROY,
      { ids },
    );
  }
}

export default new AssetService();
