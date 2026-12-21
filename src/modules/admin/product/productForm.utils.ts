import { PRODUCT_INTERVAL, PRODUCT_TYPE } from "./constants";
import { IAdminProductConfig, IAdminProductFormValues } from "./types";

export type ProductPriceMode =
  (typeof PRODUCT_TYPE)[keyof typeof PRODUCT_TYPE];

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

export const buildProductPayload = (
  values: IAdminProductFormValues,
  priceMode: ProductPriceMode,
): IAdminProductFormValues => ({
  name: values.name.trim(),
  description: values.description?.trim() || "",
  unit_amount:
    priceMode === PRODUCT_TYPE.FREE ? 0 : Number(values.unit_amount),
  currency: values.currency,
  interval:
    priceMode === PRODUCT_TYPE.FREE
      ? PRODUCT_INTERVAL.ONE_TIME
      : values.interval || PRODUCT_INTERVAL.ONE_TIME,
  active: values.active,
});
