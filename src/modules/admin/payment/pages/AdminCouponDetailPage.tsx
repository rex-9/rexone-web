import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import {
  Badge,
  Button,
  ConfirmDialog,
  DateTime,
  DateTimeFormats,
  DetailField,
  DetailGrid,
  DetailHeader,
  DetailSection,
  StatusBadge,
} from "../../../../design";
import {
  BadgeVariants,
  ButtonVariants,
  ComponentSizes,
} from "../../../../design/constants";
import { useLoading } from "../../../../contexts";
import { useDocumentTitle, usePermissions } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import {
  AdminState,
} from "../../components";
import {
  ADMIN_ACTIONS,
  ADMIN_RESOURCES,
  ADMIN_VIEW_MODES,
} from "../../constants";
import {
  COUPON_METADATA_KEYS,
  COUPON_SYNC_STATUS,
} from "../constants";
import PaymentController from "../payment.controller";
import type { ICoupon } from "../../../payment/types";
import { useToast } from "../../../../contexts/ToastContext";
import { AdminRedemptionsTable } from "../components";

const money = (amount: number, currency: string = "usd") =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);

export const AdminCouponDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  useDocumentTitle(t(AppLocales.Admin.Coupons.DetailTitle));
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { isLoading, setLoading } = useLoading();
  const { can } = usePermissions();

  const canReadRoles = can(ADMIN_ACTIONS.READ, ADMIN_RESOURCES.IAM_ROLES);
  const canUpdate = can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.PAYMENT_COUPONS);

  const [coupon, setCoupon] = useState<ICoupon | null>(null);
  const [error, setError] = useState("");
  const [lifecycleTarget, setLifecycleTarget] = useState<
    | typeof ADMIN_ACTIONS.DISCARD
    | typeof ADMIN_ACTIONS.UNDISCARD
    | typeof ADMIN_ACTIONS.DESTROY
    | null
  >(null);

  const loadCouponData = useCallback(async () => {
    if (!id) return;
    setError("");
    setLoading(true);

    const couponRes = await PaymentController.getCoupon(id);

    if (couponRes.success && couponRes.coupon) {
      setCoupon(couponRes.coupon);
    } else {
      setError(couponRes.error || t(AppLocales.Admin.Coupons.Errors.LoadOne));
    }
    setLoading(false);
  }, [id, setLoading]);

  useEffect(() => {
    void loadCouponData();
  }, [loadCouponData]);

  const handleExecuteLifecycleAction = async () => {
    if (!coupon || !lifecycleTarget) return;

    setLoading(true);
    if (lifecycleTarget === ADMIN_ACTIONS.DISCARD) {
      const result = await PaymentController.discardCoupon(coupon.id);
      if (result.success) {
        success(t(AppLocales.Admin.Coupons.Toasts.DiscardSuccess));
        setLifecycleTarget(null);
        void loadCouponData();
      } else {
        toastError(result.error || t(AppLocales.Admin.Coupons.Errors.Discard));
      }
    } else if (lifecycleTarget === ADMIN_ACTIONS.UNDISCARD) {
      const result = await PaymentController.undiscardCoupon(coupon.id);
      if (result.success) {
        success(t(AppLocales.Admin.Coupons.Toasts.RestoreSuccess));
        setLifecycleTarget(null);
        void loadCouponData();
      } else {
        toastError(result.error || t(AppLocales.Admin.Coupons.Errors.Restore));
      }
    } else {
      const result = await PaymentController.destroyCoupon(coupon.id);
      if (result.success) {
        success(t(AppLocales.Admin.Coupons.Toasts.DestroySuccess));
        setLifecycleTarget(null);
        navigate(
          `${AppRoutes.client.protected.admin.COUPONS}?view=${ADMIN_VIEW_MODES.DISCARDED}`,
        );
      } else {
        toastError(result.error || t(AppLocales.Admin.Coupons.Errors.Destroy));
      }
    }
    setLoading(false);
  };

  const listPath = coupon?.discarded_at
    ? `${AppRoutes.client.protected.admin.COUPONS}?view=${ADMIN_VIEW_MODES.DISCARDED}`
    : AppRoutes.client.protected.admin.COUPONS;

  return (
    <div className="space-y-6 pb-12">
      <DetailHeader
        breadcrumbs={[
          {
            label: t(AppLocales.Admin.Common.Detail.Admin),
            to: AppRoutes.client.protected.admin.HOME,
          },
          {
            label: t(AppLocales.Admin.Coupons.Title),
            to: listPath,
          },
          {
            label: coupon?.code || t(AppLocales.Admin.Common.Detail.Details),
          },
        ]}
        title={
          coupon
            ? `${t(AppLocales.Admin.Coupons.DetailTitle)}: ${coupon.code}`
            : t(AppLocales.Admin.Coupons.DetailTitle)
        }
        description={coupon?.title || t(AppLocales.Admin.Coupons.DetailDescription)}
        backTo={listPath}
        icon={iconsLib.tag}
        statusBadge={
          coupon ? (
            coupon.discarded_at ? (
              <Badge variant={BadgeVariants.ERROR} size={ComponentSizes.MD}>
                {t(AppLocales.Admin.Coupons.Tabs.RecycleBin)}
              </Badge>
            ) : coupon.metadata?.[COUPON_METADATA_KEYS.STATUS] ===
              COUPON_SYNC_STATUS.PROCESSING ? (
              <Badge variant={BadgeVariants.WARNING} size={ComponentSizes.MD}>
                {t(AppLocales.Admin.Coupons.Status.Processing)}
              </Badge>
            ) : coupon.metadata?.[COUPON_METADATA_KEYS.STATUS] ===
              COUPON_SYNC_STATUS.FAILED ? (
              <Badge variant={BadgeVariants.ERROR} size={ComponentSizes.MD}>
                {t(AppLocales.Admin.Coupons.Status.Failed)}
              </Badge>
            ) : coupon.exhausted ? (
              <Badge variant={BadgeVariants.WARNING} size={ComponentSizes.MD}>
                {t(AppLocales.Admin.Coupons.Detail.RemainingUsage)}: 0
              </Badge>
            ) : coupon.expired ? (
              <Badge variant={BadgeVariants.WARNING} size={ComponentSizes.MD}>
                {t(AppLocales.Admin.Coupons.Table.Expires)}
              </Badge>
            ) : (
              <Badge variant={BadgeVariants.SUCCESS} size={ComponentSizes.MD}>
                {t(AppLocales.Admin.Coupons.Tabs.Active)}
              </Badge>
            )
          ) : undefined
        }
        entityId={coupon?.id}
        timestamps={
          coupon
            ? {
                createdAt: coupon.created_at,
                updatedAt: coupon.updated_at,
              }
            : undefined
        }
        action={
          coupon?.discarded_at ? (
            can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.PAYMENT_COUPONS) && (
              <div className="flex items-center gap-3">
                <Button
                  variant={ButtonVariants.SECONDARY}
                  size={ComponentSizes.MD}
                  onClick={() => setLifecycleTarget(ADMIN_ACTIONS.UNDISCARD)}
                >
                  <iconsLib.arrowPath className="w-4 h-4 mr-1.5 text-success" />
                  {t(AppLocales.Admin.Common.Actions.Restore)}
                </Button>
                <Button
                  variant={ButtonVariants.SECONDARY}
                  className="text-error border-error/30 hover:bg-error/10"
                  size={ComponentSizes.MD}
                  onClick={() => setLifecycleTarget(ADMIN_ACTIONS.DESTROY)}
                >
                  <iconsLib.trash className="w-4 h-4 mr-1.5" />
                  {t(AppLocales.Admin.Common.Actions.Destroy)}
                </Button>
              </div>
            )
          ) : (
            (canUpdate ||
              can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.PAYMENT_COUPONS)) && (
              <div className="flex items-center gap-3">
                {canUpdate && coupon && (
                  <Button
                    variant={ButtonVariants.SECONDARY}
                    size={ComponentSizes.MD}
                    onClick={() =>
                      navigate(
                        AppRoutes.withId(
                          AppRoutes.client.protected.admin.COUPON_EDIT,
                          coupon.id,
                        ),
                      )
                    }
                  >
                    <iconsLib.pencilSquare className="w-4 h-4 mr-1.5" />
                    {t(AppLocales.Admin.Common.Actions.Edit)}
                  </Button>
                )}
                {can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.PAYMENT_COUPONS) && (
                  <Button
                    variant={ButtonVariants.SECONDARY}
                    className="text-error border-error/30 hover:bg-error/10"
                    size={ComponentSizes.MD}
                    onClick={() => setLifecycleTarget(ADMIN_ACTIONS.DISCARD)}
                  >
                    <iconsLib.trash className="w-4 h-4 mr-1.5" />
                    {t(AppLocales.Admin.Common.Actions.Discard)}
                  </Button>
                )}
              </div>
            )
          )
        }
      />

      {error ? (
        <AdminState
          icon={iconsLib.warning}
          title={t(AppLocales.Admin.Coupons.Errors.LoadOne)}
          message={error}
        />
      ) : coupon ? (
        <div className="space-y-6">
          {coupon.metadata?.[COUPON_METADATA_KEYS.STATUS] ===
            COUPON_SYNC_STATUS.FAILED && (
            <div className="rounded-2xl border border-error/30 bg-error/10 p-5 text-error flex items-start gap-3">
              <iconsLib.warning className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-sm block">
                  {t(AppLocales.Admin.Coupons.Status.SyncFailedTitle)}
                </span>
                <p className="text-xs text-error/90">
                  {String(
                    coupon.metadata?.[COUPON_METADATA_KEYS.SYNC_ERROR] ||
                      t(AppLocales.Admin.Coupons.Status.Failed),
                  )}
                </p>
                <span className="text-xs text-error/70 block mt-1">
                  {t(AppLocales.Admin.Coupons.Status.SyncFailedHelper)}
                </span>
              </div>
            </div>
          )}

          {/* Top Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative overflow-hidden rounded-xl border border-glass-border bg-glass-card p-5 shadow-glass-card backdrop-blur-md transition-all hover:bg-glass-card-hover hover:border-glass-border-hover">
              <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 block mb-1">
                {t(AppLocales.Admin.Coupons.Table.Discount)}
              </span>
              <span className="text-2xl font-black tracking-tight text-primary">
                {coupon.coupon_type === "percentage"
                  ? `${coupon.amount}% ${t(AppLocales.Admin.Coupons.Table.Off)}`
                  : `${money(coupon.amount, coupon.currency || "usd")} ${t(AppLocales.Admin.Coupons.Table.Off)}`}
              </span>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-glass-border bg-glass-card p-5 shadow-glass-card backdrop-blur-md transition-all hover:bg-glass-card-hover hover:border-glass-border-hover">
              <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 block mb-1">
                {t(AppLocales.Admin.Coupons.Detail.TotalRedemptions)}
              </span>
              <span className="text-2xl font-black tracking-tight text-base-content">
                {coupon.used_count}
                <span className="text-sm font-medium text-base-content/50 ml-1.5 font-mono">
                  / {coupon.max_usage === 0 ? "∞" : coupon.max_usage}
                </span>
              </span>
              <div className="w-full bg-glass-card-hover border border-glass-border/40 rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className="bg-primary h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: coupon.max_usage === 0
                      ? "100%"
                      : `${Math.min(100, (coupon.used_count / coupon.max_usage) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-glass-border bg-glass-card p-5 shadow-glass-card backdrop-blur-md transition-all hover:bg-glass-card-hover hover:border-glass-border-hover">
              <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 block mb-1">
                {t(AppLocales.Admin.Coupons.Form.MaxPerUserLabel)}
              </span>
              <span className="text-2xl font-black tracking-tight text-base-content">
                {coupon.max_usage_per_user}
              </span>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-glass-border bg-glass-card p-5 shadow-glass-card backdrop-blur-md transition-all hover:bg-glass-card-hover hover:border-glass-border-hover">
              <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 block mb-1">
                {t(AppLocales.Admin.Products.Table.Status)}
              </span>
              <div className="mt-1">
                {coupon.discarded_at ? (
                  <Badge variant={BadgeVariants.ERROR} size={ComponentSizes.MD}>
                    {t(AppLocales.Admin.Coupons.Tabs.RecycleBin)}
                  </Badge>
                ) : coupon.metadata?.[COUPON_METADATA_KEYS.STATUS] ===
                  COUPON_SYNC_STATUS.PROCESSING ? (
                  <Badge variant={BadgeVariants.WARNING} size={ComponentSizes.MD}>
                    {t(AppLocales.Admin.Coupons.Status.Processing)}
                  </Badge>
                ) : coupon.metadata?.[COUPON_METADATA_KEYS.STATUS] ===
                  COUPON_SYNC_STATUS.FAILED ? (
                  <Badge variant={BadgeVariants.ERROR} size={ComponentSizes.MD}>
                    {t(AppLocales.Admin.Coupons.Status.Failed)}
                  </Badge>
                ) : coupon.exhausted ? (
                  <Badge variant={BadgeVariants.WARNING} size={ComponentSizes.MD}>
                    {t(AppLocales.Admin.Coupons.Detail.RemainingUsage)}: 0
                  </Badge>
                ) : coupon.expired ? (
                  <Badge variant={BadgeVariants.WARNING} size={ComponentSizes.MD}>
                    {t(AppLocales.Admin.Coupons.Table.Expires)}
                  </Badge>
                ) : (
                  <Badge variant={BadgeVariants.SUCCESS} size={ComponentSizes.MD}>
                    {t(AppLocales.Admin.Coupons.Tabs.Active)}
                  </Badge>
                )}
              </div>
              <div className="text-xs text-base-content/50 mt-2 font-mono">
                {coupon.expires_at ? (
                  <DateTime value={coupon.expires_at} format={DateTimeFormats.DATE} />
                ) : (
                  t(AppLocales.Admin.Coupons.Table.Never)
                )}
              </div>
            </div>
          </div>

          {/* Targeting restrictions summary */}
          <DetailSection
            title={t(AppLocales.Admin.Coupons.Detail.TargetingRestrictions)}
            icon={iconsLib.shieldCheck}
          >
            <DetailGrid columns={canReadRoles ? 3 : 2}>
              {canReadRoles && (
                <DetailField
                  label={t(AppLocales.Admin.Coupons.Detail.TargetRoles)}
                  value={
                    coupon.target_role_ids.length > 0 ? (
                      <span className="font-semibold text-primary">
                        {t(AppLocales.Admin.Coupons.Detail.RestrictedCount, { count: coupon.target_role_ids.length })}
                      </span>
                    ) : (
                      <span className="text-base-content/60">{t(AppLocales.Admin.Coupons.Detail.TargetingAllRoles)}</span>
                    )
                  }
                />
              )}
              <DetailField
                label={t(AppLocales.Admin.Coupons.Detail.TargetProducts)}
                value={
                  coupon.target_product_ids.length > 0 ? (
                    <span className="font-semibold text-primary">
                      {t(AppLocales.Admin.Coupons.Detail.RestrictedCount, { count: coupon.target_product_ids.length })}
                    </span>
                  ) : (
                    <span className="text-base-content/60">{t(AppLocales.Admin.Coupons.Detail.TargetingAllProducts)}</span>
                  )
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Coupons.Detail.TargetUsers)}
                value={
                  coupon.target_user_emails && coupon.target_user_emails.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-0.5">
                      {coupon.target_user_emails.map((email) => (
                        <span key={email} className="rounded-md border border-glass-border bg-glass-card px-2 py-0.5 font-mono text-xs text-base-content">
                          {email}
                        </span>
                      ))}
                    </div>
                  ) : coupon.target_user_ids.length > 0 ? (
                    <span className="font-semibold text-primary">
                      {t(AppLocales.Admin.Coupons.Detail.RestrictedCount, { count: coupon.target_user_ids.length })}
                    </span>
                  ) : (
                    <span className="text-base-content/60">{t(AppLocales.Admin.Coupons.Detail.TargetingAllUsers)}</span>
                  )
                }
              />
            </DetailGrid>
          </DetailSection>

          {/* Metadata */}
          {coupon.metadata && Object.keys(coupon.metadata).length > 0 && (
            <DetailSection
              title={t(AppLocales.Admin.Common.Detail.Metadata)}
              icon={iconsLib.cube}
            >
              <DetailGrid columns={2}>
                <DetailField
                  label={t(AppLocales.Admin.Coupons.Detail.SyncStatus)}
                  value={
                    coupon.metadata[COUPON_METADATA_KEYS.STATUS] ? (
                      <StatusBadge
                        status={coupon.metadata[COUPON_METADATA_KEYS.STATUS]}
                      />
                    ) : (
                      "-"
                    )
                  }
                />
                <DetailField
                  label={t(AppLocales.Admin.Coupons.Detail.SyncedAt)}
                  value={
                    coupon.metadata[COUPON_METADATA_KEYS.SYNCED_AT] ? (
                      <DateTime
                        value={coupon.metadata[COUPON_METADATA_KEYS.SYNCED_AT]}
                        format={DateTimeFormats.ADMIN}
                      />
                    ) : (
                      "-"
                    )
                  }
                />
                {coupon.metadata[COUPON_METADATA_KEYS.FAILED_AT] && (
                  <DetailField
                    label={t(AppLocales.Admin.Coupons.Detail.FailedAt)}
                    value={
                      <DateTime
                        value={coupon.metadata[COUPON_METADATA_KEYS.FAILED_AT]}
                        format={DateTimeFormats.ADMIN}
                      />
                    }
                  />
                )}
                {coupon.metadata[COUPON_METADATA_KEYS.SYNC_ERROR] && (
                  <DetailField
                    label={t(AppLocales.Admin.Coupons.Detail.SyncError)}
                    value={
                      <span className="font-mono text-xs text-error">
                        {coupon.metadata[COUPON_METADATA_KEYS.SYNC_ERROR]}
                      </span>
                    }
                  />
                )}
              </DetailGrid>
            </DetailSection>
          )}

          {/* Redemptions Table */}
          <DetailSection
            title={`${t(AppLocales.Admin.Coupons.Detail.RedemptionHistory)} (${coupon.used_count})`}
            icon={iconsLib.banknotes}
            contentClassName="p-0 sm:p-0"
          >
            <div className="p-4 sm:p-6">
              <AdminRedemptionsTable couponId={coupon.id} hideCouponColumn />
            </div>
          </DetailSection>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(lifecycleTarget)}
        onClose={() => setLifecycleTarget(null)}
        onConfirm={() => void handleExecuteLifecycleAction()}
        title={
          lifecycleTarget === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Confirm.DiscardTitle)
            : lifecycleTarget === ADMIN_ACTIONS.UNDISCARD
              ? t(AppLocales.Admin.Common.Confirm.RestoreTitle)
              : t(AppLocales.Admin.Common.Confirm.DestroyTitle)
        }
        message={
          lifecycleTarget === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Confirm.DiscardMessage)
            : lifecycleTarget === ADMIN_ACTIONS.UNDISCARD
              ? t(AppLocales.Admin.Common.Confirm.RestoreMessage)
              : t(AppLocales.Admin.Common.Confirm.DestroyMessage)
        }
        confirmLabel={
          lifecycleTarget === ADMIN_ACTIONS.DISCARD
            ? t(AppLocales.Admin.Common.Actions.Discard)
            : lifecycleTarget === ADMIN_ACTIONS.UNDISCARD
              ? t(AppLocales.Admin.Common.Actions.Restore)
              : t(AppLocales.Admin.Common.Actions.Destroy)
        }
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        isDestructive={
          lifecycleTarget === ADMIN_ACTIONS.DISCARD ||
          lifecycleTarget === ADMIN_ACTIONS.DESTROY
        }
        isLoading={isLoading}
      />
    </div>
  );
};
export default AdminCouponDetailPage;

