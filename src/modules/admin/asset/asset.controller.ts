import { Admin } from "..";
import { IApiPagination, IAsset } from "../../../models";
import {
  getApiError,
  parsePagyList,
  parseRecord,
} from "../../../services/api.service";
import { ASSET_STATUSES } from "./constants";
import { IAdminAssetConfig, IStorageStats } from "./types";

class AssetController {
  async getAssets(params?: Record<string, string | number>): Promise<{
    success: boolean;
    assets: IAsset[];
    pagination: IApiPagination | null;
    config?: IAdminAssetConfig;
    error?: string;
  }> {
    const response = await Admin.AssetService.getAssets(params);
    const { status, data, meta } = response.data || {};

    if (status?.success && data) {
      const { records, pagination } = parsePagyList<IAsset>(response);
      const rawMeta = meta as { config?: IAdminAssetConfig } | undefined;
      return {
        success: true,
        assets: records,
        pagination,
        config: rawMeta?.config,
      };
    }

    return {
      success: false,
      assets: [],
      pagination: null,
      error: getApiError(
        response,
        "Failed to load assets", // Assuming we will add locales later
      ),
    };
  }

  async getAsset(id: string): Promise<{
    success: boolean;
    asset?: IAsset;
    config?: IAdminAssetConfig;
    error?: string;
  }> {
    const response = await Admin.AssetService.getAsset(id);
    const { status, data, meta } = response.data || {};

    if (status?.success && data) {
      const rawMeta = meta as { config?: IAdminAssetConfig } | undefined;
      return {
        success: true,
        asset: parseRecord<IAsset>(data),
        config: rawMeta?.config,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to load asset"),
    };
  }

  async getDiscardedAssets(params?: Record<string, string | number>): Promise<{
    success: boolean;
    assets: IAsset[];
    pagination: IApiPagination | null;
    config?: IAdminAssetConfig;
    error?: string;
  }> {
    const response = await Admin.AssetService.getDiscardedAssets(params);
    const { status, data, meta } = response.data || {};

    if (status?.success && data) {
      const { records, pagination } = parsePagyList<IAsset>(response);
      const rawMeta = meta as { config?: IAdminAssetConfig } | undefined;
      return {
        success: true,
        assets: records,
        pagination,
        config: rawMeta?.config,
      };
    }

    return {
      success: false,
      assets: [],
      pagination: null,
      error: getApiError(response, "Failed to load discarded assets"),
    };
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
    },
  ): Promise<{
    success: boolean;
    asset?: IAsset;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.uploadAsset(file, options);
    const { status, data } = response.data || {};

    if (status?.success && data) {
      return {
        success: true,
        asset: parseRecord<IAsset>(data),
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to upload asset"),
    };
  }

  async updateAsset(
    id: string,
    values: Partial<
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
  ): Promise<{
    success: boolean;
    asset?: IAsset;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.updateAsset(id, values);
    const { status, data } = response.data || {};

    if (status?.success && data) {
      return {
        success: true,
        asset: parseRecord<IAsset>(data),
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to update asset"),
    };
  }

  async discardAsset(id: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.discardAsset(id);
    const { status } = response.data || {};

    if (status?.success) {
      return {
        success: true,
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to discard asset"),
    };
  }

  async undiscardAsset(id: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.undiscardAsset(id);
    const { status } = response.data || {};

    if (status?.success) {
      return {
        success: true,
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to restore asset"),
    };
  }

  async destroyAsset(id: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.destroyAsset(id);
    const { status } = response.data || {};

    if (status?.success) {
      return {
        success: true,
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to destroy asset"),
    };
  }

  async compressAsset(id: string): Promise<{
    success: boolean;
    asset?: IAsset;
    isOptimal?: boolean;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.compressAsset(id);
    const { status, data } = response.data || {};

    if (status?.success && data) {
      const asset = parseRecord<IAsset>(data);
      return {
        success: true,
        asset,
        isOptimal: asset.status === ASSET_STATUSES.OPTIMAL,
        message: status.message,
      };
    }

    const err = getApiError(response, "Failed to compress asset");
    const rawAsset = data;
    const parsedAsset = rawAsset ? parseRecord<IAsset>(rawAsset) : undefined;
    const isOptimal =
      parsedAsset?.status === ASSET_STATUSES.OPTIMAL ||
      err?.toLowerCase().includes("optimal") ||
      err?.toLowerCase().includes("minimum") ||
      err?.toLowerCase().includes("max");

    return {
      success: false,
      isOptimal,
      asset: parsedAsset,
      error: err,
    };
  }

  async getDownloadUrl(id: string) {
    const response = await Admin.AssetService.getDownloadUrl(id);
    const { status, data } = response.data || {};
    if (status?.success && data && "download_url" in data) {
      return { success: true, url: data.download_url as string };
    }
    return {
      success: false,
      error: getApiError(response, "Failed to download asset"),
    };
  }

  async regenerateThumbnail(id: string) {
    const response = await Admin.AssetService.regenerateThumbnail(id);
    const { status, data } = response.data || {};
    return status?.success
      ? {
          success: true,
          asset: data
            ? parseRecord<IAsset>(data)
            : undefined,
          message: status.message,
        }
      : {
          success: false,
          error: getApiError(response, "Failed to regenerate thumbnail"),
        };
  }

  async uploadThumbnail(id: string, file: File) {
    const response = await Admin.AssetService.uploadThumbnail(id, file);
    const { status, data } = response.data || {};
    return status?.success
      ? {
          success: true,
          asset: data
            ? parseRecord<IAsset>(data)
            : undefined,
          message: status.message,
        }
      : {
          success: false,
          error: getApiError(response, "Failed to upload thumbnail"),
        };
  }

  async uploadSubtitle(id: string, file: File) {
    const response = await Admin.AssetService.uploadSubtitle(id, file);
    const { status, data } = response.data || {};
    return status?.success
      ? {
          success: true,
          asset: data
            ? parseRecord<IAsset>(data)
            : undefined,
          message: status.message,
        }
      : {
          success: false,
          error: getApiError(response, "Failed to upload subtitle"),
        };
  }

  async getStorageStats(): Promise<{
    success: boolean;
    stats?: IStorageStats;
    error?: string;
  }> {
    const response = await Admin.AssetService.getStorageStats();
    const { status, data } = response.data || {};

    if (status?.success && data) {
      return {
        success: true,
        stats: data,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to load storage statistics"),
    };
  }

  async emptyRecycleBin(): Promise<{
    success: boolean;
    count?: number;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.emptyRecycleBin();
    const { status, data } = response.data || {};

    if (status?.success) {
      return {
        success: true,
        count: data?.count ?? 0,
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to empty recycle bin"),
    };
  }

  async discardBatch(ids: string[]): Promise<{
    success: boolean;
    count?: number;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.discardBatch(ids);
    const { status, data } = response.data || {};

    if (status?.success) {
      return {
        success: true,
        count: data?.count ?? 0,
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to discard selected assets"),
    };
  }

  async undiscardBatch(ids: string[]): Promise<{
    success: boolean;
    count?: number;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.undiscardBatch(ids);
    const { status, data } = response.data || {};

    if (status?.success) {
      return {
        success: true,
        count: data?.count ?? 0,
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to restore selected assets"),
    };
  }

  async destroyBatch(ids: string[]): Promise<{
    success: boolean;
    count?: number;
    message?: string;
    error?: string;
  }> {
    const response = await Admin.AssetService.destroyBatch(ids);
    const { status, data } = response.data || {};

    if (status?.success) {
      return {
        success: true,
        count: data?.count ?? 0,
        message: status.message,
      };
    }

    return {
      success: false,
      error: getApiError(
        response,
        "Failed to permanently delete selected assets",
      ),
    };
  }
}

export default new AssetController();
