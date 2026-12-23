// src/helpers/money.helper.test.ts
import { describe, expect, it } from "vitest";
import {
  DEFAULT_CURRENCY,
  THREE_DECIMAL_CURRENCIES,
  ZERO_DECIMAL_CURRENCIES,
  calculatePercentageDiscount,
  formatCurrencyOptionLabel,
  formatMajorMoney,
  formatMoney,
  formatPriceFeedback,
  getCurrencyDecimals,
  getCurrencyDivisor,
  getCurrencyStep,
  getCurrencySymbol,
  getSubunitName,
  isThreeDecimalCurrency,
  isZeroDecimalCurrency,
  normalizeCurrency,
  toMajorUnits,
  toSmallestUnits,
} from "./money.helper";

describe("money.helper", () => {
  describe("currency normalization, sets, decimals, divisors, and steps", () => {
    it("normalizes currency codes and defaults blank values to usd", () => {
      expect(DEFAULT_CURRENCY).toBe("usd");
      expect(normalizeCurrency("  USD  ")).toBe("usd");
      expect(normalizeCurrency("MMK")).toBe("mmk");
      expect(normalizeCurrency("")).toBe("usd");
      expect(normalizeCurrency("   ")).toBe("usd");
      expect(normalizeCurrency(null)).toBe("usd");
      expect(normalizeCurrency(undefined)).toBe("usd");
    });

    it("recognizes zero-decimal and three-decimal currencies", () => {
      expect(ZERO_DECIMAL_CURRENCIES.size).toBe(17);
      expect(THREE_DECIMAL_CURRENCIES.size).toBe(5);
      expect(ZERO_DECIMAL_CURRENCIES.has("mmk")).toBe(true);
      expect(ZERO_DECIMAL_CURRENCIES.has("jpy")).toBe(true);
      expect(isZeroDecimalCurrency("mmk")).toBe(true);
      expect(isZeroDecimalCurrency("MMK")).toBe(true);
      expect(isZeroDecimalCurrency("jpy")).toBe(true);
      expect(isZeroDecimalCurrency("krw")).toBe(true);
      expect(isZeroDecimalCurrency("vnd")).toBe(true);
      expect(isZeroDecimalCurrency("usd")).toBe(false);
      expect(isZeroDecimalCurrency("sgd")).toBe(false);
      expect(isZeroDecimalCurrency("kwd")).toBe(false);
      expect(isZeroDecimalCurrency(null)).toBe(false);

      expect(THREE_DECIMAL_CURRENCIES.has("kwd")).toBe(true);
      expect(isThreeDecimalCurrency("kwd")).toBe(true);
      expect(isThreeDecimalCurrency("KWD")).toBe(true);
      expect(isThreeDecimalCurrency("bhd")).toBe(true);
      expect(isThreeDecimalCurrency("jod")).toBe(true);
      expect(isThreeDecimalCurrency("omr")).toBe(true);
      expect(isThreeDecimalCurrency("tnd")).toBe(true);
      expect(isThreeDecimalCurrency("usd")).toBe(false);
      expect(isThreeDecimalCurrency("mmk")).toBe(false);
    });

    it("returns exact decimals, divisors, and steps for 0, 2, and 3 decimal currencies", () => {
      expect(getCurrencyDecimals("mmk")).toBe(0);
      expect(getCurrencyDecimals("JPY")).toBe(0);
      expect(getCurrencyDivisor("mmk")).toBe(1);
      expect(getCurrencyStep("mmk")).toBe(1);

      expect(getCurrencyDecimals("usd")).toBe(2);
      expect(getCurrencyDecimals("sgd")).toBe(2);
      expect(getCurrencyDecimals(undefined)).toBe(2);
      expect(getCurrencyDivisor("usd")).toBe(100);
      expect(getCurrencyStep("usd")).toBe(0.01);

      expect(getCurrencyDecimals("kwd")).toBe(3);
      expect(getCurrencyDivisor("kwd")).toBe(1000);
      expect(getCurrencyStep("kwd")).toBe(0.001);
    });
  });

  describe("getCurrencySymbol, getSubunitName, and formatCurrencyOptionLabel", () => {
    it("returns canonical symbols without trailing spaces and uppercase ISO fallback", () => {
      expect(getCurrencySymbol("usd")).toBe("$");
      expect(getCurrencySymbol("sgd")).toBe("S$");
      expect(getCurrencySymbol("eur")).toBe("€");
      expect(getCurrencySymbol("gbp")).toBe("£");
      expect(getCurrencySymbol("jpy")).toBe("¥");
      expect(getCurrencySymbol("mmk")).toBe("Ks");
      expect(getCurrencySymbol("aud")).toBe("A$");
      expect(getCurrencySymbol("cad")).toBe("C$");
      expect(getCurrencySymbol("hkd")).toBe("HK$");
      expect(getCurrencySymbol("thb")).toBe("฿");
      expect(getCurrencySymbol("inr")).toBe("₹");
      expect(getCurrencySymbol("krw")).toBe("₩");
      expect(getCurrencySymbol("vnd")).toBe("₫");
      expect(getCurrencySymbol("kwd")).toBe("KWD");
    });

    it("returns units for zero-decimal currencies, pence for GBP, and cents otherwise", () => {
      expect(getSubunitName("mmk")).toBe("units");
      expect(getSubunitName("jpy")).toBe("units");
      expect(getSubunitName("vnd")).toBe("units");
      expect(getSubunitName("gbp")).toBe("pence");
      expect(getSubunitName("usd")).toBe("cents");
      expect(getSubunitName("sgd")).toBe("cents");
      expect(getSubunitName("kwd")).toBe("cents");
    });

    it("formats dropdown currency option labels cleanly", () => {
      expect(formatCurrencyOptionLabel("usd")).toBe("USD ($)");
      expect(formatCurrencyOptionLabel("mmk")).toBe("MMK (Ks)");
      expect(formatCurrencyOptionLabel("sgd")).toBe("SGD (S$)");
      expect(formatCurrencyOptionLabel("thb")).toBe("THB (฿)");
      expect(formatCurrencyOptionLabel("kwd")).toBe("KWD");
    });
  });

  describe("toMajorUnits and toSmallestUnits", () => {
    it("converts 2-decimal currencies accurately without float drift", () => {
      expect(toMajorUnits(1000, "usd")).toBe(10);
      expect(toMajorUnits(1050, "usd")).toBe(10.5);
      expect(toMajorUnits(1999, "sgd")).toBe(19.99);
      expect(toSmallestUnits(10, "usd")).toBe(1000);
      expect(toSmallestUnits(10.5, "usd")).toBe(1050);
      expect(toSmallestUnits(19.99, "sgd")).toBe(1999);
    });

    it("converts 0-decimal currencies as whole units", () => {
      expect(toMajorUnits(10000, "mmk")).toBe(10000);
      expect(toSmallestUnits(10000, "mmk")).toBe(10000);
      expect(toMajorUnits(500, "jpy")).toBe(500);
      expect(toSmallestUnits(500, "jpy")).toBe(500);
    });

    it("converts 3-decimal currencies accurately", () => {
      expect(toMajorUnits(1500, "kwd")).toBe(1.5);
      expect(toMajorUnits(12345, "kwd")).toBe(12.345);
      expect(toSmallestUnits(1.5, "kwd")).toBe(1500);
      expect(toSmallestUnits(12.345, "kwd")).toBe(12345);
    });

    it("rounds half-away-from-zero boundaries accurately across 0, 2, and 3 decimal currencies", () => {
      expect(toSmallestUnits(-0.005, "usd")).toBe(-1);
      expect(toSmallestUnits(0.005, "usd")).toBe(1);
      expect(toSmallestUnits(1.005, "usd")).toBe(101);
      expect(toSmallestUnits(-1.005, "usd")).toBe(-101);
      expect(toSmallestUnits(35.855, "usd")).toBe(3586);
      expect(toSmallestUnits(0.145, "usd")).toBe(15);
      expect(toSmallestUnits(2.675, "usd")).toBe(268);
      expect(toSmallestUnits(-2.675, "usd")).toBe(-268);
      expect(toSmallestUnits(1.0005, "kwd")).toBe(1001);
      expect(toSmallestUnits(1.0055, "kwd")).toBe(1006);
      expect(toSmallestUnits(-1.0055, "kwd")).toBe(-1006);
      expect(toSmallestUnits(-1.5, "mmk")).toBe(-2);
      expect(toSmallestUnits(1.5, "mmk")).toBe(2);
      expect(toSmallestUnits(100.5, "jpy")).toBe(101);
      expect(toSmallestUnits(-100.5, "jpy")).toBe(-101);
      expect(toMajorUnits(10000.6, "mmk")).toBe(10001);
      expect(toMajorUnits(-1.5, "mmk")).toBe(-2);
      expect(Object.is(toSmallestUnits(-0.4, "mmk"), 0)).toBe(true);
    });

    it("returns positive 0 for zero, negative zero, and non-finite inputs", () => {
      expect(Object.is(toMajorUnits(0, "usd"), 0)).toBe(true);
      expect(Object.is(toMajorUnits(-0, "usd"), 0)).toBe(true);
      expect(toMajorUnits(Number.NaN, "usd")).toBe(0);
      expect(Object.is(toSmallestUnits(0, "usd"), 0)).toBe(true);
      expect(Object.is(toSmallestUnits(-0, "usd"), 0)).toBe(true);
      expect(toSmallestUnits(Number.POSITIVE_INFINITY, "usd")).toBe(0);
    });
  });

  describe("calculatePercentageDiscount", () => {
    it("calculates rounded integer minor unit discounts and clamps to [0, amountMinor]", () => {
      expect(calculatePercentageDiscount(1000, 20)).toBe(200);
      expect(calculatePercentageDiscount(999, 10)).toBe(100);
      expect(calculatePercentageDiscount(1999, 15)).toBe(300);
      expect(calculatePercentageDiscount(1, 50)).toBe(1);
      expect(calculatePercentageDiscount(3, 50)).toBe(2);
      expect(calculatePercentageDiscount(1005, 10)).toBe(101);
      expect(calculatePercentageDiscount(1000, 100)).toBe(1000);
      expect(calculatePercentageDiscount(1000, 150)).toBe(1000);
    });

    it("returns 0 for non-positive or non-finite inputs", () => {
      expect(calculatePercentageDiscount(1000, 0)).toBe(0);
      expect(calculatePercentageDiscount(1000, -10)).toBe(0);
      expect(calculatePercentageDiscount(0, 25)).toBe(0);
      expect(calculatePercentageDiscount(-500, 25)).toBe(0);
      expect(calculatePercentageDiscount(Number.NaN, 20)).toBe(0);
      expect(calculatePercentageDiscount(1000, Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe("formatMoney", () => {
    it("formats symbol style deterministically across 0, 2, and 3 decimal currencies", () => {
      expect(formatMoney(999, "usd")).toBe("$9.99");
      expect(formatMoney(129900, "usd")).toBe("$1,299.00");
      expect(formatMoney(0, "usd")).toBe("$0.00");
      expect(formatMoney(1500, "sgd")).toBe("S$15.00");
      expect(formatMoney(10000, "mmk")).toBe("Ks 10,000");
      expect(formatMoney(500, "jpy")).toBe("¥500");
      expect(formatMoney(1500, "kwd")).toBe("KWD 1.500");
      expect(formatMoney(1005, "kwd")).toBe("KWD 1.005");
      expect(formatMoney(-999, "usd")).toBe("-$9.99");
    });

    it("formats code style deterministically", () => {
      expect(formatMoney(999, "usd", { style: "code" })).toBe("USD 9.99");
      expect(formatMoney(1500, "sgd", { style: "code" })).toBe("SGD 15.00");
      expect(formatMoney(10000, "mmk", { style: "code" })).toBe("MMK 10,000");
      expect(formatMoney(500, "jpy", { style: "code" })).toBe("JPY 500");
      expect(formatMoney(1500, "kwd", { style: "code" })).toBe("KWD 1.500");
      expect(formatMoney(-999, "usd", { style: "code" })).toBe("-USD 9.99");
    });

    it("handles negative zero, negative half-rounding, non-finite inputs, and unknown currency codes safely", () => {
      expect(formatMoney(-0, "usd")).toBe("$0.00");
      expect(formatMoney(-1.5, "mmk")).toBe("-Ks 2");
      expect(formatMoney(-0.4, "mmk")).toBe("Ks 0");
      expect(formatMoney(Number.NaN, "usd")).toBe("$0.00");
      expect(formatMoney(Number.POSITIVE_INFINITY, "usd")).toBe("$0.00");
      expect(formatMoney(500, "invalid_code")).toBe("INVALID_CODE 5.00");
      expect(formatMoney(10000, "mmk")).not.toContain("\u00a0");
    });
  });

  describe("formatMajorMoney", () => {
    it("formats major units with default and explicit decimals", () => {
      expect(formatMajorMoney(1299, "usd")).toBe("$1,299.00");
      expect(formatMajorMoney(1299.5, "usd", { decimals: 0 })).toBe("$1,300");
      expect(formatMajorMoney(0.002646, "usd", { decimals: 6 })).toBe(
        "$0.002646",
      );
      expect(formatMajorMoney(10000, "mmk")).toBe("Ks 10,000");
      expect(formatMajorMoney(1.5, "kwd")).toBe("KWD 1.500");
      expect(formatMajorMoney(-12.5, "usd")).toBe("-$12.50");
      expect(formatMajorMoney(-12.5, "usd", { style: "code" })).toBe(
        "-USD 12.50",
      );
    });

    it("rounds half-away-from-zero boundaries without float drift", () => {
      expect(formatMajorMoney(1.005, "usd")).toBe("$1.01");
      expect(formatMajorMoney(-1.005, "usd")).toBe("-$1.01");
      expect(formatMajorMoney(35.855, "usd")).toBe("$35.86");
      expect(formatMajorMoney(0.145, "usd")).toBe("$0.15");
      expect(formatMajorMoney(1.0055, "kwd")).toBe("KWD 1.006");
      expect(formatMajorMoney(-1.0055, "kwd")).toBe("-KWD 1.006");
      expect(formatMajorMoney(100.5, "jpy")).toBe("¥101");
      expect(formatMajorMoney(-100.5, "jpy")).toBe("-¥101");
    });

    it("suppresses negative sign when rounded value is zero and handles non-finite inputs", () => {
      expect(formatMajorMoney(-0, "usd")).toBe("$0.00");
      expect(formatMajorMoney(-0.001, "usd", { decimals: 2 })).toBe("$0.00");
      expect(formatMajorMoney(Number.NaN, "usd")).toBe("$0.00");
      expect(formatMajorMoney(12.34, "usd", { decimals: -2 })).toBe("$12");
    });
  });

  describe("formatPriceFeedback", () => {
    it("formats live admin price feedback across 0, 2, and 3 decimal currencies", () => {
      expect(formatPriceFeedback(10.5, "usd")).toBe(
        "$10.50 USD (1,050 cents)",
      );
      expect(formatPriceFeedback(12, "sgd")).toBe(
        "S$12.00 SGD (1,200 cents)",
      );
      expect(formatPriceFeedback(5000, "mmk")).toBe(
        "Ks 5,000 MMK (5,000 units)",
      );
      expect(formatPriceFeedback(500, "jpy")).toBe("¥500 JPY (500 units)");
      expect(formatPriceFeedback(1.5, "kwd")).toBe("KWD 1.500 (1,500 cents)");
      expect(formatPriceFeedback(10, "gbp")).toBe("£10.00 GBP (1,000 pence)");
      expect(formatPriceFeedback(1.005, "usd")).toBe("$1.01 USD (101 cents)");
    });
  });
});
