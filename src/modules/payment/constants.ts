// src/modules/payment/constants.ts

import { formatCurrencyOptionLabel } from "../../helpers/money.helper";

export const SUBSCRIPTION_STATUS = {
  INCOMPLETE: "incomplete",
  ACTIVE: "active",
  PAST_DUE: "past_due",
  CANCELED: "canceled",
  INCOMPLETE_EXPIRED: "incomplete_expired",
  UNPAID: "unpaid",
  TRIALING: "trialing",
  PAUSED: "paused",
} as const;

export type TSubscriptionStatus =
  (typeof SUBSCRIPTION_STATUS)[keyof typeof SUBSCRIPTION_STATUS];

export const PURCHASE_STATUS = {
  SUCCEEDED: "succeeded",
  PROCESSING: "processing",
  REQUIRES_ACTION: "requires_action",
  REQUIRES_CAPTURE: "requires_capture",
  REQUIRES_CONFIRMATION: "requires_confirmation",
  REQUIRES_PAYMENT_METHOD: "requires_payment_method",
  CANCELED: "canceled",
} as const;

export type TPurchaseStatus =
  (typeof PURCHASE_STATUS)[keyof typeof PURCHASE_STATUS];

export const PAYMENT_TYPES = {
  PURCHASE: "purchase",
  SUBSCRIPTION: "subscription",
} as const;

export type TPaymentType =
  (typeof PAYMENT_TYPES)[keyof typeof PAYMENT_TYPES];

export const PAYMENT_MODES = {
  SUBSCRIPTION: "subscription",
  PAYMENT: "payment",
} as const;

export type TPaymentMode = (typeof PAYMENT_MODES)[keyof typeof PAYMENT_MODES];

export const BILLING_INTERVALS = {
  DAY: "day",
  WEEK: "week",
  MONTH: "month",
  YEAR: "year",
} as const;

export type TBillingInterval =
  (typeof BILLING_INTERVALS)[keyof typeof BILLING_INTERVALS];

export const ACCESS_STATUS = {
  ACTIVE: "active",
  EXPIRED: "expired",
  REVOKED: "revoked",
} as const;

export type TAccessStatus = (typeof ACCESS_STATUS)[keyof typeof ACCESS_STATUS];

export const PAYMENT_PROVIDERS = {
  STRIPE: "stripe",
  GOOGLE_PLAY: "google_play",
  APP_STORE: "app_store",
} as const;

export type TPaymentProvider =
  (typeof PAYMENT_PROVIDERS)[keyof typeof PAYMENT_PROVIDERS];

export const WEB_PAYMENT_PROVIDER_FILTER = PAYMENT_PROVIDERS.STRIPE;

export const PAYMENT_CURRENCIES = {
  USD: "usd",
  MMK: "mmk",
  SGD: "sgd",
} as const;

export type TPaymentCurrency =
  (typeof PAYMENT_CURRENCIES)[keyof typeof PAYMENT_CURRENCIES];

export const PAYMENT_CURRENCY_OPTIONS = [
  {
    value: PAYMENT_CURRENCIES.USD,
    label: formatCurrencyOptionLabel(PAYMENT_CURRENCIES.USD),
  },
  {
    value: PAYMENT_CURRENCIES.MMK,
    label: formatCurrencyOptionLabel(PAYMENT_CURRENCIES.MMK),
  },
  {
    value: PAYMENT_CURRENCIES.SGD,
    label: formatCurrencyOptionLabel(PAYMENT_CURRENCIES.SGD),
  },
] as const;

export const COUPON_TYPES = {
  PERCENTAGE: "percentage",
  FIXED: "fixed",
} as const;

export type TCouponType = (typeof COUPON_TYPES)[keyof typeof COUPON_TYPES];

export const MAX_PERCENTAGE_DISCOUNT = 100;

export const COUPON_SYNC_STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  SUCCEEDED: "succeeded",
  FAILED: "failed",
} as const;

export type TCouponSyncStatus =
  (typeof COUPON_SYNC_STATUS)[keyof typeof COUPON_SYNC_STATUS];

export const COUPON_METADATA_KEYS = {
  STATUS: "status",
  SYNC_ERROR: "sync_error",
  SYNCED_AT: "synced_at",
  FAILED_AT: "failed_at",
} as const;

export const CHECKOUT_QUERY_PARAMS = {
  PRODUCT_ID: "product_id",
  COUPON: "coupon",
} as const;

