import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import { useDocumentTitle, useSort, SORT_ORDERS } from "../../../../hooks";
import type { IApiPagination, IAsset } from "../../../../models";
import { iconsLib } from "../../../../assets";
import {
  Badge,
  Button,
  SearchInput,
  Dropdown,
  Tabs,
  Image,
  StatusBadge,
  ButtonSizes,
  ButtonVariants,
} from "../../../../design";
import { AppLocales, t } from "../../../../locales";
import SocketService, {
  ISocketMessage,
} from "../../../../services/socket.service";
import {
  AdminPagination,
  AdminState,
  AdminTableActions,
  AdminTable,
  AdminEmptyRecycleBinButton,
  AdminBatchActionBar,
  ConfirmDialog,
  PageHeader,
  type IAdminTableColumn,
} from "../../components";
import {
  ADMIN_PAGE_SIZE,
  ADMIN_ACTIONS,
  ADMIN_VIEW_MODES,
  ADMIN_RESOURCES,
  type TAdminViewMode,
} from "../../constants";
import {
  ADMIN_ASSET_COLUMNS,
  ADMIN_ASSET_FILTERS,
  ASSET_RECORD_SCOPE_OPTIONS,
  ASSET_RECORD_SCOPES,
  ASSET_TYPE_OPTIONS,
  ASSET_FORMAT_OPTIONS,
  ASSET_STATUSES,
  ASSET_STATUS_OPTIONS,
  formatAssetFileSize,
  getAssetThumbnail,
  isImageAsset,
} from "../constants";
import { DateTime, DateTimeFormats } from "../../../../design";
import { usePermissions } from "../../../../hooks/usePermissions";
import { AdminAssetStorageStats } from "../components";
import { Admin } from "../..";
import type { IAdminAssetConfig } from "../types";
import { NOTIFICATION_SOCKET_TYPES } from "../../../notification";

interface IAdminAssetsPageProps {
  view?: TAdminViewMode;
}

