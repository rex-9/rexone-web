import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useLoading } from "../../../contexts/LoadingContext";
import { useToast } from "../../../contexts/ToastContext";
import { Badge, Button, DateTime, DateTimeFormats, ErrorState } from "../../../design/components";
import { ConfirmDialog } from "../../../design/components/overlay";
import {
  ButtonVariants,
  BadgeVariants,
  ComponentSizes,
} from "../../../design/constants";
import { DialogParams } from "../../auth";
import {
  CHECKOUT_QUERY_PARAMS,
  PAYMENT_PROVIDERS,
  WEB_PAYMENT_PROVIDER_FILTER,
} from "../constants";
import {
  getCurrentAccountSubscription,
  isExternalCatalogSubscription,
  isLiveSubscription,
  isScheduledForCancellation,
  isStoreManagedSubscription,
  isStripeSubscription,
  isSubscribedOnAnotherProduct,
} from "../helpers/subscriptionProvider.helper";
import { formatMoney } from "../../../helpers";
import { IAccess, IProduct, ISubscription, IPurchase } from "..";
import { PaymentController } from "..";
import { CheckoutDialog } from "../components";
import { AnalyticsService } from "../../../services";
import { t, AppLocales } from "../../../locales";
import { useAccess } from "../../../hooks";

const CHECKOUT_QUERY_KEYS = [
  DialogParams.DIALOG,
  CHECKOUT_QUERY_PARAMS.PRODUCT_ID,
  CHECKOUT_QUERY_PARAMS.COUPON,
] as const;

