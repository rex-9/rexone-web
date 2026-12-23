import { PAYMENT_PROVIDERS, type TPaymentProvider } from "../../payment/constants";
import { PRODUCT_INTERVAL, PRODUCT_TYPE } from "./constants";
import {
  IAdminProduct,
  IAdminProductConfig,
  IAdminProductFormValues,
} from "./types";

export type ProductPriceMode =
  (typeof PRODUCT_TYPE)[keyof typeof PRODUCT_TYPE];

export interface IProductChannelSelection {
  isFree: boolean;
  enableStripe: boolean;
  availableOnGooglePlay: boolean;
  googlePlayProductId?: string | null;
  availableOnAppStore: boolean;
  appStoreProductId?: string | null;
}

export interface IProductChannelValidation {
  valid: boolean;
  missingChannel: boolean;
  missingGooglePlaySku: boolean;
  missingAppStoreSku: boolean;
}

const PROVIDER_DISPLAY_ORDER: readonly TPaymentProvider[] = [
  PAYMENT_PROVIDERS.STRIPE,
  PAYMENT_PROVIDERS.GOOGLE_PLAY,
  PAYMENT_PROVIDERS.APP_STORE,
];

export const normalizeStoreSku = (value?: string | null): string | null => {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const isOneTimeInterval = (
  interval: string | null | undefined,
): boolean => !interval || interval === PRODUCT_INTERVAL.ONE_TIME;

export const resolveStripeMinimumAmount = (
  currency: string | undefined,
  config?: IAdminProductConfig | null,
): number | null => {
  if (!config) return null;
  const normalized = (currency || "").trim().toLowerCase();
  if (!normalized) return config.stripe_default_minimum_amount;
  return (
    config.stripe_minimum_amounts[normalized] ??
    config.stripe_default_minimum_amount
  );
};

export const resolveEffectiveStripeMinimumAmount = (
  currency: string | undefined,
  config: IAdminProductConfig | null | undefined,
  enableStripe: boolean,
): number | null => {
  if (!enableStripe) return null;
  return resolveStripeMinimumAmount(currency, config);
};

export const validateProductChannels = (
  selection: IProductChannelSelection,
): IProductChannelValidation => {
  if (selection.isFree) {
    return {
      valid: true,
      missingChannel: false,
      missingGooglePlaySku: false,
      missingAppStoreSku: false,
    };
  }

  const missingGooglePlaySku =
    selection.availableOnGooglePlay &&
    normalizeStoreSku(selection.googlePlayProductId) === null;
  const missingAppStoreSku =
    selection.availableOnAppStore &&
    normalizeStoreSku(selection.appStoreProductId) === null;
  const hasAnyChannel =
    selection.enableStripe ||
    selection.availableOnGooglePlay ||
    selection.availableOnAppStore;
  const missingChannel = !hasAnyChannel;

  return {
    valid: !missingChannel && !missingGooglePlaySku && !missingAppStoreSku,
    missingChannel,
    missingGooglePlaySku,
    missingAppStoreSku,
  };
};

export const resolveProductProviders = (
  product: Pick<
    IAdminProduct,
    | "stripe_price_id"
    | "google_play_product_id"
    | "app_store_product_id"
    | "supported_providers"
  >,
): TPaymentProvider[] => {
  const configured = new Set<string>(product.supported_providers ?? []);
  const hasExplicitList = configured.size > 0;

  if (!hasExplicitList) {
    if (product.stripe_price_id) {
      configured.add(PAYMENT_PROVIDERS.STRIPE);
    }
    if (normalizeStoreSku(product.google_play_product_id)) {
      configured.add(PAYMENT_PROVIDERS.GOOGLE_PLAY);
    }
    if (normalizeStoreSku(product.app_store_product_id)) {
      configured.add(PAYMENT_PROVIDERS.APP_STORE);
    }
  }

  return PROVIDER_DISPLAY_ORDER.filter((provider) => configured.has(provider));
};

export const buildProductPayload = (
  values: IAdminProductFormValues,
  priceMode: ProductPriceMode,
  channels: {
    availableOnGooglePlay: boolean;
    availableOnAppStore: boolean;
  },
): IAdminProductFormValues => {
  const isFree = priceMode === PRODUCT_TYPE.FREE;
  const resolvedInterval = isFree
    ? PRODUCT_INTERVAL.ONE_TIME
    : values.interval || PRODUCT_INTERVAL.ONE_TIME;
  const oneTime = isOneTimeInterval(resolvedInterval);
  const trimmedCode = values.code?.trim();
  const parsedUnitAmount = Number(values.unit_amount);
  const safeUnitAmount =
    !isFree && Number.isFinite(parsedUnitAmount) && parsedUnitAmount > 0
      ? Math.round(parsedUnitAmount)
      : 0;

  return {
    code: trimmedCode || undefined,
    name: values.name.trim(),
    description: values.description.trim(),
    unit_amount: safeUnitAmount,
    currency: values.currency,
    interval: resolvedInterval,
    active: values.active,
    enable_stripe: isFree ? false : Boolean(values.enable_stripe),
    consumable: !isFree && oneTime ? Boolean(values.consumable) : false,
    google_play_product_id:
      !isFree && channels.availableOnGooglePlay
        ? normalizeStoreSku(values.google_play_product_id)
        : null,
    app_store_product_id:
      !isFree && channels.availableOnAppStore
        ? normalizeStoreSku(values.app_store_product_id)
        : null,
    thumbnail_asset_id: values.thumbnail_asset_id ?? null,
  };
};
