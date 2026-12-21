import { describe, it, expect } from "vitest";
import { resolveStripeMinimumAmount } from "./productForm.utils";
import type { IAdminProductConfig } from "./types";

const sampleConfig: IAdminProductConfig = {
  currencies: ["usd", "mmk", "sgd"],
  intervals: ["day", "week", "month", "year"],
  stripe_minimum_amounts: {
    usd: 50,
    sgd: 50,
    gbp: 30,
    thb: 1000,
  },
  stripe_default_minimum_amount: 50,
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
