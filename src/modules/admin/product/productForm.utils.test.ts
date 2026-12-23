import { describe, it, expect } from "vitest";
import {
  buildProductPayload,
  normalizeStoreSku,
  resolveEffectiveStripeMinimumAmount,
  resolveProductProviders,
  resolveStripeMinimumAmount,
  validateProductChannels,
} from "./productForm.utils";
import { PRODUCT_INTERVAL, PRODUCT_TYPE } from "./constants";
import { PAYMENT_PROVIDERS } from "../../payment/constants";
import type { IAdminProductConfig, IAdminProductFormValues } from "./types";

const sampleConfig: IAdminProductConfig = {
  currencies: ["usd", "mmk", "sgd"],
  intervals: ["day", "week", "month", "year"],
  providers: ["stripe", "google_play", "app_store"],
  stripe_minimum_amounts: {
    usd: 50,
    sgd: 50,
    gbp: 30,
    thb: 1000,
  },
  stripe_default_minimum_amount: 50,
};

const baseFormValues: IAdminProductFormValues = {
  name: "  Pro Membership  ",
  description: "  Full access  ",
  unit_amount: 999,
  currency: "usd",
  interval: PRODUCT_INTERVAL.MONTH,
  active: true,
  enable_stripe: true,
  consumable: false,
  google_play_product_id: null,
  app_store_product_id: null,
  thumbnail_asset_id: null,
};

describe("resolveStripeMinimumAmount", () => {
  it("returns null when config is missing", () => {
    expect(resolveStripeMinimumAmount("usd", null)).toBeNull();
    expect(resolveStripeMinimumAmount("usd", undefined)).toBeNull();
  });

  it("resolves currency keys case-insensitively", () => {
    expect(resolveStripeMinimumAmount("usd", sampleConfig)).toBe(50);
    expect(resolveStripeMinimumAmount("USD", sampleConfig)).toBe(50);
    expect(resolveStripeMinimumAmount("gbp", sampleConfig)).toBe(30);
    expect(resolveStripeMinimumAmount("GBP", sampleConfig)).toBe(30);
    expect(resolveStripeMinimumAmount("thb", sampleConfig)).toBe(1000);
  });

  it("falls back to stripe_default_minimum_amount for empty, undefined, or unknown currency", () => {
    expect(resolveStripeMinimumAmount("", sampleConfig)).toBe(50);
    expect(resolveStripeMinimumAmount(undefined, sampleConfig)).toBe(50);
    expect(resolveStripeMinimumAmount("xyz", sampleConfig)).toBe(50);
  });
});

describe("resolveEffectiveStripeMinimumAmount", () => {
  it("returns Stripe minimum when enableStripe is true", () => {
    expect(resolveEffectiveStripeMinimumAmount("usd", sampleConfig, true)).toBe(50);
  });

  it("returns null when enableStripe is false so store-only pricing bypasses Stripe minimum", () => {
    expect(resolveEffectiveStripeMinimumAmount("usd", sampleConfig, false)).toBeNull();
    expect(resolveEffectiveStripeMinimumAmount("thb", sampleConfig, false)).toBeNull();
  });
});

describe("normalizeStoreSku", () => {
  it("trims non-empty store SKUs and converts blank strings to null", () => {
    expect(normalizeStoreSku("  com.example.pro.monthly  ")).toBe(
      "com.example.pro.monthly",
    );
    expect(normalizeStoreSku("")).toBeNull();
    expect(normalizeStoreSku("   ")).toBeNull();
    expect(normalizeStoreSku(null)).toBeNull();
    expect(normalizeStoreSku(undefined)).toBeNull();
  });
});

describe("validateProductChannels", () => {
  it("allows free products with no paid channels enabled", () => {
    expect(
      validateProductChannels({
        isFree: true,
        enableStripe: false,
        availableOnGooglePlay: false,
        availableOnAppStore: false,
      }),
    ).toEqual({
      valid: true,
      missingChannel: false,
      missingGooglePlaySku: false,
      missingAppStoreSku: false,
    });
  });

  it("rejects paid products with no payment channel enabled", () => {
    expect(
      validateProductChannels({
        isFree: false,
        enableStripe: false,
        availableOnGooglePlay: false,
        availableOnAppStore: false,
      }),
    ).toEqual({
      valid: false,
      missingChannel: true,
      missingGooglePlaySku: false,
      missingAppStoreSku: false,
    });
  });

  it("requires SKU IDs when Google Play or Apple App Store channels are enabled", () => {
    expect(
      validateProductChannels({
        isFree: false,
        enableStripe: false,
        availableOnGooglePlay: true,
        googlePlayProductId: "   ",
        availableOnAppStore: true,
        appStoreProductId: "",
      }),
    ).toEqual({
      valid: false,
      missingChannel: false,
      missingGooglePlaySku: true,
      missingAppStoreSku: true,
    });
  });

  it("validates Play-only, App-Store-only, Stripe-only, and Hybrid configurations", () => {
    expect(
      validateProductChannels({
        isFree: false,
        enableStripe: false,
        availableOnGooglePlay: true,
        googlePlayProductId: "com.example.play.only",
        availableOnAppStore: false,
      }).valid,
    ).toBe(true);

    expect(
      validateProductChannels({
        isFree: false,
        enableStripe: false,
        availableOnGooglePlay: false,
        availableOnAppStore: true,
        appStoreProductId: "com.example.ios.only",
      }).valid,
    ).toBe(true);

    expect(
      validateProductChannels({
        isFree: false,
        enableStripe: true,
        availableOnGooglePlay: false,
        availableOnAppStore: false,
      }).valid,
    ).toBe(true);

    expect(
      validateProductChannels({
        isFree: false,
        enableStripe: true,
        availableOnGooglePlay: true,
        googlePlayProductId: "com.example.hybrid",
        availableOnAppStore: true,
        appStoreProductId: "com.example.hybrid",
      }).valid,
    ).toBe(true);
  });
});

