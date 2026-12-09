// src/modules/admin/log/utils/formatLogForAi.test.ts
import { describe, expect, it, vi, afterEach } from "vitest";
import type { IAdminLog } from "../types";
import { copyTextToClipboard, formatLogForAi } from "./formatLogForAi";

describe("formatLogForAi", () => {
  const baseLog: IAdminLog = {
    id: "a62a635b-01a6-4e2f-b2ae-94439fa2184a",
    message: "Null check operator used on a null value",
    severity: "error",
    platform: "ios",
    environment: "production",
    app_version: "1.0.0",
    os: "iOS",
    os_version: "18.2",
    device: "Apple Device",
    browser: null,
    user_agent: "Dart/3.6 (dart:io)",
    method: "APP_EVENT",
    url: "/signup-info",
    stack_trace: [
      "#0 AnimationController.stop (package:flutter/src/animation/animation_controller.dart:894)",
      "#1 AnimationController.reset (package:flutter/src/animation/animation_controller.dart:401)",
    ],
    metadata: {
      app_version: "1.0.0",
      component: "SignupInfoScreen",
    },
    local_storage_keys: ["token", "locale"],
    session_storage_keys: ["draft_id"],
    cookies: { session_id: "secret-value" },
    occurrence_count: 1,
    resolved_at: null,
    last_occurred_at: "2026-12-09T09:07:42Z",
    created_at: "2026-12-09T09:07:42Z",
    updated_at: "2026-12-09T09:07:42Z",
  };

  it("formats complete diagnostic context for AI without exposing cookie values", () => {
    const report = formatLogForAi(baseLog);

    expect(report).toContain("# Client Error Report");
    expect(report).toContain("- Message: Null check operator used on a null value");
    expect(report).toContain("- Severity: error");
    expect(report).toContain("- Status: Unresolved");
    expect(report).toContain("- Occurrences: 1");
    expect(report).toContain("- Log ID: a62a635b-01a6-4e2f-b2ae-94439fa2184a");
    expect(report).toContain("- Action / Method: APP_EVENT");
    expect(report).toContain("- URL / Route: /signup-info");
    expect(report).toContain("- Platform: ios");
    expect(report).toContain("- Environment: production");
    expect(report).toContain("- App Version: 1.0.0");
    expect(report).toContain("- OS: iOS 18.2");
    expect(report).toContain("- Device: Apple Device");
    expect(report).toContain("- User Agent: Dart/3.6 (dart:io)");
    expect(report).toContain("```text\n#0 AnimationController.stop");
    expect(report).toContain("## Metadata Snapshot");
    expect(report).toContain('"component": "SignupInfoScreen"');
    expect(report).toContain("- Local Storage Keys: token, locale");
    expect(report).toContain("- Session Storage Keys: draft_id");
    expect(report).toContain("- Cookie Keys: session_id");
    expect(report).not.toContain("secret-value");
  });

  it("includes resolved metadata and omits empty optional sections", () => {
    const minimalResolved: IAdminLog = {
      id: "log-2",
      message: "Minor warning",
      severity: "warning",
      occurrence_count: 4,
      resolved_at: "2026-12-09T10:00:00Z",
      resolved_by_name: "Admin User",
      stack_trace: [],
      metadata: {},
      created_at: "2026-12-09T08:00:00Z",
      updated_at: "2026-12-09T10:00:00Z",
    };

    const report = formatLogForAi(minimalResolved);

    expect(report).toContain(
      "- Status: Resolved (at 2026-12-09T10:00:00Z by Admin User)",
    );
    expect(report).not.toContain("## Stack Trace");
    expect(report).not.toContain("## Metadata Snapshot");
    expect(report).not.toContain("## Storage & Cookies Keys");
    expect(report).not.toContain("- User Agent:");
  });
});

describe("copyTextToClipboard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("copies text via navigator.clipboard.writeText when available", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    const ok = await copyTextToClipboard("hello ai");

    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello ai");
  });

  it("returns false cleanly when clipboard and DOM fallback are unavailable", async () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", undefined);

    const ok = await copyTextToClipboard("hello ai");

    expect(ok).toBe(false);
  });
});
