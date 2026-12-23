import { PAYMENT_PROVIDERS, SUBSCRIPTION_STATUS } from "../constants";
import type { IProduct, ISubscription } from "../types";

export const isStripeSubscription = (
  subscription: Pick<ISubscription, "provider">,
): boolean =>
  !subscription.provider || subscription.provider === PAYMENT_PROVIDERS.STRIPE;

export const isStoreManagedSubscription = (
  subscription: Pick<ISubscription, "provider">,
): boolean =>
  subscription.provider === PAYMENT_PROVIDERS.APP_STORE ||
  subscription.provider === PAYMENT_PROVIDERS.GOOGLE_PLAY;

export const isScheduledForCancellation = (
  subscription: Pick<
    ISubscription,
    "scheduled_for_cancellation" | "cancel_at_period_end" | "canceled_at"
  >,
): boolean =>
  Boolean(
    subscription.scheduled_for_cancellation ||
      subscription.cancel_at_period_end ||
      subscription.canceled_at,
  );

export const isLiveSubscription = (
  subscription: Pick<ISubscription, "active" | "status" | "ended_at" | "ended">,
): boolean => {
  const status = (subscription.status || "").toLowerCase();
  const isActiveOrTrialing =
    Boolean(subscription.active) ||
    status === SUBSCRIPTION_STATUS.ACTIVE ||
    status === SUBSCRIPTION_STATUS.TRIALING;

  if (!isActiveOrTrialing || subscription.ended_at || subscription.ended) {
    return false;
  }

  return true;
};

export const getCurrentAccountSubscription = (
  subscriptions: ISubscription[],
): ISubscription | null => {
  const liveSubscriptions = subscriptions.filter((sub) =>
    isLiveSubscription(sub),
  );
  if (liveSubscriptions.length === 0) return null;

  return (
    liveSubscriptions.find((sub) => !isScheduledForCancellation(sub)) ??
    liveSubscriptions[0]
  );
};

export const isSubscribedOnAnotherProduct = (
  product: Pick<IProduct, "id" | "recurring">,
  subscriptions: ISubscription[],
): boolean => {
  if (!product.recurring) return false;
  const activeSubscription = getCurrentAccountSubscription(subscriptions);
  return (
    activeSubscription !== null && activeSubscription.product_id !== product.id
  );
};

export const isExternalCatalogSubscription = (
  subscription: Pick<ISubscription, "product_id"> | null,
  products: Array<Pick<IProduct, "id">>,
): boolean =>
  subscription !== null &&
  !products.some((product) => product.id === subscription.product_id);
