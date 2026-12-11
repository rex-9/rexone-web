// src/modules/admin/ai/pages/AdminAiPricesPage.tsx

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import {
  Badge,
  BadgeVariants,
  Button,
  ButtonSizes,
  ButtonVariants,
  ComponentSizes,
  ConfirmDialog,
  DateTime,
  DateTimeFormats,
  Dropdown,
  SearchInput,
} from "../../../../design";
import {
  SORT_ORDERS,
  useDocumentTitle,
  usePermissions,
  useSort,
} from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import type { IApiPagination } from "../../../../models";
import {
  AdminPagination,
  AdminState,
  AdminTable,
  AdminTableActions,
  PageHeader,
  Tabs,
  type IAdminTableAction,
  type IAdminTableColumn,
} from "../../components";
import {
  ADMIN_ACTIONS,
  ADMIN_PAGE_SIZE,
  ADMIN_RESOURCES,
  ADMIN_VIEW_MODES,
  type TAdminViewMode,
} from "../../constants";
import AiController from "../ai.controller";
import { ADMIN_AI_PRICE_SORT_KEYS } from "../constants";
import { formatAiRatePerMillion } from "../helpers/aiCost.helper";
import type { IAdminAiPrice } from "../types";

interface AdminAiPricesPageProps {
  view?: TAdminViewMode;
}

