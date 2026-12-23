// src/helpers/money.helper.ts

export const DEFAULT_CURRENCY = "usd";

export const ZERO_DECIMAL_CURRENCIES: ReadonlySet<string> = new Set([
  "bif",
  "clp",
  "djf",
  "gnf",
  "jpy",
  "kmf",
  "krw",
  "mga",
  "mmk",
  "pyg",
  "rwf",
  "ugx",
  "vnd",
  "vuv",
  "xaf",
  "xof",
  "xpf",
]);

export const THREE_DECIMAL_CURRENCIES: ReadonlySet<string> = new Set([
  "bhd",
  "jod",
  "kwd",
  "omr",
  "tnd",
]);

export type TMoneyFormatStyle = "symbol" | "code";

export interface IFormatMoneyOptions {
  style?: TMoneyFormatStyle;
}

export interface IFormatMajorMoneyOptions {
  style?: TMoneyFormatStyle;
  decimals?: number;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  usd: "$",
  sgd: "S$",
  eur: "€",
  gbp: "£",
  jpy: "¥",
  mmk: "Ks",
  aud: "A$",
  cad: "C$",
  hkd: "HK$",
  thb: "฿",
  inr: "₹",
  krw: "₩",
  vnd: "₫",
};

export const normalizeCurrency = (currency?: string | null): string => {
  const cleaned = (currency || DEFAULT_CURRENCY).trim().toLowerCase();
  return cleaned || DEFAULT_CURRENCY;
};

export const isZeroDecimalCurrency = (currency?: string | null): boolean =>
  ZERO_DECIMAL_CURRENCIES.has(normalizeCurrency(currency));

export const isThreeDecimalCurrency = (currency?: string | null): boolean =>
  THREE_DECIMAL_CURRENCIES.has(normalizeCurrency(currency));

export const getCurrencyDecimals = (currency?: string | null): 0 | 2 | 3 => {
  const code = normalizeCurrency(currency);
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 3;
  return 2;
};

export const getCurrencyDivisor = (currency?: string | null): 1 | 100 | 1000 => {
  const decimals = getCurrencyDecimals(currency);
  if (decimals === 0) return 1;
  if (decimals === 3) return 1000;
  return 100;
};

export const getCurrencyStep = (currency?: string | null): number => {
  const decimals = getCurrencyDecimals(currency);
  if (decimals === 0) return 1;
  if (decimals === 3) return 0.001;
  return 0.01;
};

export const getCurrencySymbol = (currency?: string | null): string => {
  const code = normalizeCurrency(currency);
  return CURRENCY_SYMBOLS[code] ?? code.toUpperCase();
};

export const getSubunitName = (currency?: string | null): string => {
  const code = normalizeCurrency(currency);
  if (getCurrencyDecimals(code) === 0) return "units";
  if (code === "gbp") return "pence";
  return "cents";
};

export const formatCurrencyOptionLabel = (currency?: string | null): string => {
  const code = normalizeCurrency(currency);
  const upper = code.toUpperCase();
  const symbol = getCurrencySymbol(code);
  return symbol !== upper ? `${upper} (${symbol})` : upper;
};

const roundHalfAwayFromZero = (value: number): number => {
  if (!Number.isFinite(value) || value === 0) return 0;
  const rounded = Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
  return Object.is(rounded, -0) ? 0 : rounded;
};

export const toMajorUnits = (
  smallestUnits: number,
  currency?: string | null,
): number => {
  if (!Number.isFinite(smallestUnits) || smallestUnits === 0) return 0;
  const decimals = getCurrencyDecimals(currency);
  if (decimals === 0) return roundHalfAwayFromZero(smallestUnits);
  const divisor = getCurrencyDivisor(currency);
  const result = Number((smallestUnits / divisor).toFixed(decimals));
  return Object.is(result, -0) ? 0 : result;
};

export const toSmallestUnits = (
  majorUnits: number,
  currency?: string | null,
): number => {
  if (!Number.isFinite(majorUnits) || majorUnits === 0) return 0;
  const decimals = getCurrencyDecimals(currency);
  if (decimals === 0) {
    return roundHalfAwayFromZero(majorUnits);
  }
  const divisor = getCurrencyDivisor(currency);
  return roundHalfAwayFromZero(Number((majorUnits * divisor).toFixed(6)));
};

