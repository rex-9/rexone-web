import { describe, expect, it } from "vitest";
import {
  computeDropdownPanelPosition,
  DROPDOWN_SEARCH_AUTO_THRESHOLD,
  filterDropdownOptions,
  getNextEnabledOptionIndex,
  groupDropdownOptions,
  shouldEnableDropdownSearch,
  type IDropdownOption,
} from "./Dropdown";

const SAMPLE_OPTIONS: IDropdownOption[] = [
  { value: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", group: "Gemini" },
  { value: "gemini-3.8-flash", label: "Gemini 3.8 Flash", group: "Gemini" },
  { value: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", group: "Gemini" },
  { value: "deepseek-chat", label: "DeepSeek Chat", group: "DeepSeek", disabled: true },
  { value: "deepseek-reasoner", label: "DeepSeek Reasoner", group: "DeepSeek" },
];

describe("Dropdown helpers", () => {
  it("enables search automatically at threshold for single-select and honors explicit prop", () => {
    expect(shouldEnableDropdownSearch(DROPDOWN_SEARCH_AUTO_THRESHOLD - 1, undefined, false)).toBe(false);
    expect(shouldEnableDropdownSearch(DROPDOWN_SEARCH_AUTO_THRESHOLD, undefined, false)).toBe(true);
    expect(shouldEnableDropdownSearch(3, true, false)).toBe(true);
    expect(shouldEnableDropdownSearch(20, false, false)).toBe(false);
    expect(shouldEnableDropdownSearch(20, true, true)).toBe(false);
  });

  it("filters options case-insensitively across label, value, and group", () => {
    expect(filterDropdownOptions(SAMPLE_OPTIONS, "")).toHaveLength(5);
    expect(filterDropdownOptions(SAMPLE_OPTIONS, "hydrogen").map((o) => o.value)).toEqual([
      "gemini-4-hydrogen",
    ]);
    expect(filterDropdownOptions(SAMPLE_OPTIONS, "3.8").map((o) => o.value)).toEqual([
      "gemini-3.8-flash",
    ]);
    expect(filterDropdownOptions(SAMPLE_OPTIONS, "deepseek").map((o) => o.value)).toEqual([
      "deepseek-chat",
      "deepseek-reasoner",
    ]);
    expect(filterDropdownOptions(SAMPLE_OPTIONS, "nonexistent")).toEqual([]);
  });

  it("groups options when group metadata is present", () => {
    const grouped = groupDropdownOptions(SAMPLE_OPTIONS);
    expect(grouped).not.toBeNull();
    expect(grouped?.map(([name]) => name)).toEqual(["Gemini", "DeepSeek"]);
    expect(
      groupDropdownOptions([{ value: "a", label: "A" }]),
    ).toBeNull();
  });

  it("positions panel below trigger by default and flips above near bottom viewport edge", () => {
    const bottomPlaced = computeDropdownPanelPosition(
      { top: 100, bottom: 140, left: 40, width: 280 },
      { width: 1280, height: 800 },
    );
    expect(bottomPlaced.placement).toBe("bottom");
    expect(bottomPlaced.top).toBe(146);
    expect(bottomPlaced.width).toBe(280);

    const topPlaced = computeDropdownPanelPosition(
      { top: 680, bottom: 720, left: 1120, width: 200 },
      { width: 1280, height: 800 },
    );
    expect(topPlaced.placement).toBe("top");
    expect(topPlaced.bottom).toBe(126);
    expect(topPlaced.left).toBe(1052);
    expect(topPlaced.width).toBe(220);
  });

  it("cycles enabled option indices while skipping disabled entries", () => {
    expect(getNextEnabledOptionIndex(SAMPLE_OPTIONS, 2, 1)).toBe(4);
    expect(getNextEnabledOptionIndex(SAMPLE_OPTIONS, 4, 1)).toBe(0);
    expect(getNextEnabledOptionIndex(SAMPLE_OPTIONS, 4, -1)).toBe(2);
    expect(getNextEnabledOptionIndex(SAMPLE_OPTIONS, -1, 1)).toBe(0);
    expect(
      getNextEnabledOptionIndex(
        [{ value: "x", label: "X", disabled: true }],
        -1,
        1,
      ),
    ).toBe(-1);
  });
});