export const AdminAiPricesPage: React.FC<AdminAiPricesPageProps> = ({
  view = ADMIN_VIEW_MODES.ACTIVE,
}) => {
  const isDiscarded = view === ADMIN_VIEW_MODES.DISCARDED;

  useDocumentTitle(
    `${t(
      isDiscarded
        ? AppLocales.Admin.Ai.PricesRecycleTitle
        : AppLocales.Admin.Ai.PricesTitle,
    )} | Admin`,
  );

  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const { isLoading, setLoading } = useLoading();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parseInt(searchParams.get("page") || "1", 10);
  const providerFilter = searchParams.get("provider") || "";
  const searchQuery = searchParams.get("search") || "";
  const [searchInput, setSearchInput] = useState(searchQuery);

  const { sortBy, sortOrder, handleSort } = useSort({
    defaultSortBy: ADMIN_AI_PRICE_SORT_KEYS.PROVIDER,
    defaultSortOrder: SORT_ORDERS.ASC,
  });

  const [prices, setPrices] = useState<IAdminAiPrice[]>([]);
  const [providers, setProviders] = useState<string[]>([]);
  const [pagination, setPagination] = useState<IApiPagination | null>(null);
  const [error, setError] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [discardTarget, setDiscardTarget] = useState<IAdminAiPrice | null>(null);
  const [destroyTarget, setDestroyTarget] = useState<IAdminAiPrice | null>(null);

  const updateFilters = useCallback(
    (updates: { page?: number; provider?: string; search?: string }) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([key, val]) => {
            if (val === "" || val === undefined || val === null) {
              next.delete(key);
            } else {
              next.set(key, String(val));
            }
          });
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchQuery) return;
    const timer = setTimeout(() => {
      updateFilters({ search: trimmed, page: 1 });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, searchQuery, updateFilters]);

  const fetchPrices = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await AiController.getPrices({
      page,
      limit: ADMIN_PAGE_SIZE,
      sort_by: sortBy,
      sort_order: sortOrder,
      provider: providerFilter || undefined,
      search: searchQuery || undefined,
      discarded: isDiscarded ? true : undefined,
    });
    setLoading(false);

    if (result.success) {
      setPrices(result.prices);
      setProviders(result.providers);
      setPagination(result.pagination);
    } else {
      setError(result.error || t(AppLocales.Admin.Ai.Errors.LoadPrices));
    }
  }, [
    isDiscarded,
    page,
    providerFilter,
    searchQuery,
    setLoading,
    sortBy,
    sortOrder,
  ]);

  useEffect(() => {
    void fetchPrices();
  }, [fetchPrices]);

  const handleSyncCatalog = async () => {
    setIsSyncing(true);
    const result = await AiController.syncPriceCatalog();
    setIsSyncing(false);

    if (result.success) {
      toast.success(t(AppLocales.Admin.Ai.Toasts.SyncPricesSuccess));
      void fetchPrices();
    } else {
      toast.error(result.error || t(AppLocales.Admin.Ai.Errors.SyncPrices));
    }
  };

  const removePriceLocal = useCallback((id: string) => {
    setPrices((prev) => prev.filter((item) => item.id !== id));
    setPagination((prev) =>
      prev
        ? { ...prev, total_count: Math.max(0, prev.total_count - 1) }
        : prev,
    );
  }, []);

  const handleDiscard = async () => {
    if (!discardTarget) return;
    setLoading(true);
    const result = await AiController.discardPrice(discardTarget.id);
    setLoading(false);

    if (result.success) {
      const removedId = discardTarget.id;
      toast.success(t(AppLocales.Admin.Ai.Toasts.PriceDiscardSuccess));
      setDiscardTarget(null);
      removePriceLocal(removedId);
    } else {
      toast.error(result.error || t(AppLocales.Admin.Ai.Errors.DiscardPrice));
    }
  };

  const handleRestore = useCallback(
    async (price: IAdminAiPrice) => {
      setLoading(true);
      const result = await AiController.undiscardPrice(price.id);
      setLoading(false);

      if (result.success) {
        toast.success(t(AppLocales.Admin.Ai.Toasts.PriceRestoreSuccess));
        removePriceLocal(price.id);
      } else {
        toast.error(result.error || t(AppLocales.Admin.Ai.Errors.RestorePrice));
      }
    },
    [removePriceLocal, setLoading, toast],
  );

  const handleDestroy = async () => {
    if (!destroyTarget) return;
    setLoading(true);
    const result = await AiController.destroyPrice(destroyTarget.id);
    setLoading(false);

    if (result.success) {
      const removedId = destroyTarget.id;
      toast.success(t(AppLocales.Admin.Ai.Toasts.PriceDestroySuccess));
      setDestroyTarget(null);
      removePriceLocal(removedId);
    } else {
      toast.error(result.error || t(AppLocales.Admin.Ai.Errors.DestroyPrice));
    }
  };

  const providerFilterOptions = useMemo(
    () => [
      { value: "", label: t(AppLocales.Admin.Ai.Filters.AllProviders) },
      ...providers.map((item) => ({
        value: item,
        label: item.toUpperCase(),
      })),
    ],
    [providers],
  );

  const columns: IAdminTableColumn<IAdminAiPrice>[] = useMemo(
    () => [
      {
        key: "provider",
        header: t(AppLocales.Admin.Ai.PricesTable.Provider),
        sortKey: ADMIN_AI_PRICE_SORT_KEYS.PROVIDER,
        render: (price) => (
          <Badge
            variant={BadgeVariants.SECONDARY}
            size={ComponentSizes.XS}
            className="uppercase font-medium shrink-0"
          >
            {price.provider}
          </Badge>
        ),
      },
      {
        key: "model",
        header: t(AppLocales.Admin.Ai.PricesTable.Model),
        sortKey: ADMIN_AI_PRICE_SORT_KEYS.MODEL,
        render: (price) => (
          <span className="font-mono text-xs font-semibold text-base-content break-all">
            {price.model}
          </span>
        ),
      },
      {
        key: "input_cost_per_million",
        header: t(AppLocales.Admin.Ai.PricesTable.InputRate),
        sortKey: ADMIN_AI_PRICE_SORT_KEYS.INPUT_COST_PER_MILLION,
        render: (price) => (
          <span className="font-mono text-xs tabular-nums">
            {formatAiRatePerMillion(price.input_cost_per_million)}
          </span>
        ),
      },
      {
        key: "cached_cost_per_million",
        header: t(AppLocales.Admin.Ai.PricesTable.CachedRate),
        render: (price) => (
          <span className="font-mono text-xs tabular-nums text-base-content/70">
            {price.cached_cost_per_million != null
              ? formatAiRatePerMillion(price.cached_cost_per_million)
              : "-"}
          </span>
        ),
      },
      {
        key: "output_cost_per_million",
        header: t(AppLocales.Admin.Ai.PricesTable.OutputRate),
        sortKey: ADMIN_AI_PRICE_SORT_KEYS.OUTPUT_COST_PER_MILLION,
        render: (price) => (
          <span className="font-mono text-xs tabular-nums">
            {formatAiRatePerMillion(price.output_cost_per_million)}
          </span>
        ),
      },
      {
        key: "currency",
        header: t(AppLocales.Admin.Ai.PricesTable.Currency),
        sortKey: ADMIN_AI_PRICE_SORT_KEYS.CURRENCY,
        render: (price) => (
          <span className="font-mono text-xs uppercase text-base-content/70">
            {price.currency}
          </span>
        ),
      },
      {
        key: "updated_at",
        header: t(AppLocales.Admin.Ai.PricesTable.Updated),
        sortKey: ADMIN_AI_PRICE_SORT_KEYS.UPDATED_AT,
        render: (price) =>
          price.updated_at ? (
            <span className="tabular-nums text-xs">
              <DateTime
                value={price.updated_at}
                format={DateTimeFormats.ADMIN}
              />
            </span>
          ) : (
            "-"
          ),
      },
      {
        key: "actions",
        header: t(AppLocales.Admin.Common.Table.Actions),
        className: "text-right",
        render: (price) => {
          const actions: IAdminTableAction[] = isDiscarded
            ? [
                {
                  type: ADMIN_ACTIONS.UNDISCARD,
                  onClick: () => void handleRestore(price),
                },
                {
                  type: ADMIN_ACTIONS.DESTROY,
                  onClick: () => setDestroyTarget(price),
                },
              ]
            : [
                {
                  type: ADMIN_ACTIONS.EDIT,
                  onClick: () =>
                    navigate(
                      AppRoutes.withId(
                        AppRoutes.client.protected.admin.AI_PRICE_EDIT,
                        price.id,
                      ),
                    ),
                },
                {
                  type: ADMIN_ACTIONS.DISCARD,
                  onClick: () => setDiscardTarget(price),
                },
              ];

          return (
            <AdminTableActions
              resource={ADMIN_RESOURCES.AI_PRICES}
              actions={actions}
            />
          );
        },
      },
    ],
    [handleRestore, isDiscarded, navigate],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(
          isDiscarded
            ? AppLocales.Admin.Ai.PricesRecycleTitle
            : AppLocales.Admin.Ai.PricesTitle,
        )}
        description={t(AppLocales.Admin.Ai.PricesDescription)}
        action={
          !isDiscarded ? (
            <div className="flex flex-wrap items-center gap-2">
              {can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.AI_PRICES) && (
                <Button
                  size={ButtonSizes.SM}
                  variant={ButtonVariants.SECONDARY}
                  disabled={isSyncing}
                  onClick={() => void handleSyncCatalog()}
                >
                  <iconsLib.arrowPath
                    className={`mr-1.5 h-4 w-4 shrink-0 ${
                      isSyncing ? "animate-spin" : ""
                    }`}
                  />
                  {isSyncing
                    ? t(AppLocales.Admin.Ai.SyncingPrices)
                    : t(AppLocales.Admin.Ai.SyncPriceCatalog)}
                </Button>
              )}
              {can(ADMIN_ACTIONS.CREATE, ADMIN_RESOURCES.AI_PRICES) && (
                <Button
                  size={ButtonSizes.SM}
                  variant={ButtonVariants.PRIMARY}
                  onClick={() =>
                    navigate(AppRoutes.client.protected.admin.AI_PRICE_CREATE)
                  }
                >
                  <iconsLib.plus className="mr-1.5 h-4 w-4 shrink-0" />
                  {t(AppLocales.Admin.Ai.CreatePrice)}
                </Button>
              )}
            </div>
          ) : null
        }
      >
        {can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.AI_PRICES) && (
          <Tabs
            value={view}
            onChange={(tab) => {
              navigate(
                tab === ADMIN_VIEW_MODES.ACTIVE
                  ? AppRoutes.client.protected.admin.AI_PRICES
                  : AppRoutes.client.protected.admin.AI_PRICES_RECYCLE_BIN,
              );
            }}
            items={[
              {
                value: ADMIN_VIEW_MODES.ACTIVE,
                label: t(AppLocales.Admin.Ai.PricesTabs.Active),
                icon: iconsLib.banknotes,
                count: !isDiscarded ? pagination?.total_count : undefined,
              },
              {
                value: ADMIN_VIEW_MODES.DISCARDED,
                label: t(AppLocales.Admin.Ai.PricesTabs.RecycleBin),
                icon: iconsLib.trash,
                count: isDiscarded ? pagination?.total_count : undefined,
              },
            ]}
          />
        )}
      </PageHeader>

      <div className="flex flex-col sm:flex-row flex-wrap gap-4 items-center bg-glass-card p-4 rounded-xl border border-glass-border shadow-glass-card backdrop-blur-md">
        <div className="w-full sm:w-64">
          <SearchInput
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onClear={() => setSearchInput("")}
            placeholder={t(AppLocales.Admin.Ai.Filters.SearchPrices)}
            searchableKeys={[
              t(AppLocales.Admin.Ai.PricesTable.Provider),
              t(AppLocales.Admin.Ai.PricesTable.Model),
            ]}
          />
        </div>
        <div className="w-full sm:w-48">
          <Dropdown
            value={providerFilter}
            onValueChange={(val) => updateFilters({ provider: val, page: 1 })}
            options={providerFilterOptions}
          />
        </div>
      </div>

      {error ? (
        <AdminState
          icon={iconsLib.warning}
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : !isLoading && prices.length === 0 ? (
        <AdminState
          icon={isDiscarded ? iconsLib.trash : iconsLib.banknotes}
          title={t(AppLocales.Admin.Common.State.EmptyTitle)}
          message={t(AppLocales.Admin.Ai.PricesEmpty)}
        />
      ) : (
        <>
          <AdminTable
            columns={columns}
            records={prices}
            getRowKey={(price) => price.id}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            onRowClick={
              !isDiscarded
                ? (price) =>
                    navigate(
                      AppRoutes.withId(
                        AppRoutes.client.protected.admin.AI_PRICE_DETAIL,
                        price.id,
                      ),
                    )
                : undefined
            }
          />

          {pagination && pagination.total_pages > 1 && (
            <AdminPagination
              pagination={pagination}
              onPageChange={(nextPage) => updateFilters({ page: nextPage })}
            />
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(discardTarget)}
        title={t(AppLocales.Admin.Common.Confirm.DiscardTitle)}
        message={t(AppLocales.Admin.Common.Confirm.DiscardMessage)}
        confirmLabel={t(AppLocales.Admin.Common.Actions.Discard)}
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        isDestructive={true}
        isLoading={isLoading}
        onClose={() => setDiscardTarget(null)}
        onConfirm={() => void handleDiscard()}
      />

      <ConfirmDialog
        isOpen={Boolean(destroyTarget)}
        title={t(AppLocales.Admin.Common.Confirm.DestroyTitle)}
        message={t(AppLocales.Admin.Common.Confirm.DestroyMessage)}
        confirmLabel={t(AppLocales.Admin.Common.Actions.Destroy)}
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        isDestructive={true}
        isLoading={isLoading}
        onClose={() => setDestroyTarget(null)}
        onConfirm={() => void handleDestroy()}
      />
    </div>
  );
};

export default AdminAiPricesPage;
