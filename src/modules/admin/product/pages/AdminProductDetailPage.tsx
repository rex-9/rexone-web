import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import {
  Button,
  DateTime,
  DateTimeFormats,
  DetailField,
  DetailGrid,
  DetailHeader,
  DetailSection,
  Image,
  StatusBadge,
  Badge,
  BadgeVariants,
  ButtonVariants,
  ComponentSizes,
} from "../../../../design";
import { AdminState, ConfirmDialog } from "../../components";
import { ADMIN_ACTIONS, ADMIN_RESOURCES } from "../../constants";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import { usePermissions } from "../../../../hooks";
import { useAdminDetail } from "../../hooks/useAdminDetail";
import { AppLocales, t } from "../../../../locales";
import { formatMoney } from "../../../../helpers";
import ProductController from "../product.controller";
import { resolveProductProviders } from "../productForm.utils";
import {
  PAYMENT_PROVIDERS,
  type TPaymentProvider,
} from "../../../payment/constants";
import AccessController from "../../access/access.controller";
import type { IAdminAccess } from "../../access/types";
import type { IAdminProduct } from "../types";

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

const loadProduct = async (id: string) => {
  const result = await ProductController.getProduct(id);
  return { ...result, record: result.product };
};
export const AdminProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isLoading, setLoading } = useLoading();
  const toast = useToast();
  const { can } = usePermissions();
  const { record: product, error, reload } = useAdminDetail<IAdminProduct>(
    id,
    loadProduct,
  );
  const [accesses, setAccesses] = useState<IAdminAccess[]>([]);
  const [loadingAccesses, setLoadingAccesses] = useState(false);
  const [lifecycleAction, setLifecycleAction] = useState<
    typeof ADMIN_ACTIONS.DISCARD | typeof ADMIN_ACTIONS.UNDISCARD | null
  >(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    const fetchAccesses = async () => {
      setLoadingAccesses(true);
      const res = await AccessController.getAccesses({ product_id: id, limit: 50 });
      if (active && res.success) {
        setAccesses(res.accesses);
      }
      if (active) setLoadingAccesses(false);
    };
    void fetchAccesses();
    return () => {
      active = false;
    };
  }, [id]);

  const isDiscarded = Boolean(product?.discarded_at);
  const listPath = isDiscarded
    ? AppRoutes.client.protected.admin.PRODUCTS_RECYCLE_BIN
    : AppRoutes.client.protected.admin.PRODUCTS;
  const listLabel = isDiscarded
    ? t(AppLocales.Admin.Products.Tabs.RecycleBin)
    : t(AppLocales.Admin.Products.Title);
  const statusKey = isDiscarded
    ? "discarded"
    : product?.active
      ? "active"
      : "inactive";
  const canUpdate = can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.PAYMENT_PRODUCTS);
  const canDelete = can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.PAYMENT_PRODUCTS);

  const handleLifecycleConfirm = async () => {
    if (!product || !lifecycleAction || !canDelete) return;

    setLoading(true);
    const result =
      lifecycleAction === ADMIN_ACTIONS.DISCARD
        ? await ProductController.discardProduct(product.id)
        : await ProductController.undiscardProduct(product.id);
    setLoading(false);

    if (result.success) {
      toast.success(
        result.message || t(AppLocales.Admin.Products.Toasts.UpdateSuccess),
      );
      setLifecycleAction(null);
      reload();
    } else {
      toast.error(result.error || t(AppLocales.Admin.Products.Errors.Update));
    }
  };

  return (
    <div className="space-y-6">
      <DetailHeader
        breadcrumbs={[
          {
            label: t(AppLocales.Admin.Common.Detail.Admin),
            to: AppRoutes.client.protected.admin.HOME,
          },
          { label: listLabel, to: listPath },
          { label: product?.name || t(AppLocales.Admin.Common.Detail.Details) },
        ]}
        title={product?.name || t(AppLocales.Admin.Products.Detail.Title)}
        description={product?.description || t(AppLocales.Admin.Products.Detail.Description)}
        backTo={listPath}
        icon={iconsLib.cube}
        statusBadge={
          product ? <StatusBadge status={statusKey} /> : undefined
        }
        action={
          product && (
            isDiscarded
              ? canDelete && (
                  <Button
                    variant={ButtonVariants.SECONDARY}
                    size={ComponentSizes.MD}
                    onClick={() => setLifecycleAction(ADMIN_ACTIONS.UNDISCARD)}
                  >
                    <iconsLib.arrowPath className="w-4 h-4 mr-1.5 text-success" />
                    {t(AppLocales.Admin.Common.Actions.Restore)}
                  </Button>
                )
              : (canUpdate || canDelete) && (
                  <div className="flex items-center gap-3">
                    {canUpdate && (
                      <Button
                        variant={ButtonVariants.SECONDARY}
                        size={ComponentSizes.MD}
                        onClick={() =>
                          navigate(
                            AppRoutes.withId(
                              AppRoutes.client.protected.admin.PRODUCT_EDIT,
                              product.id,
                            ),
                          )
                        }
                      >
                        <iconsLib.pencilSquare className="w-4 h-4 mr-1.5" />
                        {t(AppLocales.Admin.Common.Actions.Edit)}
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        variant={ButtonVariants.SECONDARY}
                        className="text-error border-error/30 hover:bg-error/10"
                        size={ComponentSizes.MD}
                        onClick={() => setLifecycleAction(ADMIN_ACTIONS.DISCARD)}
                      >
                        <iconsLib.trash className="w-4 h-4 mr-1.5" />
                        {t(AppLocales.Admin.Common.Actions.Discard)}
                      </Button>
                    )}
                  </div>
                )
          )
        }
        entityId={product?.id}
      />
      {error ? (
        <AdminState
          title={t(AppLocales.Admin.Products.Errors.LoadOne)}
          message={error}
        />
      ) : product ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <DetailSection
            title={t(AppLocales.Admin.Products.Detail.Product)}
            icon={iconsLib.photo}
            accent
          >
            {product.thumbnail_url && (
              <div className="overflow-hidden rounded-xl border border-base-200 bg-base-200/50 p-2 shadow-inner mb-4">
                <Image
                  src={product.thumbnail_url}
                  alt={product.name}
                  className="aspect-video w-full rounded-lg object-cover"
                />
              </div>
            )}
            <h2 className="text-xl font-bold tracking-tight text-base-content">{product.name}</h2>
            <p className="mt-1.5 text-xs text-base-content/70">{product.description}</p>
          </DetailSection>
          <DetailSection
            title={t(AppLocales.Admin.Products.Detail.Pricing)}
            icon={iconsLib.cube}
            className="lg:col-span-2"
          >
            <DetailGrid>
              <DetailField
                label={t(AppLocales.Admin.Products.Table.Code)}
                value={product.code}
                copyable
                mono
              />
              <DetailField
                label={t(AppLocales.Admin.Products.Table.Price)}
                value={
                  product.free || product.unit_amount === 0
                    ? t(AppLocales.Admin.Products.Providers.Free)
                    : formatMoney(product.unit_amount, product.currency)
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Products.Detail.BillingInterval)}
                value={product.period_label || product.interval}
              />
              <DetailField
                label={t(AppLocales.Admin.Products.Detail.Recurring)}
                value={
                  <StatusBadge
                    status={product.recurring ? "recurring" : "one-time"}
                  />
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Products.Detail.Availability)}
                value={<StatusBadge status={statusKey} />}
              />
              <DetailField
                label={t(AppLocales.Admin.Products.Detail.Channels)}
                value={
                  <div className="flex flex-wrap items-center gap-1.5">
                    {resolveProductProviders(product).length > 0 ? (
                      resolveProductProviders(product).map((provider) => (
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
                }
              />
              {!product.free && !product.recurring && (
                <DetailField
                  label={t(AppLocales.Admin.Products.Detail.PurchaseType)}
                  value={
                    <Badge
                      variant={
                        product.consumable
                          ? BadgeVariants.WARNING
                          : BadgeVariants.SECONDARY
                      }
                      size={ComponentSizes.XS}
                    >
                      {product.consumable
                        ? t(AppLocales.Admin.Products.Detail.Consumable)
                        : t(AppLocales.Admin.Products.Detail.NonConsumable)}
                    </Badge>
                  }
                />
              )}
              {product.stripe_product_id && (
                <DetailField
                  label={t(AppLocales.Admin.Products.Detail.StripeProductId)}
                  value={product.stripe_product_id}
                  copyable
                  mono
                />
              )}
              {product.stripe_price_id && (
                <DetailField
                  label={t(AppLocales.Admin.Products.Detail.StripePriceId)}
                  value={product.stripe_price_id}
                  copyable
                  mono
                />
              )}
              {product.google_play_product_id && (
                <DetailField
                  label={t(
                    AppLocales.Admin.Products.Detail.GooglePlayProductId,
                  )}
                  value={product.google_play_product_id}
                  copyable
                  mono
                />
              )}
              {product.app_store_product_id && (
                <DetailField
                  label={t(AppLocales.Admin.Products.Detail.AppStoreProductId)}
                  value={product.app_store_product_id}
                  copyable
                  mono
                />
              )}
              <DetailField
                label={t(AppLocales.Admin.Common.Detail.Created)}
                value={
                  <DateTime
                    value={product.created_at}
                    format={DateTimeFormats.ADMIN}
                  />
                }
              />
              {product.discarded_at && (
                <DetailField
                  label={t(AppLocales.Admin.Common.Table.DiscardedAt)}
                  value={
                    <DateTime
                      value={product.discarded_at}
                      format={DateTimeFormats.ADMIN}
                    />
                  }
                />
              )}
            </DetailGrid>
          </DetailSection>

          {/* Users with Access */}
          <DetailSection
            title="Users with Access"
            icon={iconsLib.userGroup}
            className="lg:col-span-3"
          >
            {loadingAccesses ? (
              <div className="py-6 text-center text-sm text-base-content/60">
                Loading access entitlements...
              </div>
            ) : accesses.length === 0 ? (
              <div className="py-6 text-center text-sm text-base-content/60">
                No users hold access to this product yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra table-sm w-full">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th className="text-center">Status</th>
                      <th className="text-center">Granted</th>
                      <th className="text-center">Expires</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accesses.map((access) => (
                      <tr
                        key={access.id}
                        className="hover cursor-pointer"
                        onClick={() =>
                          access.user_id &&
                          navigate(
                            AppRoutes.withId(
                              AppRoutes.client.protected.admin.USER_DETAIL,
                              access.user_id,
                            ),
                          )
                        }
                      >
                        <td>
                          <div className="font-semibold text-base-content">
                            {access.user_name || access.username || "-"}
                          </div>
                          {access.username && (
                            <div className="text-xs text-base-content/50">
                              @{access.username}
                            </div>
                          )}
                        </td>
                        <td className="text-xs font-mono">{access.user_email || "-"}</td>
                        <td className="text-center">
                          <StatusBadge status={access.status} />
                        </td>
                        <td className="text-center text-xs">
                          {access.granted_at ? (
                            <DateTime
                              value={access.granted_at}
                              format={DateTimeFormats.ADMIN}
                            />
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="text-center text-xs">
                          {access.expires_at ? (
                            <DateTime
                              value={access.expires_at}
                              format={DateTimeFormats.ADMIN}
                            />
                          ) : (
                            <Badge
                              variant={BadgeVariants.SECONDARY}
                              size={ComponentSizes.XS}
                              className="font-semibold"
                            >
                              Lifetime
                            </Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DetailSection>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(lifecycleAction)}
        title={
          lifecycleAction === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Confirm.DiscardTitle)
            : t(AppLocales.Admin.Common.Confirm.RestoreTitle)
        }
        message={
          lifecycleAction === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Confirm.DiscardMessage)
            : t(AppLocales.Admin.Common.Confirm.RestoreMessage)
        }
        confirmLabel={
          lifecycleAction === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Actions.Discard)
            : t(AppLocales.Admin.Common.Actions.Restore)
        }
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        isDestructive={lifecycleAction === ADMIN_ACTIONS.DISCARD}
        isLoading={isLoading}
        onClose={() => !isLoading && setLifecycleAction(null)}
        onConfirm={handleLifecycleConfirm}
      />
    </div>
  );
};
