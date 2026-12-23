import { describe, expect, it } from "vitest";
import {
  BILLING_INTERVALS,
  PAYMENT_PROVIDERS,
  SUBSCRIPTION_STATUS,
  WEB_PAYMENT_PROVIDER_FILTER,
} from "../constants";
import type { ISubscription } from "../types";
import {
  getCurrentAccountSubscription,
  isExternalCatalogSubscription,
  isLiveSubscription,
  isScheduledForCancellation,
  isStoreManagedSubscription,
  isStripeSubscription,
  isSubscribedOnAnotherProduct,
} from "./subscriptionProvider.helper";

const buildSubscription = (
  overrides: Partial<ISubscription> = {},
): ISubscription => ({
  id: "sub_1",
  provider: PAYMENT_PROVIDERS.STRIPE,
  provider_subscription_id: "sub_provider_1",
  provider_price_id: "price_1",
  status: SUBSCRIPTION_STATUS.ACTIVE,
  currency: "usd",
  unit_amount: 999,
  quantity: 1,
  interval: BILLING_INTERVALS.MONTH,
  interval_count: 1,
  payment_method_id: null,
  payment_method_type: null,
  current_period_start: "2026-01-01T00:00:00Z",
  current_period_end: "2026-02-01T00:00:00Z",
  started_at: "2026-01-01T00:00:00Z",
  ended_at: null,
  canceled_at: null,
  cancel_at: null,
  cancel_at_period_end: false,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  user_id: "user_1",
  product_id: "prod_a",
  active: true,
  canceled: false,
  past_due: false,
  ended: false,
  expired: false,
  scheduled_for_cancellation: false,
  cancelable: true,
  renewing: true,
  days_until_renewal: 10,
  days_until_period_end: 10,
  payment_method_display: null,
  card_last4: null,
  card_brand: null,
  masked_card_number: null,
  product_name: "Pro Monthly",
  price: "USD 9.99",
  period_label: "month",
  ...overrides,
});

describe("subscriptionProvider.helper", () => {
  it("filters web products strictly to stripe", () => {
    expect(WEB_PAYMENT_PROVIDER_FILTER).toBe(PAYMENT_PROVIDERS.STRIPE);
  });

  it("identifies Stripe subscriptions cleanly", () => {
    expect(isStripeSubscription({ provider: PAYMENT_PROVIDERS.STRIPE })).toBe(
      true,
    );
    expect(isStripeSubscription({ provider: "" })).toBe(true);
    expect(
      isStripeSubscription({ provider: PAYMENT_PROVIDERS.APP_STORE }),
    ).toBe(false);
    expect(
      isStripeSubscription({ provider: PAYMENT_PROVIDERS.GOOGLE_PLAY }),
    ).toBe(false);
  });

  it("identifies Apple App Store and Google Play store-managed subscriptions", () => {
    expect(
      isStoreManagedSubscription({ provider: PAYMENT_PROVIDERS.APP_STORE }),
    ).toBe(true);
    expect(
      isStoreManagedSubscription({ provider: PAYMENT_PROVIDERS.GOOGLE_PLAY }),
    ).toBe(true);
    expect(
      isStoreManagedSubscription({ provider: PAYMENT_PROVIDERS.STRIPE }),
    ).toBe(false);
  });

  it("detects live and scheduled-for-cancellation subscriptions across providers", () => {
    const appleActive = buildSubscription({
      provider: PAYMENT_PROVIDERS.APP_STORE,
      cancelable: false,
    });
    const playCanceling = buildSubscription({
      id: "sub_2",
      provider: PAYMENT_PROVIDERS.GOOGLE_PLAY,
      cancel_at_period_end: true,
      scheduled_for_cancellation: true,
      cancelable: false,
    });
    const endedSub = buildSubscription({
      id: "sub_3",
      status: SUBSCRIPTION_STATUS.CANCELED,
      active: false,
      ended: true,
      ended_at: "2026-01-15T00:00:00Z",
    });

    expect(isLiveSubscription(appleActive)).toBe(true);
    expect(isScheduledForCancellation(appleActive)).toBe(false);
    expect(isLiveSubscription(playCanceling)).toBe(true);
    expect(isScheduledForCancellation(playCanceling)).toBe(true);
    expect(isLiveSubscription(endedSub)).toBe(false);
    expect(getCurrentAccountSubscription([endedSub, playCanceling, appleActive])?.id).toBe(
      "sub_1",
    );
    expect(getCurrentAccountSubscription([endedSub, playCanceling])?.id).toBe(
      "sub_2",
    );
  });

  it("blocks double-subscription on another recurring product while allowing one-time purchases", () => {
    const appleSub = buildSubscription({
      provider: PAYMENT_PROVIDERS.APP_STORE,
      product_id: "prod_ios_only",
      cancelable: false,
    });

    expect(
      isSubscribedOnAnotherProduct(
        { id: "prod_web_pro", recurring: true },
        [appleSub],
      ),
    ).toBe(true);
    expect(
      isSubscribedOnAnotherProduct(
        { id: "prod_ios_only", recurring: true },
        [appleSub],
      ),
    ).toBe(false);
    expect(
      isSubscribedOnAnotherProduct(
        { id: "prod_pack", recurring: false },
        [appleSub],
      ),
    ).toBe(false);
  });

  it("identifies active subscriptions whose product is outside the web catalog", () => {
    const playSub = buildSubscription({
      provider: PAYMENT_PROVIDERS.GOOGLE_PLAY,
      product_id: "prod_android_only",
    });

    expect(
      isExternalCatalogSubscription(playSub, [{ id: "prod_web_pro" }]),
    ).toBe(true);
    expect(
      isExternalCatalogSubscription(playSub, [{ id: "prod_android_only" }]),
    ).toBe(false);
    expect(isExternalCatalogSubscription(null, [{ id: "prod_web_pro" }])).toBe(
      false,
    );
  });
});