export const calculatePercentageDiscount = (
  amountMinor: number,
  percent: number,
): number => {
  if (
    !Number.isFinite(amountMinor) ||
    !Number.isFinite(percent) ||
    amountMinor <= 0 ||
    percent <= 0
  ) {
    return 0;
  }

  const baseMinor = roundHalfAwayFromZero(amountMinor);
  if (baseMinor <= 0) return 0;

  const discount = roundHalfAwayFromZero(
    Number(((baseMinor * percent) / 100).toFixed(6)),
  );
  return Math.min(baseMinor, Math.max(0, discount));
};

const withThousandsSeparator = (wholeDigits: string): string => {
  const isNegative = wholeDigits.startsWith("-");
  const digits = isNegative ? wholeDigits.slice(1) : wholeDigits;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return isNegative ? `-${grouped}` : grouped;
};

const buildMoneyPrefix = (code: string, style: TMoneyFormatStyle): string => {
  if (style === "code") {
    return `${code.toUpperCase()} `;
  }
  const sym = getCurrencySymbol(code);
  const sep = /[A-Za-z]$/.test(sym) ? " " : "";
  return `${sym}${sep}`;
};

export const formatMoney = (
  amountMinor: number,
  currency?: string | null,
  options?: IFormatMoneyOptions,
): string => {
  const code = normalizeCurrency(currency);
  const style = options?.style ?? "symbol";
  const decimals = getCurrencyDecimals(code);
  const divisor = getCurrencyDivisor(code);
  const safeMinor = Number.isFinite(amountMinor)
    ? roundHalfAwayFromZero(amountMinor)
    : 0;
  const isNegative = safeMinor < 0;
  const absMinor = Math.abs(safeMinor);

  const whole = Math.floor(absMinor / divisor);
  const groupedWhole = withThousandsSeparator(String(whole));
  const numberText =
    decimals === 0
      ? groupedWhole
      : `${groupedWhole}.${String(absMinor % divisor).padStart(decimals, "0")}`;
  const sign = isNegative ? "-" : "";
  const prefix = buildMoneyPrefix(code, style);

  return `${sign}${prefix}${numberText}`;
};

export const formatMajorMoney = (
  amountMajor: number,
  currency?: string | null,
  options?: IFormatMajorMoneyOptions,
): string => {
  const code = normalizeCurrency(currency);
  const style = options?.style ?? "symbol";
  const rawDecimals = options?.decimals ?? getCurrencyDecimals(code);
  const resolvedDecimals = Number.isFinite(rawDecimals)
    ? Math.max(0, Math.min(20, Math.floor(rawDecimals)))
    : getCurrencyDecimals(code);
  const safeMajor = Number.isFinite(amountMajor) ? amountMajor : 0;
  const absMajor = Math.abs(safeMajor);
  const scale = resolvedDecimals <= 8 ? 10 ** resolvedDecimals : 0;

  let wholePart: string;
  let fractionPart: string | undefined;
  let isRoundedZero: boolean;

  if (scale > 0 && absMajor * scale < 1e14) {
    const scaled = roundHalfAwayFromZero(Number((absMajor * scale).toFixed(6)));
    isRoundedZero = scaled === 0;
    if (resolvedDecimals === 0) {
      wholePart = String(scaled);
      fractionPart = undefined;
    } else {
      wholePart = String(Math.floor(scaled / scale));
      fractionPart = String(scaled % scale).padStart(resolvedDecimals, "0");
    }
  } else {
    const fixed = absMajor.toFixed(resolvedDecimals);
    [wholePart, fractionPart] = fixed.split(".");
    isRoundedZero = /^0(?:\.0+)?$/.test(fixed);
  }

  const sign = safeMajor < 0 && !isRoundedZero ? "-" : "";
  const groupedWhole = withThousandsSeparator(wholePart);
  const numberText =
    fractionPart !== undefined
      ? `${groupedWhole}.${fractionPart}`
      : groupedWhole;
  const prefix = buildMoneyPrefix(code, style);

  return `${sign}${prefix}${numberText}`;
};

export const formatPriceFeedback = (
  majorAmount: number,
  currency?: string | null,
): string => {
  const code = normalizeCurrency(currency);
  const upper = code.toUpperCase();
  const symbol = getCurrencySymbol(code);
  const formatted = formatMajorMoney(majorAmount, code, { style: "symbol" });
  const smallest = toSmallestUnits(majorAmount, code);
  const subunit = getSubunitName(code);
  const smallestText = withThousandsSeparator(String(smallest));

  if (symbol !== upper) {
    return `${formatted} ${upper} (${smallestText} ${subunit})`;
  }

  return `${formatted} (${smallestText} ${subunit})`;
};
