// src/AppConfig.test.ts

import { afterEach, describe, expect, it, vi } from "vitest";
import AppConfig, { splitBrandWordmark } from "./AppConfig";
import { AppLocales, i18n, t } from "./locales";
import { NOTIFICATION_ROUTE_ORIGIN } from "./modules/notification/helpers/notificationRoute.helper";
import { REACT_QUERY_CACHE_KEY } from "./services/queryClient";

describe("AppConfig 2-Constant Brand SSOT", () => {
  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.resetModules();
    if (i18n.language !== "en") {
      await i18n.changeLanguage("en");
    }
  });

  it("exposes canonical default brand constants and derives slug-backed identifiers from APP_SLUG", () => {
    expect(AppConfig.APP_NAME).toBe("RexOne");
    expect(AppConfig.APP_SLUG).toBe("rexone");
    expect(AppConfig.APP_DEEP_LINK_SCHEME).toBe("rexone");
    expect(REACT_QUERY_CACHE_KEY).toBe("rexone_react_query_cache");
    expect(NOTIFICATION_ROUTE_ORIGIN).toBe("https://notification.rexone.local");
  });

  it("keeps APP_SLUG and APP_DEEP_LINK_SCHEME decoupled when APP_NAME changes", async () => {
    vi.stubEnv("VITE_REACT_APP_NAME", "Custom Display Brand");
    vi.stubEnv("VITE_APP_SLUG", "");
    vi.stubEnv("VITE_APP_DEEP_LINK_SCHEME", "");
    vi.resetModules();

    const { default: RebrandedConfig } = await import("./AppConfig");

    expect(RebrandedConfig.APP_NAME).toBe("Custom Display Brand");
    expect(RebrandedConfig.APP_SLUG).toBe("rexone");
    expect(RebrandedConfig.APP_DEEP_LINK_SCHEME).toBe("rexone");
  });

  it("supports explicit VITE_APP_SLUG and VITE_APP_DEEP_LINK_SCHEME overrides and APP_NAME fallback", async () => {
    vi.stubEnv("VITE_REACT_APP_NAME", "   ");
    vi.stubEnv("VITE_APP_SLUG", "customslug");
    vi.stubEnv("VITE_APP_DEEP_LINK_SCHEME", "");
    vi.resetModules();

    const { default: SlugConfig } = await import("./AppConfig");
    expect(SlugConfig.APP_NAME).toBe("RexOne");
    expect(SlugConfig.APP_SLUG).toBe("customslug");
    expect(SlugConfig.APP_DEEP_LINK_SCHEME).toBe("customslug");

    vi.stubEnv("VITE_APP_DEEP_LINK_SCHEME", "customscheme");
    vi.resetModules();

    const { default: SchemeConfig } = await import("./AppConfig");
    expect(SchemeConfig.APP_SLUG).toBe("customslug");
    expect(SchemeConfig.APP_DEEP_LINK_SCHEME).toBe("customscheme");
  });

  it("splits display brand names into primary and accent wordmark parts", () => {
    expect(splitBrandWordmark("RexOne")).toEqual({
      primary: "Rex",
      accent: "One",
    });
    expect(splitBrandWordmark("MeritMoon")).toEqual({
      primary: "Merit",
      accent: "Moon",
    });
    expect(splitBrandWordmark("Atomic Note")).toEqual({
      primary: "Atomic",
      accent: "Note",
    });
    expect(splitBrandWordmark("Atomic Note Pro")).toEqual({
      primary: "Atomic Note",
      accent: "Pro",
    });
    expect(splitBrandWordmark("  Rex   One  ")).toEqual({
      primary: "Rex",
      accent: "One",
    });
    expect(splitBrandWordmark("Rexone")).toEqual({
      primary: "Rexone",
      accent: "",
    });
    expect(splitBrandWordmark("REXONE")).toEqual({
      primary: "REXONE",
      accent: "",
    });
    expect(splitBrandWordmark("   ")).toEqual({
      primary: "",
      accent: "",
    });
  });

  it("interpolates {{appName}} automatically via i18next defaultVariables across locales", async () => {
    await i18n.changeLanguage("en");
    expect(t(AppLocales.Auth.Initial.Title)).toBe("Welcome to RexOne");
    expect(t(AppLocales.Feedback.Description)).toBe(
      "We value your thoughts and ideas to help improve RexOne.",
    );
    expect(t(AppLocales.Payment.MobileReturnCta)).toBe("Return to RexOne");
    expect(t(AppLocales.Admin.Notifications.Labels.CtaTextPlaceholder)).toBe(
      "e.g. Open RexOne, Verify Email, Continue",
    );
    expect(t(AppLocales.Admin.Notifications.Preview.TapToOpen)).toBe(
      "Tap to open in RexOne",
    );
    expect(t(AppLocales.Admin.Notifications.Preview.EmailFooter)).toContain(
      "RexOne Ecosystem",
    );
    expect(
      t(AppLocales.Admin.Notifications.Templates.Dialog.InAppBodyPlaceholder),
    ).toBe("e.g. Hey {{user_name}}, thanks for joining RexOne!");
    expect(
      t(AppLocales.Auth.Initial.Title, { appName: "Custom Brand" }),
    ).toBe("Welcome to Custom Brand");

    await i18n.changeLanguage("my");
    expect(t(AppLocales.Auth.Initial.Title)).toBe("RexOne မှ ကြိုဆိုပါသည်");
    expect(t(AppLocales.Feedback.Description)).toBe(
      "RexOne ပိုမိုကောင်းမွန်စေရန် သင့်အကြံပြုချက်ကို ကြိုဆိုပါသည်။",
    );
    expect(t(AppLocales.Payment.MobileReturnCta)).toBe("RexOne သို့ ပြန်သွားမည်");
    expect(t(AppLocales.Admin.Notifications.Preview.TapToOpen)).toBe(
      "RexOne တွင် ဖွင့်ကြည့်ရန် နှိပ်ပါ",
    );
  });
});
