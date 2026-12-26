// src/services/directUpload.service.ts
import AppRoutes from "../AppRoutes";
import { AppLocales, t } from "../locales";
import { IApiEnvelope, IApiResponse, IAsset, IJsonApiResource } from "../models";
import { AUTH_HEADERS } from "../modules/auth";
import { HTTP_METHODS } from "../modules/log";
import { api, isLikelyNetworkError } from "./api.service";

export interface IDirectUploadOptions {
  type?: string;
  title?: string;
  description?: string;
  assetable_type?: string;
  assetable_id?: string;
  parent_asset_id?: string;
  duration_secs?: number;
  admin?: boolean;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export interface IDirectUploadPartUrl {
  part_number: number;
  url: string;
}

export interface IDirectUploadInitPayload {
  asset: { id: string };
  upload: {
    strategy: "single" | "multipart";
    upload_id: string | null;
    storage_key: string;
    content_type?: string | null;
    part_size: number;
    total_parts: number;
    parts: IDirectUploadPartUrl[];
    expires_at: string;
  };
}

export interface IDirectUploadOutcome {
  unsupported: boolean;
  response?: IApiResponse<IApiEnvelope<IJsonApiResource<IAsset>>>;
}

const MAX_PART_ATTEMPTS = 3;
const PART_TIMEOUT_MS = 60_000;
const PRESIGN_BATCH_SIZE = 25;
const PROXY_FALLBACK_MAX_BYTES = 95 * 1024 * 1024;

const putSliceToStorage = async (
  url: string,
  slice: Blob,
  contentType?: string,
  signal?: AbortSignal,
): Promise<string | null> => {
  const headers: Record<string, string> = {};
  if (contentType) {
    headers[AUTH_HEADERS.CONTENT_TYPE] = contentType;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PART_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      controller.abort();
    } else {
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetch(url, {
      method: HTTP_METHODS.PUT,
      body: slice,
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Direct upload part failed (${response.status})`);
    }

    return response.headers.get("etag") || response.headers.get("ETag");
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onExternalAbort);
  }
};

export const directUploadAsset = async (
  file: File,
  options: IDirectUploadOptions = {},
): Promise<IDirectUploadOutcome> => {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      unsupported: false,
      response: {
        data: null,
        error: t(AppLocales.Common.Network.OfflineAction),
        isNetworkError: true,
        statusCode: 0,
      },
    };
  }
  const initRoute = options.admin
    ? AppRoutes.server.protected.admin.ASSET_UPLOAD_INIT
    : AppRoutes.server.protected.UPLOAD_ASSET_INIT;
  const partsTemplate = options.admin
    ? AppRoutes.server.protected.admin.ASSET_UPLOAD_PARTS
    : AppRoutes.server.protected.UPLOAD_ASSET_PARTS;
  const completeTemplate = options.admin
    ? AppRoutes.server.protected.admin.ASSET_UPLOAD_COMPLETE
    : AppRoutes.server.protected.UPLOAD_ASSET_COMPLETE;
  const abortTemplate = options.admin
    ? AppRoutes.server.protected.admin.ASSET_UPLOAD_ABORT
    : AppRoutes.server.protected.UPLOAD_ASSET_ABORT;

  const contentType = file.type || "application/octet-stream";
  const initRes = await api.post<IDirectUploadInitPayload>(initRoute, {
    filename: file.name,
    size_bytes: file.size,
    content_type: contentType,
    type: options.type,
    title: options.title,
    description: options.description,
    assetable_type: options.assetable_type,
    assetable_id: options.assetable_id,
    parent_asset_id: options.parent_asset_id,
    duration_secs: options.duration_secs,
  });

  const httpStatus = initRes.data?.status?.code ?? (initRes.error ? 500 : 201);
  if (httpStatus === 501) {
    return { unsupported: true };
  }

  const initPayload = initRes.data?.data;
  if (!initRes.data?.status?.success || !initPayload?.asset?.id || !initPayload.upload) {
    return {
      unsupported: false,
      response: initRes as unknown as IApiResponse<
        IApiEnvelope<IJsonApiResource<IAsset>>
      >,
    };
  }

  const assetId = initPayload.asset.id;
  const {
    strategy,
    part_size: partSize,
    total_parts: totalParts,
    parts,
    content_type: signedContentType,
  } = initPayload.upload;
  const effectiveContentType = signedContentType || contentType;
  const effectivePartSize = partSize > 0 ? partSize : file.size;

  const partUrlMap = new Map<number, string>();
  for (const item of parts || []) {
    partUrlMap.set(item.part_number, item.url);
  }

  const abortRemote = async () => {
    try {
      await api.delete(AppRoutes.withId(abortTemplate, assetId));
    } catch {
      // Best-effort abort cleanup.
    }
  };

  const completedParts: { part_number: number; etag: string }[] = [];
  let uploadedBytes = 0;

  try {
    for (let partNumber = 1; partNumber <= totalParts; partNumber += 1) {
      if (options.signal?.aborted) {
        await abortRemote();
        return {
          unsupported: false,
          response: {
            data: null,
            error: "Upload canceled",
          },
        };
      }

      if (!partUrlMap.has(partNumber)) {
        const batchEnd = Math.min(partNumber + PRESIGN_BATCH_SIZE - 1, totalParts);
        const batchNumbers: number[] = [];
        for (let n = partNumber; n <= batchEnd; n += 1) {
          batchNumbers.push(n);
        }
        const partsRes = await api.post<{ parts: IDirectUploadPartUrl[] }>(
          AppRoutes.withId(partsTemplate, assetId),
          { part_numbers: batchNumbers },
        );
        for (const signed of partsRes.data?.data?.parts || []) {
          partUrlMap.set(signed.part_number, signed.url);
        }
      }

      const start = (partNumber - 1) * effectivePartSize;
      const end = Math.min(start + effectivePartSize, file.size);
      const slice = file.slice(start, end);

      let etag: string | null = null;
      for (let attempt = 1; attempt <= MAX_PART_ATTEMPTS; attempt += 1) {
        let uploadUrl = partUrlMap.get(partNumber);
        if (!uploadUrl) {
          const singleSign = await api.post<{ parts: IDirectUploadPartUrl[] }>(
            AppRoutes.withId(partsTemplate, assetId),
            { part_numbers: [partNumber] },
          );
          uploadUrl = singleSign.data?.data?.parts?.[0]?.url;
          if (uploadUrl) partUrlMap.set(partNumber, uploadUrl);
        }
        if (!uploadUrl) {
          throw new Error(`Missing presigned URL for part ${partNumber}`);
        }

        try {
          etag = await putSliceToStorage(
            uploadUrl,
            slice,
            strategy === "single" ? effectiveContentType : undefined,
            options.signal,
          );
          break;
        } catch (err) {
          partUrlMap.delete(partNumber);
          if (attempt === MAX_PART_ATTEMPTS || options.signal?.aborted) {
            throw err;
          }
        }
      }

      uploadedBytes += end - start;
      options.onProgress?.(Math.min(0.99, uploadedBytes / Math.max(file.size, 1)));

      if (strategy === "multipart") {
        if (!etag) {
          throw new Error(`Missing ETag header for uploaded part ${partNumber}`);
        }
        completedParts.push({ part_number: partNumber, etag });
      }
    }

    const completeRes = await api.post<IJsonApiResource<IAsset>>(
      AppRoutes.withId(completeTemplate, assetId),
      strategy === "multipart" ? { parts: completedParts } : {},
    );
    options.onProgress?.(1);
    return { unsupported: false, response: completeRes };
  } catch (err) {
    await abortRemote();
    if (
      !options.signal?.aborted &&
      completedParts.length === 0 &&
      uploadedBytes === 0 &&
      file.size <= PROXY_FALLBACK_MAX_BYTES
    ) {
      return { unsupported: true };
    }
    const isNetErr = !options.signal?.aborted && isLikelyNetworkError(err);
    const message = isNetErr
      ? t(AppLocales.Common.Network.ConnectionError)
      : err instanceof Error
        ? err.message
        : t(AppLocales.Common.Network.ConnectionError);
    return {
      unsupported: false,
      response: {
        data: null,
        error: message,
        isNetworkError: isNetErr,
        statusCode: isNetErr ? 0 : undefined,
      },
    };
  }
};