export const AdminAssetsPage: React.FC<IAdminAssetsPageProps> = ({
  view = ADMIN_VIEW_MODES.ACTIVE,
}) => {
  const isActive = view === ADMIN_VIEW_MODES.ACTIVE;

  useDocumentTitle(
    isActive
      ? `${t(AppLocales.Admin.Assets.Title)} | Admin`
      : `${t(AppLocales.Admin.Assets.RecycleTitle)} | Admin`,
  );

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { can, isSuperAdmin } = usePermissions();

  const page = parseInt(searchParams.get("page") || "1", 10);
  const searchQuery = searchParams.get("search") || "";
  const typeFilter = searchParams.get(ADMIN_ASSET_FILTERS.TYPE) || "";
  const formatFilter = searchParams.get(ADMIN_ASSET_FILTERS.FORMAT) || "";
  const statusFilter = searchParams.get(ADMIN_ASSET_FILTERS.STATUS) || "";
  const recordScopeFilter =
    searchParams.get(ADMIN_ASSET_FILTERS.RECORD_SCOPE) ||
    (isActive ? ASSET_RECORD_SCOPES.PARENTS : ASSET_RECORD_SCOPES.ALL);

  const { sortBy, sortOrder, handleSort } = useSort({
    defaultSortBy: isActive
      ? ADMIN_ASSET_COLUMNS.CREATED_AT
      : ADMIN_ASSET_COLUMNS.DISCARDED_AT,
    defaultSortOrder: SORT_ORDERS.DESC,
  });

  const { isLoading, setLoading } = useLoading();
  const toast = useToast();

  const [assets, setAssets] = useState<IAsset[]>([]);
  const [pagination, setPagination] = useState<IApiPagination | null>(null);
  const [assetConfig, setAssetConfig] = useState<IAdminAssetConfig | null>(null);

  // Active view state
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [assetToDiscard, setAssetToDiscard] = useState<IAsset | null>(
    null,
  );
  const [compressingId, setCompressingId] = useState<string | null>(null);
  const pendingSocketUpdates = useRef<
    Map<
      string,
      {
        status: string;
        size_bytes?: number;
        url?: string;
        thumbnail?: NonNullable<IAsset["children"]>["thumbnail"];
      }
    >
  >(new Map());

  // Discarded view state
  const [isUndiscardOpen, setIsUndiscardOpen] = useState(false);
  const [assetToUndiscard, setAssetToUndiscard] = useState<IAsset | null>(
    null,
  );
  const [isDestroyOpen, setIsDestroyOpen] = useState(false);
  const [assetToDestroy, setAssetToDestroy] = useState<IAsset | null>(
    null,
  );

  // Selection & Batch state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBatchDiscardOpen, setIsBatchDiscardOpen] = useState(false);
  const [isBatchUndiscardOpen, setIsBatchUndiscardOpen] = useState(false);
  const [isBatchDestroyOpen, setIsBatchDestroyOpen] = useState(false);

  const fetchAssets = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);
      if (!silent) setLoading(true);
      try {
        const params: Record<string, string | number> = {
          page,
          limit: ADMIN_PAGE_SIZE,
        };

        if (sortBy) params.sort_by = sortBy;
        if (sortOrder) params.sort_order = sortOrder;
        if (searchQuery) params.search = searchQuery;
        if (typeFilter) params.type = typeFilter;
        if (formatFilter) params.format = formatFilter;
        if (statusFilter) params.status = statusFilter;
        if (recordScopeFilter) params.record_scope = recordScopeFilter;

        const result = isActive
          ? await Admin.AssetController.getAssets(params)
          : await Admin.AssetController.getDiscardedAssets(params);

        if (result.success) {
          setAssets(result.assets);
          setPagination(result.pagination);
          if ("config" in result && result.config) {
            setAssetConfig(result.config);
          }
        } else if (!silent) {
          toast.error(
            result.error || t(AppLocales.Admin.Assets.Errors.LoadFailed),
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [
    page,
    sortBy,
    sortOrder,
    searchQuery,
    typeFilter,
    formatFilter,
    statusFilter,
    recordScopeFilter,
    isActive,
    setLoading,
    toast,
  ],
  );

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  useEffect(() => {
    const handleSocketMessage = (event: ISocketMessage) => {
      if (event.type !== "notification") return;
      const eventType =
        typeof event.data?.type === "string" ? event.data.type : "";
      if (eventType === NOTIFICATION_SOCKET_TYPES.ASSET_THUMBNAIL_GENERATED) {
        void fetchAssets({ silent: true });
        return;
      }

      if (
        eventType !== NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSED &&
        eventType !== NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSION_FAILED &&
        eventType !== NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSING
      ) {
        return;
      }

      const assetId =
        typeof event.data?.asset_id === "string" ? event.data.asset_id : "";
      if (!assetId) return;

      const status =
        typeof event.data?.status === "string" ? event.data.status : "";
      const sizeBytes =
        typeof event.data?.size_bytes === "number"
          ? event.data.size_bytes
          : undefined;
      const url =
        typeof event.data?.url === "string" ? event.data.url : undefined;
      const thumbnail =
        event.data?.thumbnail && typeof event.data.thumbnail === "object"
          ? (event.data.thumbnail as NonNullable<
              IAsset["children"]
            >["thumbnail"])
          : undefined;

      setAssets((prevAssets) => {
        let matched = false;
        const next = prevAssets.map((a) => {
          if (a.id === assetId) {
            matched = true;
            return {
              ...a,
              status: (status as IAsset["status"]) || a.status,
              size_bytes: sizeBytes !== undefined ? sizeBytes : a.size_bytes,
              url: url !== undefined ? url : a.url,
              children: {
                subtitles: a.children?.subtitles ?? [],
                thumbnail:
                  thumbnail !== undefined ? thumbnail : a.children?.thumbnail,
              },
            };
          }
          return a;
        });

        if (!matched) {
          pendingSocketUpdates.current.set(assetId, {
            status,
            size_bytes: sizeBytes,
            url,
            thumbnail,
          });
          return prevAssets;
        }

        return next;
      });
    };

    SocketService.addListener(handleSocketMessage);
    return () => {
      SocketService.removeListener(handleSocketMessage);
    };
  }, [fetchAssets]);

  const updateSearchParams = useCallback(
    (updates: Record<string, string | null>) => {
      setSelectedIds([]);
      const newParams = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null) {
          newParams.delete(key);
        } else {
          newParams.set(key, value);
        }
      });
      setSearchParams(newParams);
    },
    [searchParams, setSearchParams],
  );

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSearchParams({ search: e.target.value || null, page: "1" });
  };

  const handlePageChange = (newPage: number) => {
    updateSearchParams({ page: newPage.toString() });
  };

  const removeAssetsLocal = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    setAssets((prev) => prev.filter((item) => !idSet.has(item.id)));
    setPagination((prev) =>
      prev
        ? { ...prev, total_count: Math.max(0, prev.total_count - ids.length) }
        : prev,
    );
  }, []);

  // Active view actions
  const handleDiscard = async () => {
    if (!assetToDiscard) return;

    setLoading(true, { overlay: false });
    try {
      const result = await Admin.AssetController.discardAsset(
        assetToDiscard.id,
      );
      if (result.success) {
        const removedId = assetToDiscard.id;
        toast.success(
          result.message || t(AppLocales.Admin.Assets.Toasts.DiscardSuccess),
        );
        setIsDiscardOpen(false);
        setAssetToDiscard(null);
        removeAssetsLocal([removedId]);
      } else {
        toast.error(
          result.error || t(AppLocales.Admin.Assets.Errors.DiscardFailed),
        );
      }
    } finally {
      setLoading(false, { overlay: false });
    }
  };

  // Discarded view actions
  const handleUndiscard = async () => {
    if (!assetToUndiscard) return;

    setLoading(true, { overlay: false });
    try {
      const result = await Admin.AssetController.undiscardAsset(
        assetToUndiscard.id,
      );
      if (result.success) {
        const removedId = assetToUndiscard.id;
        toast.success(
          result.message || t(AppLocales.Admin.Assets.Toasts.RestoreSuccess),
        );
        setIsUndiscardOpen(false);
        setAssetToUndiscard(null);
        removeAssetsLocal([removedId]);
      } else {
        toast.error(
          result.error || t(AppLocales.Admin.Assets.Errors.RestoreFailed),
        );
      }
    } finally {
      setLoading(false, { overlay: false });
    }
  };

  const handleDestroy = async () => {
    if (!assetToDestroy) return;

    setLoading(true, { overlay: false });
    try {
      const result = await Admin.AssetController.destroyAsset(
        assetToDestroy.id,
      );
      if (result.success) {
        const removedId = assetToDestroy.id;
        toast.success(
          result.message || t(AppLocales.Admin.Assets.Toasts.DestroySuccess),
        );
        setIsDestroyOpen(false);
        setAssetToDestroy(null);
        removeAssetsLocal([removedId]);
      } else {
        toast.error(
          result.error || t(AppLocales.Admin.Assets.Errors.DestroyFailed),
        );
      }
    } finally {
      setLoading(false, { overlay: false });
    }
  };

  const canCreate = can(ADMIN_ACTIONS.CREATE, ADMIN_RESOURCES.ASSETS);
  const canUpdate = can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.ASSETS);
  const canDelete = can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.ASSETS);

  const handleBatchDiscard = async () => {
    if (selectedIds.length === 0) return;
    setLoading(true, { overlay: false });
    try {
      const result = await Admin.AssetController.discardBatch(selectedIds);
      if (result.success) {
        const removedIds = [...selectedIds];
        toast.success(
          result.message ||
            t(AppLocales.Admin.Assets.Toasts.BatchDiscardSuccess, {
              count: String(result.count ?? selectedIds.length),
            }),
        );
        setIsBatchDiscardOpen(false);
        setSelectedIds([]);
        removeAssetsLocal(removedIds);
      } else {
        toast.error(
          result.error || t(AppLocales.Admin.Assets.Errors.DiscardFailed),
        );
      }
    } finally {
      setLoading(false, { overlay: false });
    }
  };

  const handleBatchUndiscard = async () => {
    if (selectedIds.length === 0) return;
    setLoading(true, { overlay: false });
    try {
      const result = await Admin.AssetController.undiscardBatch(selectedIds);
      if (result.success) {
        const removedIds = [...selectedIds];
        toast.success(
          result.message ||
            t(AppLocales.Admin.Assets.Toasts.BatchRestoreSuccess, {
              count: String(result.count ?? selectedIds.length),
            }),
        );
        setIsBatchUndiscardOpen(false);
        setSelectedIds([]);
        removeAssetsLocal(removedIds);
      } else {
        toast.error(
          result.error || t(AppLocales.Admin.Assets.Errors.RestoreFailed),
        );
      }
    } finally {
      setLoading(false, { overlay: false });
    }
  };

  const handleBatchDestroy = async () => {
    if (selectedIds.length === 0) return;
    setLoading(true, { overlay: false });
    try {
      const result = await Admin.AssetController.destroyBatch(selectedIds);
      if (result.success) {
        const removedIds = [...selectedIds];
        toast.success(
          result.message ||
            t(AppLocales.Admin.Assets.Toasts.BatchDestroySuccess, {
              count: String(result.count ?? selectedIds.length),
            }),
        );
        setIsBatchDestroyOpen(false);
        setSelectedIds([]);
        removeAssetsLocal(removedIds);
      } else {
        toast.error(
          result.error || t(AppLocales.Admin.Assets.Errors.DestroyFailed),
        );
      }
    } finally {
      setLoading(false, { overlay: false });
    }
  };

  const handleEmptyRecycleBin = async () => {
    const result = await Admin.AssetController.emptyRecycleBin();
    if (result.success) {
      toast.success(
        result.message || t(AppLocales.Admin.Assets.Toasts.RecycleBinEmptied),
      );
      setSelectedIds([]);
      setAssets([]);
      setPagination((prev) =>
        prev ? { ...prev, total_count: 0, total_pages: 0 } : prev,
      );
    } else {
      toast.error(
        result.error || t(AppLocales.Admin.Assets.Errors.DestroyFailed),
      );
    }
  };

  const batchActions = (() => {
    if (isActive) {
      return [
        {
          key: "batch-discard",
          label: t(AppLocales.Admin.Common.Batch.DiscardSelected),
          icon: iconsLib.trash,
          isDestructive: true,
          onClick: () => setIsBatchDiscardOpen(true),
        },
      ];
    }
    return [
      {
        key: "batch-restore",
        label: t(AppLocales.Admin.Common.Batch.RestoreSelected),
        icon: iconsLib.arrowPath,
        variant: ButtonVariants.SECONDARY,
        onClick: () => setIsBatchUndiscardOpen(true),
      },
      {
        key: "batch-destroy",
        label: t(AppLocales.Admin.Common.Batch.DestroySelected),
        icon: iconsLib.trash,
        isDestructive: true,
        onClick: () => setIsBatchDestroyOpen(true),
      },
    ];
  })();

  const handleCompress = useCallback(async (asset: IAsset) => {
    setCompressingId(asset.id);
    try {
      const result = await Admin.AssetController.compressAsset(asset.id);
      if (result.success) {
        toast.info(result.message || "Compression enqueued successfully");
        setAssets((prevAssets) =>
          prevAssets.map((a) =>
            a.id === asset.id ? { ...a, status: ASSET_STATUSES.PROCESSING } : a,
          ),
        );
      } else if (result.isOptimal) {
        toast.info(
          result.error || t(AppLocales.Admin.Assets.Compression.AtMinSize),
        );
        setAssets((prevAssets) =>
          prevAssets.map((a) =>
            a.id === asset.id ? { ...a, status: ASSET_STATUSES.OPTIMAL } : a,
          ),
        );
      } else {
        toast.error(result.error || "Failed to trigger compression");
      }
    } finally {
      setCompressingId(null);
    }
  }, [toast]);

  const columns: IAdminTableColumn<IAsset>[] = (() => {
    const base: IAdminTableColumn<IAsset>[] = [
      {
        key: ADMIN_ASSET_COLUMNS.PREVIEW,
        header: t(AppLocales.Admin.Assets.Table.Preview),
        className: "w-14",
        render: (asset) => {
          const isImg = isImageAsset(asset);
          const previewUrl =
            getAssetThumbnail(asset)?.url || (isImg ? asset.url : null);

          return (
            <div className="w-10 h-10 rounded overflow-hidden bg-glass-card border border-glass-border flex items-center justify-center">
              {previewUrl ? (
                <Image
                  src={previewUrl}
                  alt={asset.name}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${!isActive ? "opacity-50 grayscale" : ""}`}
                  fallback={
                    <iconsLib.photo className="w-5 h-5 text-base-content/50" />
                  }
                />
              ) : (
                <iconsLib.photo className="w-5 h-5 text-base-content/50" />
              )}
            </div>
          );
        },
      },
      {
        key: ADMIN_ASSET_COLUMNS.TITLE,
        header: t(AppLocales.Admin.Assets.Table.Title),
        sortKey: ADMIN_ASSET_COLUMNS.TITLE,
        className: "w-56 max-w-55 sm:max-w-65",
        render: (asset) => (
          <div className="flex flex-col min-w-0 max-w-55 sm:max-w-65">
            <span
              className="font-medium text-base-content truncate"
              title={asset.title || asset.name}
            >
              {asset.title || asset.name}
            </span>
            {asset.title && (
              <span
                className="text-xs text-base-content/70 truncate"
                title={asset.name}
              >
                {asset.name}
              </span>
            )}
          </div>
        ),
      },
      {
        key: ADMIN_ASSET_COLUMNS.TYPE,
        header: t(AppLocales.Admin.Assets.Table.Type),
        sortKey: ADMIN_ASSET_COLUMNS.TYPE,
        render: (asset) => <Badge>{asset.type}</Badge>,
      },
    ];

    if (isActive) {
      base.push(
        {
          key: ADMIN_ASSET_COLUMNS.FORMAT,
          header: t(AppLocales.Admin.Assets.Table.Format),
          sortKey: ADMIN_ASSET_COLUMNS.FORMAT,
          render: (asset) => (
            <span className="text-sm uppercase">
              {asset.format || t(AppLocales.Common.NotAvailable)}
            </span>
          ),
        },
        {
          key: ADMIN_ASSET_COLUMNS.STATUS,
          header: t(AppLocales.Admin.Common.Table.Status),
          sortKey: ADMIN_ASSET_COLUMNS.STATUS,
          render: (asset) => <StatusBadge status={asset.status || "pending"} />,
        },
        {
          key: ADMIN_ASSET_COLUMNS.SIZE,
          header: t(AppLocales.Admin.Assets.Table.Size),
          sortKey: ADMIN_ASSET_COLUMNS.SIZE,
          render: (asset) => (
            <span className="text-sm">
              {formatAssetFileSize(asset.size_bytes)}
            </span>
          ),
        },
        {
          key: ADMIN_ASSET_COLUMNS.CREATED_AT,
          header: t(AppLocales.Admin.Assets.Table.Created),
          sortKey: ADMIN_ASSET_COLUMNS.CREATED_AT,
          className: "text-center",
          render: (asset) => (
            <DateTime value={asset.created_at} format={DateTimeFormats.ADMIN} />
          ),
        },
        {
          key: ADMIN_ASSET_COLUMNS.ACTIONS,
          header: t(AppLocales.Admin.Common.Table.Actions),
          className: "text-right whitespace-nowrap",
          render: (asset) => (
            <div className="flex items-center gap-1 justify-end">
              {canUpdate && (
                <Button
                  size={ButtonSizes.XS}
                  variant={ButtonVariants.SECONDARY}
                  onClick={() => handleCompress(asset)}
                  disabled={
                    compressingId === asset.id ||
                    asset.status === ASSET_STATUSES.PENDING ||
                    asset.status === ASSET_STATUSES.PROCESSING ||
                    asset.status === ASSET_STATUSES.OPTIMAL
                  }
                  title={
                    asset.status === ASSET_STATUSES.OPTIMAL
                      ? t(AppLocales.Admin.Assets.Compression.MinSizeTooltip)
                      : t(AppLocales.Admin.Assets.Compression.TriggerTooltip)
                  }
                >
                  <iconsLib.arrowPath
                    className={`w-3.5 h-3.5 ${
                      compressingId === asset.id ||
                      asset.status === ASSET_STATUSES.PENDING ||
                      asset.status === ASSET_STATUSES.PROCESSING
                        ? "animate-spin"
                        : ""
                    }`}
                  />
                  {asset.status === ASSET_STATUSES.OPTIMAL
                    ? t(AppLocales.Admin.Assets.Compression.MinSize)
                    : t(AppLocales.Admin.Assets.Compression.Compress)}
                </Button>
              )}
              <AdminTableActions
                resource={ADMIN_RESOURCES.ASSETS}
                actions={[
                  {
                    type: ADMIN_ACTIONS.EDIT,
                    onClick: () => {
                      navigate(
                        AppRoutes.withId(
                          AppRoutes.client.protected.admin.ASSET_EDIT,
                          asset.id,
                        ),
                      );
                    },
                  },
                  {
                    type: ADMIN_ACTIONS.DISCARD,
                    onClick: () => {
                      setAssetToDiscard(asset);
                      setIsDiscardOpen(true);
                    },
                  },
                ]}
              />
            </div>
          ),
        },
      );
    } else {
      base.push(
        {
          key: ADMIN_ASSET_COLUMNS.DISCARDED_AT,
          header: t(AppLocales.Admin.Assets.Table.Discarded),
          sortKey: ADMIN_ASSET_COLUMNS.DISCARDED_AT,
          className: "text-center",
          render: (asset) => (
            <DateTime
              value={asset.discarded_at}
              format={DateTimeFormats.ADMIN}
            />
          ),
        },
        {
          key: ADMIN_ASSET_COLUMNS.ACTIONS,
          header: t(AppLocales.Admin.Common.Table.Actions),
          className: "text-right whitespace-nowrap",
          render: (asset) => (
            <AdminTableActions
              resource={ADMIN_RESOURCES.ASSETS}
              actions={[
                {
                  type: ADMIN_ACTIONS.UNDISCARD,
                  onClick: () => {
                    setAssetToUndiscard(asset);
                    setIsUndiscardOpen(true);
                  },
                },
                {
                  type: ADMIN_ACTIONS.DESTROY,
                  onClick: () => {
                    setAssetToDestroy(asset);
                    setIsDestroyOpen(true);
                  },
                },
              ]}
            />
          ),
        },
      );
    }

    return base;
  })();

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isActive
            ? t(AppLocales.Admin.Assets.Title)
            : t(AppLocales.Admin.Assets.RecycleTitle)
        }
        description={
          isActive
            ? t(AppLocales.Admin.Assets.Description)
            : t(AppLocales.Admin.Assets.RecycleDescription)
        }
        action={
          isActive && canCreate ? (
            <Button
              onClick={() =>
                navigate(AppRoutes.client.protected.admin.ASSET_CREATE)
              }
            >
              <iconsLib.plus className="w-5 h-5 mr-2" />
              {t(AppLocales.Admin.Assets.UploadButton)}
            </Button>
          ) : !isActive && canDelete ? (
            <AdminEmptyRecycleBinButton
              onConfirm={handleEmptyRecycleBin}
              count={pagination?.total_count}
              disabled={assets.length === 0}
            />
          ) : null
        }
      >
        {can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.ASSETS) && (
          <Tabs
            value={view}
            onChange={(tab) => {
              setSelectedIds([]);
              navigate(
                tab === ADMIN_VIEW_MODES.ACTIVE
                  ? AppRoutes.client.protected.admin.ASSETS
                  : AppRoutes.client.protected.admin.ASSETS_RECYCLE_BIN,
              );
              updateSearchParams({ page: "1" });
            }}
            items={[
              {
                value: ADMIN_VIEW_MODES.ACTIVE,
                label: t(AppLocales.Admin.Assets.Tabs.ActiveAssets),
                icon: iconsLib.photo,
                count:
                  view === ADMIN_VIEW_MODES.ACTIVE
                    ? pagination?.total_count
                    : undefined,
              },
              {
                value: ADMIN_VIEW_MODES.DISCARDED,
                label: t(AppLocales.Admin.Assets.Tabs.RecycleBin),
                icon: iconsLib.trash,
                count:
                  view === ADMIN_VIEW_MODES.DISCARDED
                    ? pagination?.total_count
                    : undefined,
              },
            ]}
          />
        )}
      </PageHeader>

      {isActive && isSuperAdmin && <AdminAssetStorageStats />}

      {isActive && (
        <div className="flex flex-col sm:flex-row gap-4 items-center bg-glass-card p-4 rounded-xl border border-glass-border shadow-glass-card">
          <div className="w-full sm:w-64">
            <SearchInput
              placeholder={t(AppLocales.Admin.Assets.SearchPlaceholder)}
              searchableKeys={[
                t(AppLocales.Admin.Common.Detail.Name),
                t(AppLocales.Admin.Common.Detail.Type),
                t(AppLocales.Admin.Common.Detail.Format),
                t(AppLocales.Admin.Common.Detail.Source),
              ]}
              value={searchQuery}
              onChange={handleSearch}
            />
          </div>
          <div className="w-full sm:w-48">
            <Dropdown
              value={typeFilter}
              options={(() => {
                const labelMap = new Map<string, string>(
                  ASSET_TYPE_OPTIONS.map((o) => [o.value, o.label]),
                );
                const keys =
                  assetConfig?.types && assetConfig.types.length > 0
                    ? assetConfig.types
                    : ASSET_TYPE_OPTIONS.filter((o) => o.value !== "").map(
                        (o) => o.value,
                      );
                return [
                  { value: "", label: labelMap.get("") || "All Types" },
                  ...keys.map((key) => ({
                    value: key,
                    label:
                      labelMap.get(key) ||
                      key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase()),
                  })),
                ];
              })()}
              onValueChange={(val) =>
                updateSearchParams({
                  [ADMIN_ASSET_FILTERS.TYPE]: val || null,
                  page: "1",
                })
              }
            />
          </div>
          <div className="w-full sm:w-48">
            <Dropdown
              value={formatFilter}
              options={(() => {
                const labelMap = new Map<string, string>(
                  ASSET_FORMAT_OPTIONS.map((o) => [o.value, o.label]),
                );
                const keys =
                  assetConfig?.formats && assetConfig.formats.length > 0
                    ? assetConfig.formats
                    : ASSET_FORMAT_OPTIONS.filter((o) => o.value !== "").map(
                        (o) => o.value,
                      );
                return [
                  { value: "", label: labelMap.get("") || "All Formats" },
                  ...keys.map((key) => ({
                    value: key,
                    label:
                      labelMap.get(key) ||
                      key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase()),
                  })),
                ];
              })()}
              onValueChange={(val) =>
                updateSearchParams({
                  [ADMIN_ASSET_FILTERS.FORMAT]: val || null,
                  page: "1",
                })
              }
            />
          </div>
          <div className="w-full sm:w-48">
            <Dropdown
              value={recordScopeFilter}
              options={ASSET_RECORD_SCOPE_OPTIONS.map((o) => ({
                value: o.value,
                label: t(o.labelKey),
              }))}
              onValueChange={(val) =>
                updateSearchParams({
                  [ADMIN_ASSET_FILTERS.RECORD_SCOPE]:
                    val ||
                    (isActive
                      ? ASSET_RECORD_SCOPES.PARENTS
                      : ASSET_RECORD_SCOPES.ALL),
                  page: "1",
                })
              }
            />
          </div>
          <div className="w-full sm:w-48">
            <Dropdown
              value={statusFilter}
              options={(() => {
                const labelMap = new Map<string, string>(
                  ASSET_STATUS_OPTIONS.map((o) => [o.value, o.label]),
                );
                const keys =
                  assetConfig?.statuses && assetConfig.statuses.length > 0
                    ? assetConfig.statuses
                    : ASSET_STATUS_OPTIONS.filter((o) => o.value !== "").map(
                        (o) => o.value,
                      );
                return [
                  { value: "", label: labelMap.get("") || "All Statuses" },
                  ...keys.map((key) => ({
                    value: key,
                    label:
                      labelMap.get(key) ||
                      key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase()),
                  })),
                ];
              })()}
              onValueChange={(val) =>
                updateSearchParams({
                  [ADMIN_ASSET_FILTERS.STATUS]: val || null,
                  page: "1",
                })
              }
            />
          </div>
        </div>
      )}

      {selectedIds.length > 0 && (
        <AdminBatchActionBar
          selectedCount={selectedIds.length}
          onClearSelection={() => setSelectedIds([])}
          actions={batchActions}
        />
      )}

      {!isLoading && assets.length === 0 ? (
        <AdminState
          title={
            isActive
              ? t(AppLocales.Admin.Assets.State.EmptyTitle)
              : t(AppLocales.Admin.Assets.State.RecycleEmptyTitle)
          }
          message={
            isActive
              ? t(AppLocales.Admin.Assets.State.EmptyDesc)
              : t(AppLocales.Admin.Assets.State.RecycleEmptyDesc)
          }
          icon={
            isActive ? (
              <iconsLib.photo className="w-12 h-12" />
            ) : (
              <iconsLib.trash className="w-12 h-12" />
            )
          }
        />
      ) : (
        <>
          <AdminTable
            columns={columns}
            records={assets}
            getRowKey={(asset) => asset.id}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            onRowClick={(asset) =>
              navigate(
                AppRoutes.withId(
                  AppRoutes.client.protected.admin.ASSET_DETAIL,
                  asset.id,
                ),
              )
            }
            selectable={canDelete}
            selectedRowKeys={selectedIds}
            onSelectRow={(id, selected) => {
              setSelectedIds((prev) =>
                selected ? [...prev, id] : prev.filter((item) => item !== id),
              );
            }}
            onSelectAll={(selected) => {
              setSelectedIds(selected ? assets.map((a) => a.id) : []);
            }}
          />
          {pagination && (
            <AdminPagination
              pagination={pagination}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}

      {/* Active view dialogs */}
      {isActive && (
        <>
          <ConfirmDialog
            isOpen={isDiscardOpen}
            title={t(AppLocales.Admin.Assets.Confirm.DiscardTitle)}
            message={t(AppLocales.Admin.Assets.Confirm.DiscardMessage)}
            confirmLabel={t(AppLocales.Admin.Common.Actions.Discard)}
            cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
            onConfirm={handleDiscard}
            onClose={() => {
              setIsDiscardOpen(false);
              setAssetToDiscard(null);
            }}
            isLoading={isLoading}
            isDestructive
          />
        </>
      )}

      {/* Discarded view dialogs */}
      {!isActive && (
        <>
          <ConfirmDialog
            isOpen={isUndiscardOpen}
            title={t(AppLocales.Admin.Assets.Confirm.RestoreTitle)}
            message={t(AppLocales.Admin.Assets.Confirm.RestoreMessage)}
            confirmLabel={t(AppLocales.Admin.Common.Actions.Restore)}
            cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
            onConfirm={handleUndiscard}
            onClose={() => {
              setIsUndiscardOpen(false);
              setAssetToUndiscard(null);
            }}
            isLoading={isLoading}
          />

          <ConfirmDialog
            isOpen={isDestroyOpen}
            title={t(AppLocales.Admin.Assets.Confirm.DestroyTitle)}
            message={t(AppLocales.Admin.Assets.Confirm.DestroyMessage)}
            confirmLabel={t(AppLocales.Admin.Common.Actions.Destroy)}
            cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
            onConfirm={handleDestroy}
            onClose={() => {
              setIsDestroyOpen(false);
              setAssetToDestroy(null);
            }}
            isLoading={isLoading}
            isDestructive
          />
        </>
      )}

      {/* Batch Confirm Dialogs */}
      <ConfirmDialog
        isOpen={isBatchDiscardOpen}
        title={t(AppLocales.Admin.Common.Batch.ConfirmDiscardTitle)}
        message={t(AppLocales.Admin.Common.Batch.ConfirmDiscardMessage, {
          count: String(selectedIds.length),
        })}
        confirmLabel={t(AppLocales.Admin.Common.Batch.DiscardSelected)}
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        onConfirm={handleBatchDiscard}
        onClose={() => setIsBatchDiscardOpen(false)}
        isLoading={isLoading}
        isDestructive
      />

      <ConfirmDialog
        isOpen={isBatchUndiscardOpen}
        title={t(AppLocales.Admin.Common.Batch.ConfirmRestoreTitle)}
        message={t(AppLocales.Admin.Common.Batch.ConfirmRestoreMessage, {
          count: String(selectedIds.length),
        })}
        confirmLabel={t(AppLocales.Admin.Common.Batch.RestoreSelected)}
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        onConfirm={handleBatchUndiscard}
        onClose={() => setIsBatchUndiscardOpen(false)}
        isLoading={isLoading}
      />

      <ConfirmDialog
        isOpen={isBatchDestroyOpen}
        title={t(AppLocales.Admin.Common.Batch.ConfirmDestroyTitle)}
        message={t(AppLocales.Admin.Common.Batch.ConfirmDestroyMessage, {
          count: String(selectedIds.length),
        })}
        confirmLabel={t(AppLocales.Admin.Common.Batch.DestroySelected)}
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        onConfirm={handleBatchDestroy}
        onClose={() => setIsBatchDestroyOpen(false)}
        isLoading={isLoading}
        isDestructive
      />
    </div>
  );
};
