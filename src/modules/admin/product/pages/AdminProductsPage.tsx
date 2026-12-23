// src/modules/admin/products/pages/AdminProductsPage.tsx

import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import {
  useDocumentTitle,
  usePermissions,
  useSort,
  SORT_ORDERS,
} from "../../../../hooks";
import type { IApiPagination } from "../../../../models";
import { iconsLib } from "../../../../assets";
import {
  Badge,
  BadgeVariants,
  Button,
  ComponentSizes,
  DateTime,
  DateTimeFormats,
  SearchInput,
  StatusBadge,
} from "../../../../design";
import type { IAdminProduct } from "../types";
import ProductController from "../product.controller";
import { resolveProductProviders } from "../productForm.utils";
import {
  PAYMENT_PROVIDERS,
  type TPaymentProvider,
} from "../../../payment/constants";
import {
  AdminPagination,
  AdminState,
  AdminTableActions,
  AdminTable,
  ConfirmDialog,
  PageHeader,
  Tabs,
  type IAdminTableColumn,
} from "../../components";
import {
  ADMIN_ACTIONS,
  ADMIN_PAGE_SIZE,
  ADMIN_RESOURCES,
  ADMIN_VIEW_MODES,
  type TAdminViewMode,
} from "../../constants";
import {
  ADMIN_PRODUCT_SORT_KEYS,
  ADMIN_PRODUCT_TABLE_KEYS,
} from "../constants";
import { t, AppLocales } from "../../../../locales";
import { formatMoney } from "../../../../helpers";

const PROVIDER_BADGE_VARIANT: Record<
  TPaymentProvider,
  (typeof BadgeVariants)[keyof typeof BadgeVariants]
> = {
  [PAYMENT_PROVIDERS.STRIPE]: BadgeVariants.PRIMARY,
  [PAYMENT_PROVIDERS.GOOGLE_PLAY]: BadgeVariants.SUCCESS,
  [PAYMENT_PROVIDERS.APP_STORE]: BadgeVariants.INFO,
};

const getProviderLabel = (provider: TPaymentProvider): string => {
  switch (provider) {
    case PAYMENT_PROVIDERS.STRIPE:
      return t(AppLocales.Admin.Products.Providers.Stripe);
    case PAYMENT_PROVIDERS.GOOGLE_PLAY:
      return t(AppLocales.Admin.Products.Providers.GooglePlay);
    case PAYMENT_PROVIDERS.APP_STORE:
      return t(AppLocales.Admin.Products.Providers.AppStore);
  }
};

const formatPrice = (amount: number, currency: string, freeLabel = "Free"): string => {
  if (amount === 0) return freeLabel;
  return formatMoney(amount, currency);
};

type ProductLifecycleAction =
  | typeof ADMIN_ACTIONS.DISCARD
  | typeof ADMIN_ACTIONS.UNDISCARD;

interface IAdminProductsPageProps {
  view?: TAdminViewMode;
}

