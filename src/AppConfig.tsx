// src/AppConfig.tsx
// ==============================================================================
// RexOne Web Centralized Application Configuration (Law U2 & Law U12)
// ==============================================================================
// Zero Fallback Security Boot Guard: Environment variables must be explicitly
// defined across all environments (dev, UAT, production). Missing variables
// halt execution immediately with clear diagnostic logs.
// ==============================================================================

function requireEnv(key: string): string {
  const value = (import.meta.env[key] as string | undefined)?.trim();
  if (value && value.length > 0) {
    return value;
  }

  const errorMessage = `Missing required environment variable '${key}'. Please define it in your .env file.`;
  console.error(errorMessage);
  throw new Error(errorMessage);
}

function optionalEnv(key: string): string {
  return (import.meta.env[key] as string | undefined)?.trim() || "";
}

export interface IBrandWordmarkParts {
  primary: string;
  accent: string;
}

/**
 * Splits a display brand name into leading and accented wordmark segments.
 * Multi-word names accent the final word; single-word PascalCase names
 * (for example "RexOne") split at the last lowercase-to-uppercase boundary.
 */
export function splitBrandWordmark(brandName: string): IBrandWordmarkParts {
  const normalized = brandName.trim().replace(/\s+/g, " ");
  if (!normalized) {
    return { primary: "", accent: "" };
  }

  const words = normalized.split(" ");
  if (words.length > 1) {
    return {
      primary: words.slice(0, -1).join(" "),
      accent: words[words.length - 1],
    };
  }

  const singleWord = words[0];
  let splitIndex = -1;
  for (let index = 1; index < singleWord.length; index += 1) {
    const previousChar = singleWord[index - 1];
    const currentChar = singleWord[index];
    const isPreviousLower = previousChar >= "a" && previousChar <= "z";
    const isCurrentUpper = currentChar >= "A" && currentChar <= "Z";
    if (isPreviousLower && isCurrentUpper) {
      splitIndex = index;
    }
  }

  if (splitIndex > 0) {
    return {
      primary: singleWord.slice(0, splitIndex),
      accent: singleWord.slice(splitIndex),
    };
  }

  return { primary: singleWord, accent: "" };
}

class AppConfig {
  static readonly IS_DEV = Boolean(import.meta.env.DEV);
  static readonly NODE_ENV = import.meta.env.NODE_ENV;

  // Canonical 2-Constant Brand SSOT:
  // 1. APP_NAME: Human-facing display brand name (UI copy, titles, locales).
  // 2. APP_SLUG: Technical brand identifier (cache keys, deep links, origins, filenames).
  static readonly APP_NAME = optionalEnv("VITE_REACT_APP_NAME") || "RexOne";
  static readonly APP_SLUG = optionalEnv("VITE_APP_SLUG") || "rexone";

  // Defaults to APP_SLUG so display rebranding never breaks native deep links.
  static readonly APP_DEEP_LINK_SCHEME =
    optionalEnv("VITE_APP_DEEP_LINK_SCHEME") || AppConfig.APP_SLUG;

  // Public OAuth Credentials
  static readonly GOOGLE_CLIENT_ID = optionalEnv(
    "VITE_REACT_APP_GOOGLE_CLIENT_ID",
  );

  // Core API & Web Networking (Strict - Zero Fallback in all environments)
  static readonly SERVER_BASE_URL = requireEnv(
    "VITE_REACT_APP_SERVER_BASE_URL",
  );
  static readonly CLIENT_BASE_URL = requireEnv(
    "VITE_REACT_APP_CLIENT_BASE_URL",
  );
  static readonly SERVER_WS_BASE_URL = requireEnv(
    "VITE_REACT_APP_SERVER_WS_BASE_URL",
  );

  static readonly FROM_EMAIL = requireEnv("VITE_REACT_APP_FROM_EMAIL");

  // Firebase Configuration
  static readonly FIREBASE = {
    apiKey: optionalEnv("VITE_FIREBASE_API_KEY"),
    authDomain: optionalEnv("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: optionalEnv("VITE_FIREBASE_PROJECT_ID"),
    appId: optionalEnv("VITE_FIREBASE_APP_ID"),
    measurementId: optionalEnv("VITE_FIREBASE_MEASUREMENT_ID"),
  };

  // Media upload limits
  static readonly MEDIA_MAX_NON_VIDEO_SIZE_MB = Number(
    import.meta.env.VITE_MEDIA_MAX_NON_VIDEO_SIZE_MB || 10,
  );
  static readonly MEDIA_MAX_VIDEO_SIZE_MB = Number(
    import.meta.env.VITE_MEDIA_MAX_VIDEO_SIZE_MB || 300,
  );
  static readonly MEDIA_MAX_FILE_COUNT = Number(
    import.meta.env.VITE_MEDIA_MAX_FILE_COUNT || 30,
  );
}

export default AppConfig;
