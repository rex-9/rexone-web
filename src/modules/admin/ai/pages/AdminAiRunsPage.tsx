// src/modules/admin/ai/pages/AdminAiRunsPage.tsx

import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { useLoading } from "../../../../contexts/LoadingContext";
import {
  useDocumentTitle,
  usePermissions,
  useSort,
  SORT_ORDERS,
} from "../../../../hooks";
import type { IApiPagination } from "../../../../models";
import {
  StatusBadge,
  DateTime,
  DateTimeFormats,
  Dropdown,
  SearchInput,
  Badge,
  BadgeVariants,
  ComponentSizes,
} from "../../../../design";
import AiController from "../ai.controller";
import type { IAdminAiConfig, IAdminAiRun } from "../types";
import {
  AdminPagination,
  AdminState,
  AdminTable,
  PageHeader,
  type IAdminTableColumn,
} from "../../components";
import {
  ADMIN_PAGE_SIZE,
  ADMIN_ACTIONS,
  ADMIN_RESOURCES,
} from "../../constants";
import {
  ADMIN_AI_RUN_SORT_KEYS,
  ADMIN_AI_RUN_STATUS_OPTIONS,
} from "../constants";
import {
  formatAiCost,
  resolveAiTokenBreakdown,
} from "../helpers/aiCost.helper";
import { t, AppLocales } from "../../../../locales";

