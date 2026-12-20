import { describe, expect, it } from "vitest";
import {
  SETTING_DIFF_FROM_SENTINEL,
  SETTING_DIFF_TO_SENTINEL,
  splitSettingChangeTemplate,
} from "./settingDiff.helper";

describe("splitSettingChangeTemplate", () => {
  it("splits an English template into text, before, and after segments", () => {
    const template = `Change Confirmation Code Window (auth.confirm_code_within_seconds) from ${SETTING_DIFF_FROM_SENTINEL} to ${SETTING_DIFF_TO_SENTINEL}?`;
    const segments = splitSettingChangeTemplate(template, "600", "6000");

    expect(segments).toEqual([
      {
        type: "text",
        value: "Change Confirmation Code Window (auth.confirm_code_within_seconds) from ",
      },
      { type: "from", value: "600" },
      { type: "text", value: " to " },
      { type: "to", value: "6000" },
      { type: "text", value: "?" },
    ]);
  });

  it("handles Burmese word order and reversed placeholder positions", () => {
    const template = `မူလတန်ဖိုး ${SETTING_DIFF_TO_SENTINEL} ဖြင့် လက်ရှိ ${SETTING_DIFF_FROM_SENTINEL} ကို အစားထိုးမလား?`;
    const segments = splitSettingChangeTemplate(template, "6000", "600");

    expect(segments).toEqual([
      { type: "text", value: "မူလတန်ဖိုး " },
      { type: "to", value: "600" },
      { type: "text", value: " ဖြင့် လက်ရှိ " },
      { type: "from", value: "6000" },
      { type: "text", value: " ကို အစားထိုးမလား?" },
    ]);
  });

  it("preserves regex-special characters and empty placeholder labels safely", () => {
    const template = `Update from ${SETTING_DIFF_FROM_SENTINEL} to ${SETTING_DIFF_TO_SENTINEL}?`;
    const segments = splitSettingChangeTemplate(
      template,
      "(empty)",
      "https://api.example.com/v1?a=1&b=$2",
    );

    expect(segments[1]).toEqual({ type: "from", value: "(empty)" });
    expect(segments[3]).toEqual({
      type: "to",
      value: "https://api.example.com/v1?a=1&b=$2",
    });
  });

  it("returns plain text segment when no sentinels are present", () => {
    expect(splitSettingChangeTemplate("Confirm change?", "1", "2")).toEqual([
      { type: "text", value: "Confirm change?" },
    ]);
  });
});