export const PaymentPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { hasAccess: hasEntitlementAccess, refresh: refreshAccesses } = useAccess();
  const { setLoading } = useLoading();
  const { success, error } = useToast();
  const [products, setProducts] = useState<IProduct[]>([]);
  const [subscriptions, setSubscriptions] = useState<ISubscription[]>([]);
  const [purchases, setPurchases] = useState<IPurchase[]>([]);
  const [accesses, setAccesses] = useState<IAccess[]>([]);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const viewedProductIds = useRef(new Set<string>());
  const submittingCheckoutRef = useRef(false);

  const currentAccountSubscription = getCurrentAccountSubscription(subscriptions);
  const showExternalSubscriptionBanner = isExternalCatalogSubscription(
    currentAccountSubscription,
    products,
  );

  const isCheckoutOpen =
    searchParams.get(DialogParams.DIALOG) === DialogParams.CHECKOUT;
  const checkoutProductId = searchParams.get(CHECKOUT_QUERY_PARAMS.PRODUCT_ID);
  const matchedCheckoutProduct =
    isCheckoutOpen && checkoutProductId
      ? products.find((p) => p.id === checkoutProductId) ?? null
      : null;
  const checkoutProduct =
    matchedCheckoutProduct &&
    !isSubscribedOnAnotherProduct(matchedCheckoutProduct, subscriptions)
      ? matchedCheckoutProduct
      : null;

  const openCheckoutDialog = (product: IProduct) => {
    if (isSubscribedOnAnotherProduct(product, subscriptions)) return;
    const params = new URLSearchParams(searchParams);
    params.set(DialogParams.DIALOG, DialogParams.CHECKOUT);
    params.set(CHECKOUT_QUERY_PARAMS.PRODUCT_ID, product.id);
    setSearchParams(params, { replace: true });
  };

  const closeCheckoutDialog = () => {
    const params = new URLSearchParams(searchParams);
    CHECKOUT_QUERY_KEYS.forEach((key) => params.delete(key));
    setSearchParams(params, { replace: true });
  };

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const [productsResult, subscriptionsResult, purchasesResult, accessesResult] =
      await Promise.all([
        PaymentController.getProducts({
          provider: WEB_PAYMENT_PROVIDER_FILTER,
        }),
        PaymentController.getSubscriptions(),
        PaymentController.getPurchases(),
        PaymentController.getActiveAccesses(),
      ]);

    if (productsResult.success && productsResult.products) {
      setProducts(productsResult.products);
      productsResult.products.forEach((product) => {
        if (viewedProductIds.current.has(product.id)) return;
        viewedProductIds.current.add(product.id);
        void AnalyticsService.logViewProduct(product.id, product.name);
      });
    } else if (!productsResult.success) {
      setLoadError(
        productsResult.error || t(AppLocales.Common.Network.ConnectionError),
      );
    }

    if (subscriptionsResult.success && subscriptionsResult.subscriptions) {
      setSubscriptions(subscriptionsResult.subscriptions);
    }

    if (purchasesResult.success && purchasesResult.purchases) {
      setPurchases(purchasesResult.purchases);
    }

    if (accessesResult.success && accessesResult.accesses) {
      setAccesses(accessesResult.accesses);
    }

    setLoading(false);
  }, [setLoading]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchData]);

  const handleCheckout = async (productId: string) => {
    if (submittingCheckoutRef.current) return;
    submittingCheckoutRef.current = true;
    let redirecting = false;
    setLoading(true);

    try {
      const result = await PaymentController.createCheckout(productId);

      if (result.success) {
        if (result.freeAccessGranted) {
          success("Free access claimed successfully! 🎉");
          await Promise.all([fetchData(), refreshAccesses()]);
          return;
        }

        if (result.checkoutUrl) {
          success("Redirecting to checkout...");
          window.location.assign(result.checkoutUrl);
          redirecting = true;
          return;
        }
      }

      error(result.error || "Failed to process checkout");
    } finally {
      if (!redirecting) {
        submittingCheckoutRef.current = false;
        setLoading(false);
      }
    }
  };

  const handleCancel = async (subscriptionId: string) => {
    setLoading(true);
    const result = await PaymentController.cancelSubscription(subscriptionId);
    setLoading(false);

    if (result.success) {
      success(result.message || "Subscription canceled successfully");
      await fetchData();
    } else {
      error(result.error || "Failed to cancel subscription");
    }
  };

  const handleResume = async (subscriptionId: string) => {
    setLoading(true);
    const result = await PaymentController.resumeSubscription(subscriptionId);
    setLoading(false);

    if (result.success) {
      success(result.message || "Subscription resumed successfully");
      await fetchData();
    } else {
      error(result.error || "Failed to resume subscription");
    }
  };

  const getPurchaseCount = (productId: string) => {
    return purchases.filter((t) => t.product_id === productId && t.paid)
      .length;
  };

  const hasActiveAccess = (productId: string) => {
    return (
      hasEntitlementAccess(productId) ||
      accesses.some((a) => a.product_id === productId && a.active)
    );
  };

  const getActiveSubscription = (productId: string) => {
    return subscriptions.find(
      (s) =>
        s.product_id === productId &&
        isLiveSubscription(s) &&
        !isScheduledForCancellation(s),
    );
  };

  const getCanceledSubscription = (productId: string) => {
    return subscriptions.find(
      (s) =>
        s.product_id === productId &&
        isLiveSubscription(s) &&
        isScheduledForCancellation(s),
    );
  };

  const getFullyCanceledSubscription = (productId: string) => {
    return subscriptions.find(
      (s) => s.product_id === productId && s.status === "canceled",
    );
  };

  const resolveStoreLabel = (provider: string): string =>
    provider === PAYMENT_PROVIDERS.APP_STORE
      ? t(AppLocales.Payment.StoreAppStore)
      : t(AppLocales.Payment.StoreGooglePlay);

  const renderStoreManagedNotice = (provider: string) => {
    const storeLabel = resolveStoreLabel(provider);
    return (
      <div className="rounded-xl border border-glass-border bg-base-200/50 px-3 py-2.5 space-y-0.5">
        <p className="text-xs font-semibold text-base-content">
          {t(AppLocales.Payment.ManageInStoreTitle, { store: storeLabel })}
        </p>
        <p className="text-xs text-base-content/65">
          {t(AppLocales.Payment.ManageInStore, { store: storeLabel })}
        </p>
      </div>
    );
  };

  const renderProductActions = (product: IProduct) => {
    const isFree = product.free || product.unit_amount === 0;
    const hasAccess = hasActiveAccess(product.id);
    const activeSub = getActiveSubscription(product.id);
    const canceledSub = getCanceledSubscription(product.id);
    const fullyCanceledSub = getFullyCanceledSubscription(product.id);
    const purchaseCount = getPurchaseCount(product.id);

    // Free Product Flow
    if (isFree) {
      if (hasAccess) {
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant={BadgeVariants.SUCCESS} size={ComponentSizes.MD}>
                ✅ Free Access Claimed
              </Badge>
            </div>
            <Button
              variant={ButtonVariants.PRIMARY}
              fullWidth
              size={ComponentSizes.MD}
              onClick={() =>
                success(
                  `useAccess verified: Active entitlement confirmed for ${product.name}`,
                )
              }
            >
              Access Unlocked 🎉
            </Button>
          </div>
        );
      }

      return (
        <div className="space-y-2">
          <Button
            variant={ButtonVariants.PRIMARY}
            fullWidth
            size={ComponentSizes.MD}
            onClick={() => handleCheckout(product.id)}
          >
            Claim Now
          </Button>
        </div>
      );
    }

    // Active subscription
    if (activeSub) {
      const activeUntil = (
        <DateTime
          value={activeSub.current_period_end}
          format={DateTimeFormats.DATE}
          fallback="end of period"
        />
      );
      const isStripe = isStripeSubscription(activeSub);
      const isStoreManaged = isStoreManagedSubscription(activeSub);

      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={BadgeVariants.SUCCESS} size={ComponentSizes.MD}>
              ✅ Active Subscription
            </Badge>
          </div>
          <Button
            variant={ButtonVariants.PRIMARY}
            fullWidth
            size={ComponentSizes.MD}
            onClick={() =>
              success(
                `useAccess verified: Active subscription entitlement confirmed for ${product.name}`,
              )
            }
          >
            Access Unlocked 🎉
          </Button>
          <p className="text-xs text-base-content/60 tabular-nums">
            {isStripe
              ? t(AppLocales.Payment.NextBilling)
              : t(AppLocales.Payment.ActiveUntil)}{" "}
            {activeUntil}
          </p>
          {isStripe && activeSub.cancelable !== false ? (
            <Button
              variant={ButtonVariants.SECONDARY}
              fullWidth
              size={ComponentSizes.SM}
              onClick={() => setCancelTargetId(activeSub.id)}
            >
              {t(AppLocales.Payment.CancelSubscription)}
            </Button>
          ) : isStoreManaged ? (
            renderStoreManagedNotice(activeSub.provider)
          ) : null}
        </div>
      );
    }

    // Canceled but still active (scheduled for cancellation)
    if (canceledSub) {
      const activeUntil = (
        <DateTime
          value={canceledSub.current_period_end}
          format={DateTimeFormats.DATE}
          fallback="end of period"
        />
      );
      const isStripe = isStripeSubscription(canceledSub);
      const isStoreManaged = isStoreManagedSubscription(canceledSub);

      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={BadgeVariants.WARNING} size={ComponentSizes.MD}>
              ⏳ Canceled (active until {activeUntil})
            </Badge>
          </div>
          <Button
            variant={ButtonVariants.PRIMARY}
            fullWidth
            size={ComponentSizes.MD}
            onClick={() =>
              success(
                `useAccess verified: Active entitlement confirmed for ${product.name}`,
              )
            }
          >
            Access Unlocked 🎉
          </Button>
          {isStripe ? (
            <Button
              variant={ButtonVariants.SECONDARY}
              fullWidth
              size={ComponentSizes.SM}
              onClick={() => handleResume(canceledSub.id)}
            >
              {t(AppLocales.Payment.ResumeSubscription)}
            </Button>
          ) : isStoreManaged ? (
            renderStoreManagedNotice(canceledSub.provider)
          ) : null}
        </div>
      );
    }

    // Prevent accidental double-subscription across products and providers
    if (isSubscribedOnAnotherProduct(product, subscriptions)) {
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-center rounded-xl border border-glass-border bg-base-200/50 px-3 py-2.5 text-xs font-semibold text-base-content/70">
            {t(AppLocales.Payment.ActivePlanOnAccount)}
          </div>
        </div>
      );
    }

    // Fully canceled (ended) - can subscribe again
    if (fullyCanceledSub) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={BadgeVariants.ERROR} size={ComponentSizes.MD}>
              ❌ Subscription Ended
            </Badge>
          </div>
          <Button
            variant={ButtonVariants.PRIMARY}
            fullWidth
            size={ComponentSizes.MD}
            onClick={() => openCheckoutDialog(product)}
          >
            {t(AppLocales.Payment.SubscribeNow)}
          </Button>
        </div>
      );
    }

    // One-time paid product with active access
    if (!product.recurring && hasAccess) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={BadgeVariants.SUCCESS} size={ComponentSizes.MD}>
              ✅ Lifetime Access Active
            </Badge>
          </div>
          <Button
            variant={ButtonVariants.PRIMARY}
            fullWidth
            size={ComponentSizes.MD}
            onClick={() =>
              success(
                `useAccess verified: Lifetime entitlement confirmed for ${product.name}`,
              )
            }
          >
            Access Unlocked 🎉
          </Button>
          <Button
            variant={ButtonVariants.SECONDARY}
            fullWidth
            size={ComponentSizes.SM}
            onClick={() => openCheckoutDialog(product)}
          >
            Buy Again
          </Button>
          {purchaseCount > 0 && (
            <p className="text-xs text-base-content/60 text-center">
              Purchased {purchaseCount} time{purchaseCount > 1 ? "s" : ""}
            </p>
          )}
        </div>
      );
    }

    // One-time paid product previously purchased
    if (!product.recurring && purchaseCount > 0) {
      return (
        <div className="space-y-3">
          <Button
            variant={ButtonVariants.PRIMARY}
            fullWidth
            size={ComponentSizes.MD}
            onClick={() => openCheckoutDialog(product)}
          >
            Buy Again
          </Button>
          <p className="text-xs text-base-content/60 text-center">
            Purchased {purchaseCount} time{purchaseCount > 1 ? "s" : ""}
          </p>
        </div>
      );
    }

    // Available for purchase
    return (
      <div className="space-y-2">
        <Button
          variant={ButtonVariants.PRIMARY}
          fullWidth
          size={ComponentSizes.MD}
          onClick={() => openCheckoutDialog(product)}
        >
          {product.recurring ? t(AppLocales.Payment.SubscribeNow) : "Buy Now"}
        </Button>
      </div>
    );
  };

  return (
    <>
      <div className="text-center space-y-2 mb-8">
        <h1 className="text-3xl font-bold font-primary text-base-content">
          Choose Your Plan
        </h1>
        <p className="text-body-m text-base-content/70">
          Select the option that works best for you
        </p>
        {loadError && products.length === 0 && (
          <ErrorState
            compact
            bordered
            message={loadError}
            onRetry={() => void fetchData()}
            className="mx-auto max-w-md"
          />
        )}
      </div>

      {showExternalSubscriptionBanner && currentAccountSubscription && (
        <div className="max-w-4xl mx-auto w-full mb-6 rounded-2xl border border-success/30 bg-glass-card p-5 shadow-glass-card backdrop-blur-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  isScheduledForCancellation(currentAccountSubscription)
                    ? BadgeVariants.WARNING
                    : BadgeVariants.SUCCESS
                }
                size={ComponentSizes.SM}
              >
                {t(AppLocales.Payment.ActivePlanBannerTitle)}
              </Badge>
              <span className="text-body-m font-bold text-base-content">
                {currentAccountSubscription.product_name ||
                  t(AppLocales.Payment.ActivePlanBannerTitle)}
              </span>
            </div>
            <p className="text-body-s text-base-content/75 tabular-nums">
              {currentAccountSubscription.unit_amount === 0
                ? t(AppLocales.Payment.CheckoutDialog.Free)
                : formatMoney(
                    currentAccountSubscription.unit_amount,
                    currentAccountSubscription.currency,
                  )}
              {currentAccountSubscription.period_label
                ? ` / ${currentAccountSubscription.period_label}`
                : ""}{" "}
              ·{" "}
              {isStripeSubscription(currentAccountSubscription) &&
              !isScheduledForCancellation(currentAccountSubscription)
                ? t(AppLocales.Payment.NextBilling)
                : t(AppLocales.Payment.ActiveUntil)}{" "}
              <DateTime
                value={currentAccountSubscription.current_period_end}
                format={DateTimeFormats.DATE}
                fallback="end of period"
              />
            </p>
          </div>
          <div className="sm:max-w-xs shrink-0">
            {isStoreManagedSubscription(currentAccountSubscription) ? (
              renderStoreManagedNotice(currentAccountSubscription.provider)
            ) : isStripeSubscription(currentAccountSubscription) &&
              isScheduledForCancellation(currentAccountSubscription) ? (
              <Button
                variant={ButtonVariants.SECONDARY}
                size={ComponentSizes.SM}
                onClick={() => handleResume(currentAccountSubscription.id)}
              >
                {t(AppLocales.Payment.ResumeSubscription)}
              </Button>
            ) : isStripeSubscription(currentAccountSubscription) &&
              currentAccountSubscription.cancelable !== false ? (
              <Button
                variant={ButtonVariants.SECONDARY}
                size={ComponentSizes.SM}
                onClick={() => setCancelTargetId(currentAccountSubscription.id)}
              >
                {t(AppLocales.Payment.CancelSubscription)}
              </Button>
            ) : null}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto w-full">
        {products.map((product) => (
          <div
            key={product.id}
            className="bg-glass-card border border-glass-border rounded-2xl p-6 shadow-glass-card backdrop-blur-md flex flex-col justify-between hover:border-glass-border-hover hover:bg-glass-card-hover transition-colors"
          >
            <div>
              <h3 className="text-xl font-bold font-primary text-base-content">
                {product.name}
              </h3>
              <p className="text-body-s text-base-content/70 mt-1">
                {product.description}
              </p>

              {/* Active Entitlement Banner (useAccess verification) */}
              {hasActiveAccess(product.id) && (
                <div className="mt-4 p-3 rounded-xl bg-success/10 border border-success/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-success text-base">✓</span>
                    <div>
                      <div className="text-xs font-bold text-success">
                        Access Unlocked
                      </div>
                      <div className="text-[11px] text-base-content/60">
                        Entitlement active via useAccess
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant={ButtonVariants.GLASS}
                    size={ComponentSizes.XS}
                    onClick={() =>
                      success(
                        `useAccess verified: Entitlement active for ${product.name}`,
                      )
                    }
                    className="text-xs font-bold text-success hover:underline px-2.5 py-1 rounded bg-success/15 hover:bg-success/25 transition-colors cursor-pointer"
                  >
                    Verify
                  </Button>
                </div>
              )}

              <div className="mt-4 mb-6">
                <span className="text-3xl font-extrabold text-base-content">
                  {product.free || product.unit_amount === 0
                    ? t(AppLocales.Payment.CheckoutDialog.Free)
                    : formatMoney(product.unit_amount, product.currency)}
                </span>
                <span className="text-body-s text-base-content/60 ml-2">
                  {product.recurring
                    ? `/${product.period_label}`
                    : " (one-time)"}
                </span>
              </div>
            </div>

            <div>
              <div className="border-t border-glass-border/40 my-4" />
              {renderProductActions(product)}
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        isOpen={cancelTargetId !== null}
        onClose={() => setCancelTargetId(null)}
        onConfirm={() => {
          if (cancelTargetId) {
            handleCancel(cancelTargetId);
            setCancelTargetId(null);
          }
        }}
        title="Cancel Subscription"
        message="Your subscription will remain active until the end of the billing period. Are you sure you want to cancel?"
        confirmLabel="Cancel Subscription"
        cancelLabel="Keep Subscription"
        isDestructive={true}
      />

      <CheckoutDialog
        isOpen={checkoutProduct !== null}
        product={checkoutProduct}
        onClose={closeCheckoutDialog}
        onSuccess={() => void fetchData()}
      />
    </>
  );
};

export default PaymentPage;