export const AdminAiRunsPage: React.FC = () => {
  useDocumentTitle(`${t(AppLocales.Admin.Ai.RunsTitle)} | Admin`);

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);
  const statusFilter = searchParams.get("status") || "";
  const featureFilter = searchParams.get("feature") || "";
  const providerFilter = searchParams.get("provider") || "";
  const modelFilter = searchParams.get("model") || "";
  const searchQuery = searchParams.get("search") || "";
  const [searchInput, setSearchInput] = useState(searchQuery);

  const { sortBy, sortOrder, handleSort } = useSort({
    defaultSortBy: ADMIN_AI_RUN_SORT_KEYS.CREATED_AT,
    defaultSortOrder: SORT_ORDERS.DESC,
  });

  const { can } = usePermissions();
  const { setLoading } = useLoading();
  const [runs, setRuns] = useState<IAdminAiRun[]>([]);
  const [config, setConfig] = useState<IAdminAiConfig | null>(
    null,
  );
  const [pagination, setPagination] = useState<IApiPagination | null>(null);
  const [error, setError] = useState("");

  const updateFilters = useCallback(
    (updates: {
      page?: number;
      status?: string;
      feature?: string;
      provider?: string;
      model?: string;
      search?: string;
    }) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([k, val]) => {
            if (val !== undefined && val !== "" && (k !== "page" || val !== 1)) {
              next.set(k, String(val));
            } else {
              next.delete(k);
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
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== searchQuery) {
        updateFilters({ search: searchInput.trim(), page: 1 });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, searchQuery, updateFilters]);

  const providerFilterOptions = (() => {
    const dynamicProviders = (config?.providers || []).map(
      (providerItem) => ({
        value: providerItem.key,
        label: providerItem.label,
      }),
    );
    return [
      {
        value: "",
        label: t(AppLocales.Admin.Ai.Filters.AllProviders),
      },
      ...dynamicProviders,
    ];
  })();

  const modelFilterOptions = (() => {
    const providers = config?.providers || [];
    const targetProviders = providerFilter
      ? providers.filter((providerItem) => providerItem.key === providerFilter)
      : providers;

    const allModels: { value: string; label: string }[] = [];
    targetProviders.forEach((providerItem) => {
      providerItem.models.forEach((modelItem) => {
        if (!allModels.some((existing) => existing.value === modelItem.model)) {
          allModels.push({ value: modelItem.model, label: modelItem.model });
        }
      });
    });

    return [
      {
        value: "",
        label: t(AppLocales.Admin.Ai.Filters.AllModels),
      },
      ...allModels,
    ];
  })();

  const statusFilterOptions = (() => {
    const labelMap = new Map<string, string>(
      ADMIN_AI_RUN_STATUS_OPTIONS.map((o) => [o.value, o.label]),
    );
    const dynamicStatuses =
      config?.run_statuses && config.run_statuses.length > 0
        ? config.run_statuses
        : ADMIN_AI_RUN_STATUS_OPTIONS.filter((o) => o.value !== "").map(
            (o) => o.value,
          );
    return [
      { value: "", label: t(AppLocales.Admin.Ai.Filters.AllStatuses) },
      ...dynamicStatuses.map((statusKey) => ({
        value: statusKey,
        label:
          labelMap.get(statusKey) ||
          statusKey.charAt(0).toUpperCase() + statusKey.slice(1),
      })),
    ];
  })();

  const featureFilterOptions = (() => {
    const presetMap = new Map(
      (config?.profile_key_presets || []).map((item) => [
        item.key,
        item.name,
      ]),
    );
    const featureKeys =
      config?.features ||
      (config?.profile_key_presets || []).map((item) => item.key);
    const dynamicFeatures = featureKeys.map((featureKey) => ({
      value: featureKey,
      label:
        presetMap.get(featureKey) ||
        featureKey.charAt(0).toUpperCase() + featureKey.slice(1),
    }));
    return [
      {
        value: "",
        label: t(AppLocales.Admin.Ai.Filters.AllFeatures),
      },
      ...dynamicFeatures,
    ];
  })();

  const loadRuns = useCallback(async () => {
    if (!can(ADMIN_ACTIONS.READ, ADMIN_RESOURCES.AI_RUNS)) return;

    setLoading(true);
    setError("");

    const result = await AiController.getRuns({
      page,
      limit: ADMIN_PAGE_SIZE,
      sort_by: sortBy,
      sort_order: sortOrder,
      status: statusFilter || undefined,
      feature: featureFilter || undefined,
      provider: providerFilter || undefined,
      model: modelFilter || undefined,
      search: searchQuery || undefined,
    });

    setLoading(false);

    if (result.success) {
      setRuns(result.runs);
      setPagination(result.pagination);
      if (result.config) {
        setConfig(result.config);
      }
    } else {
      setError(result.error || t(AppLocales.Admin.Ai.Errors.LoadRuns));
    }
  }, [
    can,
    page,
    sortBy,
    sortOrder,
    statusFilter,
    featureFilter,
    providerFilter,
    modelFilter,
    searchQuery,
    setLoading,
  ]);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  const columns: IAdminTableColumn<IAdminAiRun>[] = [
      {
        key: "id",
        header: t(AppLocales.Admin.Ai.RunsTable.Id),
        render: (run) => (
          <span className="font-mono text-xs text-base-content/80">
            {run.id.slice(0, 8)}...
          </span>
        ),
      },
      {
        key: "feature",
        header: t(AppLocales.Admin.Ai.RunsTable.Feature),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.FEATURE,
        render: (run) => (
          <Badge
            variant={BadgeVariants.DEFAULT}
            size={ComponentSizes.XS}
            className="font-mono font-medium"
          >
            {run.feature || "-"}
          </Badge>
        ),
      },
      {
        key: "profile_key",
        header: t(AppLocales.Admin.Ai.RunsTable.Profile),
        render: (run) => (
          <span className="font-mono text-xs font-semibold text-primary">
            {run.profile_key || "-"}
          </span>
        ),
      },
      {
        key: "provider",
        header: t(AppLocales.Admin.Ai.RunsTable.Provider),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.PROVIDER,
        render: (run) => (
          <Badge
            variant={BadgeVariants.SECONDARY}
            size={ComponentSizes.XS}
            className="uppercase font-medium"
          >
            {run.provider || "-"}
          </Badge>
        ),
      },
      {
        key: "model",
        header: t(AppLocales.Admin.Ai.RunsTable.Model),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.MODEL,
        render: (run) => (
          <span className="font-mono text-xs text-base-content/80">
            {run.model || "-"}
          </span>
        ),
      },
      {
        key: "status",
        header: t(AppLocales.Admin.Ai.RunsTable.Status),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.STATUS,
        render: (run) => (
          <StatusBadge status={run.status} label={run.status.toUpperCase()} />
        ),
      },
      {
        key: "prompt_tokens",
        header: t(AppLocales.Admin.Ai.RunsTable.InputTokens),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.PROMPT_TOKENS,
        render: (run) => {
          const tokens = resolveAiTokenBreakdown(
            run.prompt_tokens,
            run.cached_tokens,
            run.completion_tokens,
            run.total_tokens,
          );
          if (tokens.prompt == null) {
            return <span className="font-mono text-xs">-</span>;
          }
          return (
            <div className="flex flex-col gap-0.5 font-mono text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-base-content">
                  {tokens.prompt.toLocaleString()}
                </span>
                <Badge
                  variant={
                    tokens.hasCacheHit
                      ? BadgeVariants.SUCCESS
                      : BadgeVariants.SECONDARY
                  }
                  size={ComponentSizes.XS}
                >
                  {tokens.hasCacheHit
                    ? t(AppLocales.Admin.Ai.CacheHit)
                    : t(AppLocales.Admin.Ai.CacheMiss)}
                </Badge>
              </div>
              <span className="text-xs text-base-content/60">
                {t(AppLocales.Admin.Ai.CacheHitShort)}:{" "}
                {tokens.cached.toLocaleString()} ·{" "}
                {t(AppLocales.Admin.Ai.CacheMissShort)}:{" "}
                {(tokens.uncached ?? 0).toLocaleString()}
              </span>
            </div>
          );
        },
      },
      {
        key: "completion_tokens",
        header: t(AppLocales.Admin.Ai.RunsTable.OutputTokens),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.COMPLETION_TOKENS,
        render: (run) => {
          const tokens = resolveAiTokenBreakdown(
            run.prompt_tokens,
            run.cached_tokens,
            run.completion_tokens,
            run.total_tokens,
          );
          return (
            <span className="font-mono text-xs font-semibold text-base-content">
              {tokens.completion != null
                ? tokens.completion.toLocaleString()
                : "-"}
            </span>
          );
        },
      },
      {
        key: "total_tokens",
        header: t(AppLocales.Admin.Ai.RunsTable.Tokens),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.TOTAL_TOKENS,
        render: (run) => {
          const tokens = resolveAiTokenBreakdown(
            run.prompt_tokens,
            run.cached_tokens,
            run.completion_tokens,
            run.total_tokens,
          );
          return (
            <span className="font-mono text-xs font-semibold text-primary">
              {tokens.total != null ? tokens.total.toLocaleString() : "-"}
            </span>
          );
        },
      },
      {
        key: "cost",
        header: t(AppLocales.Admin.Ai.RunsTable.Cost),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.COST,
        render: (run) => (
          <span className="font-mono text-xs font-semibold text-emerald-500">
            {formatAiCost(run.cost)}
          </span>
        ),
      },
      {
        key: "latency_ms",
        header: t(AppLocales.Admin.Ai.RunsTable.Latency),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.LATENCY_MS,
        render: (run) => (
          <span className="font-mono text-xs">
            {run.latency_ms != null ? `${run.latency_ms}ms` : "-"}
          </span>
        ),
      },
      {
        key: "created_at",
        header: t(AppLocales.Admin.Ai.RunsTable.Created),
        sortKey: ADMIN_AI_RUN_SORT_KEYS.CREATED_AT,
        render: (run) =>
          run.created_at ? (
            <DateTime value={run.created_at} format={DateTimeFormats.ADMIN} />
          ) : (
            "-"
          ),
      },
    ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(AppLocales.Admin.Ai.RunsTitle)}
        description={t(AppLocales.Admin.Ai.RunsDescription)}
      />

      <div className="flex flex-col sm:flex-row flex-wrap gap-4 items-center bg-glass-card p-4 rounded-xl border border-glass-border shadow-glass-card backdrop-blur-md">
        <div className="w-full sm:w-64">
          <SearchInput
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onClear={() => setSearchInput("")}
            placeholder={t(AppLocales.Admin.Ai.Filters.SearchRuns)}
            searchableKeys={[
              t(AppLocales.Admin.Ai.RunsTable.Feature),
              t(AppLocales.Admin.Ai.RunsTable.Provider),
              t(AppLocales.Admin.Ai.RunsTable.Model),
              t(AppLocales.Admin.Ai.RunsTable.Profile),
            ]}
          />
        </div>
        <div className="w-full sm:w-48">
          <Dropdown
            value={providerFilter}
            onValueChange={(val) =>
              updateFilters({ provider: val, model: "", page: 1 })
            }
            options={providerFilterOptions}
          />
        </div>
        <div className="w-full sm:w-48">
          <Dropdown
            value={modelFilter}
            onValueChange={(val) => updateFilters({ model: val, page: 1 })}
            options={modelFilterOptions}
            searchable
          />
        </div>
        <div className="w-full sm:w-48">
          <Dropdown
            value={statusFilter}
            onValueChange={(val) => updateFilters({ status: val, page: 1 })}
            options={statusFilterOptions}
          />
        </div>
        <div className="w-full sm:w-48">
          <Dropdown
            value={featureFilter}
            onValueChange={(val) => updateFilters({ feature: val, page: 1 })}
            options={featureFilterOptions}
          />
        </div>
      </div>

      {error ? (
        <AdminState
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : (
        <>
          <AdminTable
            columns={columns}
            records={runs}
            getRowKey={(run) => run.id}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            onRowClick={(run) =>
              navigate(
                AppRoutes.withId(
                  AppRoutes.client.protected.admin.AI_RUN_DETAIL,
                  run.id,
                ),
              )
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
    </div>
  );
};