export const AdminProductsPage: React.FC<IAdminProductsPageProps> = ({
  view = ADMIN_VIEW_MODES.ACTIVE,
}) => {
  useDocumentTitle(
    view === ADMIN_VIEW_MODES.ACTIVE
      ? `${t(AppLocales.Admin.Products.Title)} | Admin`
      : `${t(AppLocales.Admin.Products.RecycleTitle)} | Admin`,
  );

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);
  const searchQuery = searchParams.get("search") || "";
  const [searchInput, setSearchInput] = useState(searchQuery);

  const { sortBy, sortOrder, handleSort } = useSort({
    defaultSortBy:
      view === ADMIN_VIEW_MODES.ACTIVE
        ? ADMIN_PRODUCT_SORT_KEYS.CREATED_AT
        : ADMIN_PRODUCT_SORT_KEYS.DISCARDED_AT,
    defaultSortOrder: SORT_ORDERS.DESC,
  });

  const { isLoading, setLoading } = useLoading();
  const toast = useToast();
  const { can, isLoading: permissionsLoading } = usePermissions();

  const [products, setProducts] = useState<IAdminProduct[]>([]);
  const [pagination, setPagination] = useState<IApiPagination | null>(null);
  const [error, setError] = useState("");
  const [lifecycleTarget, setLifecycleTarget] = useState<{
    product: IAdminProduct;
    action: ProductLifecycleAction;
  } | null>(null);

  const updateFilters = useCallback(
    (updates: { page?: number; search?: string }) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (updates.page !== undefined) {
            if (updates.page > 1) next.set("page", updates.page.toString());
            else next.delete("page");
          }
          if (updates.search !== undefined) {
            if (updates.search.trim())
              next.set("search", updates.search.trim());
            else next.delete("search");
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // Keep local search input in sync if URL search param changes externally
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setSearchInput(searchQuery), 0);
    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  // Debounce search input by 300ms before updating URL and querying API
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== searchQuery) {
        updateFilters({ search: searchInput.trim(), page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, searchQuery, updateFilters]);

  const loadProducts = useCallback(async () => {
    if (!can(ADMIN_ACTIONS.READ, ADMIN_RESOURCES.PAYMENT_PRODUCTS)) return;

    setLoading(true);
    setError("");

    const result =
      view === ADMIN_VIEW_MODES.ACTIVE
        ? await ProductController.getProducts({
            page,
            limit: ADMIN_PAGE_SIZE,
            search: searchQuery.trim() || undefined,
            sort_by: sortBy,
            sort_order: sortOrder,
          })
        : await ProductController.getDiscardedProducts({
            page,
            limit: ADMIN_PAGE_SIZE,
            search: searchQuery.trim() || undefined,
            sort_by: sortBy,
            sort_order: sortOrder,
          });

    if (result.success) {
      setProducts(result.products);
      setPagination(result.pagination);
    } else {
      setError(result.error || t(AppLocales.Admin.Products.Errors.LoadList));
    }
    setLoading(false);
  }, [can, page, searchQuery, setLoading, sortBy, sortOrder, view]);

  useEffect(() => {
    if (permissionsLoading) return;

    const timeoutId = window.setTimeout(() => {
      void loadProducts();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadProducts, permissionsLoading]);

  const columns: IAdminTableColumn<IAdminProduct>[] = [
      {
        key: ADMIN_PRODUCT_TABLE_KEYS.IDENTITY,
        header: t(AppLocales.Admin.Products.Table.Product),
        sortKey: ADMIN_PRODUCT_SORT_KEYS.NAME,
        render: (product) => (
          <div>
            <div className="font-semibold text-base-content">
              {product.name}
            </div>
            <div className="text-caption font-mono text-base-content opacity-60">
              {product.code}
            </div>
          </div>
        ),
      },
      {
        key: ADMIN_PRODUCT_TABLE_KEYS.PRICE,
        header: t(AppLocales.Admin.Products.Table.Price),
        sortKey: ADMIN_PRODUCT_SORT_KEYS.UNIT_AMOUNT,
        render: (product) => (
          <div className="font-medium text-base-content">
            {formatPrice(product.unit_amount, product.currency, "Free")}
          </div>
        ),
      },
      {
        key: ADMIN_PRODUCT_TABLE_KEYS.INTERVAL,
        header: t(AppLocales.Admin.Products.Table.Interval),
        sortKey: ADMIN_PRODUCT_SORT_KEYS.INTERVAL,
        render: (product) => (
          <span className="text-body-m capitalize text-base-content">
            {product.interval || "One-time"}
          </span>
        ),
      },
      {
        key: ADMIN_PRODUCT_TABLE_KEYS.CHANNELS,
        header: t(AppLocales.Admin.Products.Table.Channels),
        render: (product) => {
          const providers = resolveProductProviders(product);
          return (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1">
                {providers.length > 0 ? (
                  providers.map((provider) => (
                    <Badge
                      key={provider}
                      variant={PROVIDER_BADGE_VARIANT[provider]}
                      size={ComponentSizes.XS}
                    >
                      {getProviderLabel(provider)}
                    </Badge>
                  ))
                ) : (
                  <Badge
                    variant={BadgeVariants.DEFAULT}
                    size={ComponentSizes.XS}
                  >
                    {t(AppLocales.Admin.Products.Providers.Free)}
                  </Badge>
                )}
              </div>
              {(product.google_play_product_id ||
                product.app_store_product_id) && (
                <div className="space-y-0.5 text-xs font-mono text-base-content/60">
                  {product.google_play_product_id && (
                    <div className="truncate max-w-45">
                      {product.google_play_product_id}
                    </div>
                  )}
                  {product.app_store_product_id &&
                    product.app_store_product_id !==
                      product.google_play_product_id && (
                      <div className="truncate max-w-45">
                        {product.app_store_product_id}
                      </div>
                    )}
                </div>
              )}
            </div>
          );
        },
      },
      {
        key: ADMIN_PRODUCT_TABLE_KEYS.STATUS,
        header: t(AppLocales.Admin.Products.Table.Status),
        render: (product) => (
          <StatusBadge
            status={
              product.discarded_at
                ? "discarded"
                : product.active
                  ? "active"
                  : "inactive"
            }
          />
        ),
      },
      {
        key: ADMIN_PRODUCT_TABLE_KEYS.LIFECYCLE_DATE,
        header:
          view === ADMIN_VIEW_MODES.ACTIVE
            ? t(AppLocales.Admin.Common.Table.CreatedAt)
            : t(AppLocales.Admin.Common.Table.DiscardedAt),
        sortKey:
          view === ADMIN_VIEW_MODES.ACTIVE
            ? ADMIN_PRODUCT_SORT_KEYS.CREATED_AT
            : ADMIN_PRODUCT_SORT_KEYS.DISCARDED_AT,
        className: "text-center",
        render: (product) => (
          <DateTime
            value={
              view === ADMIN_VIEW_MODES.ACTIVE
                ? product.created_at
                : product.discarded_at
            }
            format={DateTimeFormats.ADMIN}
          />
        ),
      },
      {
        key: ADMIN_PRODUCT_TABLE_KEYS.ACTIONS,
        header: t(AppLocales.Admin.Common.Table.Actions),
        className: "text-right",
        render: (product) => (
          <AdminTableActions
            resource={ADMIN_RESOURCES.PAYMENT_PRODUCTS}
            actions={
              view === ADMIN_VIEW_MODES.ACTIVE
                ? [
                    {
                      type: ADMIN_ACTIONS.EDIT,
                      onClick: () =>
                        navigate(
                          AppRoutes.withId(
                            AppRoutes.client.protected.admin.PRODUCT_EDIT,
                            product.id,
                          ),
                        ),
                    },
                    {
                      type: ADMIN_ACTIONS.DISCARD,
                      onClick: () =>
                        setLifecycleTarget({
                          product,
                          action: ADMIN_ACTIONS.DISCARD,
                        }),
                    },
                  ]
                : [
                    {
                      type: ADMIN_ACTIONS.UNDISCARD,
                      onClick: () =>
                        setLifecycleTarget({
                          product,
                          action: ADMIN_ACTIONS.UNDISCARD,
                        }),
                    },
                  ]
            }
          />
        ),
      },
    ];

  const handleLifecycleAction = async () => {
    if (
      !lifecycleTarget ||
      !can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.PAYMENT_PRODUCTS)
    )
      return;

    const result =
      lifecycleTarget.action === ADMIN_ACTIONS.DISCARD
        ? await ProductController.discardProduct(lifecycleTarget.product.id)
        : await ProductController.undiscardProduct(lifecycleTarget.product.id);

    setLoading(false);

    if (result.success) {
      toast.success(result.message || t(AppLocales.Admin.Products.Toasts.UpdateSuccess));
      setLifecycleTarget(null);
      void loadProducts();
    } else {
      toast.error(result.error || t(AppLocales.Admin.Products.Errors.Update));
    }
  };

  const canCreate = can(ADMIN_ACTIONS.CREATE, ADMIN_RESOURCES.PAYMENT_PRODUCTS);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          view === ADMIN_VIEW_MODES.ACTIVE
            ? t(AppLocales.Admin.Products.Title)
            : t(AppLocales.Admin.Products.RecycleTitle)
        }
        description={
          view === ADMIN_VIEW_MODES.ACTIVE
            ? t(AppLocales.Admin.Products.Description)
            : t(AppLocales.Admin.Products.RecycleDescription)
        }
        action={
          view === ADMIN_VIEW_MODES.ACTIVE && canCreate ? (
            <Button
              onClick={() =>
                navigate(AppRoutes.client.protected.admin.PRODUCT_CREATE)
              }
            >
              <iconsLib.plus className="mr-2 h-4 w-4" />
              {t(AppLocales.Admin.Products.Form.CreateProduct)}
            </Button>
          ) : null
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.PAYMENT_PRODUCTS) ? (
            <Tabs
              value={view}
              onChange={(tab) => {
                navigate(
                  tab === ADMIN_VIEW_MODES.ACTIVE
                    ? AppRoutes.client.protected.admin.PRODUCTS
                    : AppRoutes.client.protected.admin.PRODUCTS_RECYCLE_BIN,
                );
                updateFilters({ page: 1 });
              }}
              items={[
                {
                  value: ADMIN_VIEW_MODES.ACTIVE,
                  label: t(AppLocales.Admin.Products.Tabs.ActiveProducts),
                  icon: iconsLib.sparkles,
                  count:
                    view === ADMIN_VIEW_MODES.ACTIVE
                      ? pagination?.total_count
                      : undefined,
                },
                {
                  value: ADMIN_VIEW_MODES.DISCARDED,
                  label: t(AppLocales.Admin.Products.Tabs.RecycleBin),
                  icon: iconsLib.trash,
                  count:
                    view === ADMIN_VIEW_MODES.DISCARDED
                      ? pagination?.total_count
                      : undefined,
                },
              ]}
            />
          ) : (
            <div />
          )}
          <div className="w-full sm:w-72">
            <SearchInput
              placeholder={t(AppLocales.Admin.Products.SearchPlaceholder)}
              searchableKeys={[
                t(AppLocales.Admin.Products.Table.Product),
                t(AppLocales.Admin.Products.Table.Code),
              ]}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onClear={() => setSearchInput("")}
            />
          </div>
        </div>
      </PageHeader>

      {/* Table & States */}
      {error ? (
        <AdminState
          icon={iconsLib.warning}
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : !isLoading && products.length === 0 ? (
        <AdminState
          icon={
            view === ADMIN_VIEW_MODES.ACTIVE
              ? iconsLib.cube
              : iconsLib.inboxStack
          }
          title={t(AppLocales.Admin.Common.State.EmptyTitle)}
          message={t(AppLocales.Admin.Common.State.EmptyDesc)}
        />
      ) : (
        <>
          <AdminTable<IAdminProduct>
            records={products}
            columns={columns}
            getRowKey={(record) => record.id}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            onRowClick={(record) => navigate(AppRoutes.withId(AppRoutes.client.protected.admin.PRODUCT_DETAIL, record.id))}
          />
          <AdminPagination
            pagination={pagination}
            onPageChange={(nextPage) => updateFilters({ page: nextPage })}
          />
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(lifecycleTarget)}
        title={
          lifecycleTarget?.action === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Confirm.DiscardTitle)
            : t(AppLocales.Admin.Common.Confirm.RestoreTitle)
        }
        message={
          lifecycleTarget?.action === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Confirm.DiscardMessage)
            : t(AppLocales.Admin.Common.Confirm.RestoreMessage)
        }
        confirmLabel={
          lifecycleTarget?.action === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Actions.Discard)
            : t(AppLocales.Admin.Common.Actions.Restore)
        }
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        isDestructive={lifecycleTarget?.action === ADMIN_ACTIONS.DISCARD}
        isLoading={isLoading}
        onClose={() => !isLoading && setLifecycleTarget(null)}
        onConfirm={handleLifecycleAction}
      />
    </div>
  );
};