describe("buildProductPayload", () => {
  it("builds a Stripe-only recurring payload with null store SKUs and non-consumable", () => {
    const payload = buildProductPayload(
      {
        ...baseFormValues,
        enable_stripe: true,
        consumable: true,
        google_play_product_id: "com.stale.sku",
        app_store_product_id: "com.stale.ios",
      },
      PRODUCT_TYPE.PREMIUM,
      { availableOnGooglePlay: false, availableOnAppStore: false },
    );

    expect(payload).toEqual({
      code: undefined,
      name: "Pro Membership",
      description: "Full access",
      unit_amount: 999,
      currency: "usd",
      interval: PRODUCT_INTERVAL.MONTH,
      active: true,
      enable_stripe: true,
      consumable: false,
      google_play_product_id: null,
      app_store_product_id: null,
      thumbnail_asset_id: null,
    });
  });

  it("builds a Play-only consumable one-time pack with sub-Stripe pricing", () => {
    const payload = buildProductPayload(
      {
        ...baseFormValues,
        unit_amount: 10,
        interval: PRODUCT_INTERVAL.ONE_TIME,
        enable_stripe: false,
        consumable: true,
        google_play_product_id: "  com.example.coins.100  ",
        app_store_product_id: "",
      },
      PRODUCT_TYPE.PREMIUM,
      { availableOnGooglePlay: true, availableOnAppStore: false },
    );

    expect(payload.enable_stripe).toBe(false);
    expect(payload.unit_amount).toBe(10);
    expect(payload.consumable).toBe(true);
    expect(payload.google_play_product_id).toBe("com.example.coins.100");
    expect(payload.app_store_product_id).toBeNull();
  });

  it("builds an App-Store-only non-consumable lifetime unlock payload", () => {
    const payload = buildProductPayload(
      {
        ...baseFormValues,
        unit_amount: 25,
        interval: PRODUCT_INTERVAL.ONE_TIME,
        enable_stripe: false,
        consumable: false,
        app_store_product_id: "  com.example.lifetime  ",
      },
      PRODUCT_TYPE.PREMIUM,
      { availableOnGooglePlay: false, availableOnAppStore: true },
    );

    expect(payload.enable_stripe).toBe(false);
    expect(payload.consumable).toBe(false);
    expect(payload.google_play_product_id).toBeNull();
    expect(payload.app_store_product_id).toBe("com.example.lifetime");
  });

  it("builds a Hybrid payload with all three channels enabled", () => {
    const payload = buildProductPayload(
      {
        ...baseFormValues,
        enable_stripe: true,
        google_play_product_id: "com.example.pro.monthly",
        app_store_product_id: "com.example.pro.monthly",
      },
      PRODUCT_TYPE.PREMIUM,
      { availableOnGooglePlay: true, availableOnAppStore: true },
    );

    expect(payload.enable_stripe).toBe(true);
    expect(payload.google_play_product_id).toBe("com.example.pro.monthly");
    expect(payload.app_store_product_id).toBe("com.example.pro.monthly");
  });

  it("clears paid channel fields for free products", () => {
    const payload = buildProductPayload(
      {
        ...baseFormValues,
        enable_stripe: true,
        consumable: true,
        google_play_product_id: "com.example.play",
        app_store_product_id: "com.example.ios",
      },
      PRODUCT_TYPE.FREE,
      { availableOnGooglePlay: true, availableOnAppStore: true },
    );

    expect(payload.unit_amount).toBe(0);
    expect(payload.interval).toBe(PRODUCT_INTERVAL.ONE_TIME);
    expect(payload.enable_stripe).toBe(false);
    expect(payload.consumable).toBe(false);
    expect(payload.google_play_product_id).toBeNull();
    expect(payload.app_store_product_id).toBeNull();
  });

  it("sanitizes non-finite, negative, and fractional unit_amount values safely", () => {
    const nanPayload = buildProductPayload(
      { ...baseFormValues, unit_amount: Number.NaN },
      PRODUCT_TYPE.PREMIUM,
      { availableOnGooglePlay: false, availableOnAppStore: false },
    );
    expect(nanPayload.unit_amount).toBe(0);

    const negativePayload = buildProductPayload(
      { ...baseFormValues, unit_amount: -500 },
      PRODUCT_TYPE.PREMIUM,
      { availableOnGooglePlay: false, availableOnAppStore: false },
    );
    expect(negativePayload.unit_amount).toBe(0);

    const fractionalPayload = buildProductPayload(
      { ...baseFormValues, unit_amount: 999.6 },
      PRODUCT_TYPE.PREMIUM,
      { availableOnGooglePlay: false, availableOnAppStore: false },
    );
    expect(fractionalPayload.unit_amount).toBe(1000);
  });
});

describe("resolveProductProviders", () => {
  it("orders explicit supported_providers deterministically", () => {
    expect(
      resolveProductProviders({
        supported_providers: ["app_store", "stripe", "google_play"],
      }),
    ).toEqual([
      PAYMENT_PROVIDERS.STRIPE,
      PAYMENT_PROVIDERS.GOOGLE_PLAY,
      PAYMENT_PROVIDERS.APP_STORE,
    ]);
  });

  it("derives providers from channel flags and SKU fields when supported_providers is absent", () => {
    expect(
      resolveProductProviders({
        google_play_product_id: "com.example.play",
        app_store_product_id: null,
      }),
    ).toEqual([PAYMENT_PROVIDERS.GOOGLE_PLAY]);
  });
});
