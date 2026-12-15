// src/modules/admin/settings/settings.controller.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import SettingsController from "./settings.controller";
import SettingsService from "./settings.service";

vi.mock("./settings.service", () => ({
  default: {
    getSettings: vi.fn(),
    getSetting: vi.fn(),
    updateSetting: vi.fn(),
    resetSetting: vi.fn(),
    syncSettings: vi.fn(),
  },
}));

describe("SettingsController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getSettings", () => {
    it("returns parsed settings and category metadata on success", async () => {
      vi.mocked(SettingsService.getSettings).mockResolvedValue({
        data: {
          status: { code: 200, success: true, message: "Fetched" },
          data: [
            {
              id: "set_1",
              type: "setting",
              attributes: {
                id: "set_1",
                key: "ai.default_provider",
                category: "ai",
                label: "Default AI Provider",
                description: "Primary LLM provider used across chat routes.",
                value_type: "string",
                value: "deepseek",
                default_value: "deepseek",
                allowed_values: ["deepseek", "gemini"],
                is_public: false,
                typed_value: "deepseek",
                customized: false,
                created_at: "2026-12-07T00:00:00Z",
                updated_at: "2026-12-07T00:00:00Z",
              },
            },
          ],
          meta: {
            categories: ["general", "ai"],
            integrations: [
              {
                key: "ai.anthropic",
                category: "ai",
                label: "Anthropic",
                active: false,
                configured: false,
                missing_env_keys: ["ANTHROPIC_API_KEY"],
                setting_keys: ["ai.anthropic_base_url", "ai.anthropic_model"],
              },
            ],
          },
        },
      } as never);

      const result = await SettingsController.getSettings();

      expect(result.success).toBe(true);
      expect(result.settings).toHaveLength(1);
      expect(result.settings[0].key).toBe("ai.default_provider");
      expect(result.categories).toEqual(["general", "ai"]);
      expect(result.integrations).toHaveLength(1);
      expect(result.integrations[0].configured).toBe(false);
      expect(result.integrations[0].missing_env_keys).toEqual([
        "ANTHROPIC_API_KEY",
      ]);
    });

    it("returns error when fetching fails", async () => {
      vi.mocked(SettingsService.getSettings).mockResolvedValue({
        data: {
          status: { code: 403, success: false, message: "Forbidden", error: "Permission denied" },
          data: null,
        },
      } as never);

      const result = await SettingsController.getSettings();

      expect(result.success).toBe(false);
      expect(result.settings).toEqual([]);
      expect(result.error).toBe("Permission denied");
    });
  });

  describe("updateSetting", () => {
    it("updates a setting value and returns the serialized record", async () => {
      vi.mocked(SettingsService.updateSetting).mockResolvedValue({
        data: {
          status: { code: 200, success: true, message: "Updated" },
          data: {
            id: "set_1",
            type: "setting",
            attributes: {
              id: "set_1",
              key: "media.video_crf",
              category: "media",
              label: "Video CRF",
              description: "Constant Rate Factor.",
              value_type: "integer",
              value: "21",
              default_value: "23",
              allowed_values: [],
              is_public: false,
              typed_value: 21,
              customized: true,
              created_at: "2026-12-07T00:00:00Z",
              updated_at: "2026-12-07T00:05:00Z",
            },
          },
        },
      } as never);

      const result = await SettingsController.updateSetting("set_1", "21");

      expect(SettingsService.updateSetting).toHaveBeenCalledWith("set_1", { value: "21" });
      expect(result.success).toBe(true);
      expect(result.setting?.typed_value).toBe(21);
      expect(result.setting?.customized).toBe(true);
    });

    it("surfaces validation errors on invalid values", async () => {
      vi.mocked(SettingsService.updateSetting).mockResolvedValue({
        data: {
          status: {
            code: 422,
            success: false,
            message: "Update failed",
            error: "Value must be a valid whole integer",
          },
          data: null,
        },
      } as never);

      const result = await SettingsController.updateSetting("set_1", "abc");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Value must be a valid whole integer");
    });
  });

  describe("resetSetting", () => {
    it("resets a customized setting back to its default value", async () => {
      vi.mocked(SettingsService.resetSetting).mockResolvedValue({
        data: {
          status: { code: 200, success: true, message: "Reset" },
          data: {
            id: "set_1",
            type: "setting",
            attributes: {
              id: "set_1",
              key: "media.video_crf",
              category: "media",
              label: "Video CRF",
              description: "Constant Rate Factor.",
              value_type: "integer",
              value: "23",
              default_value: "23",
              allowed_values: [],
              is_public: false,
              typed_value: 23,
              customized: false,
              created_at: "2026-12-07T00:00:00Z",
              updated_at: "2026-12-07T00:10:00Z",
            },
          },
        },
      } as never);

      const result = await SettingsController.resetSetting("set_1");

      expect(SettingsService.resetSetting).toHaveBeenCalledWith("set_1");
      expect(result.success).toBe(true);
      expect(result.setting?.value).toBe("23");
      expect(result.setting?.customized).toBe(false);
    });
  });

  describe("syncSettings", () => {
    it("syncs registry defaults and returns updated settings with count", async () => {
      vi.mocked(SettingsService.syncSettings).mockResolvedValue({
        data: {
          status: { code: 200, success: true, message: "Synced" },
          data: [
            {
              id: "set_1",
              type: "setting",
              attributes: {
                id: "set_1",
                key: "ai.default_provider",
                category: "ai",
                label: "Default AI Provider",
                description: "Primary LLM provider used across chat routes.",
                value_type: "string",
                value: "gemini",
                default_value: "gemini",
                allowed_values: ["deepseek", "gemini"],
                is_public: false,
                typed_value: "gemini",
                customized: false,
                created_at: "2026-12-07T00:00:00Z",
                updated_at: "2026-12-07T00:10:00Z",
              },
            },
          ],
          meta: {
            synced_count: 1,
            categories: ["general", "ai"],
            integrations: [],
          },
        },
      } as never);

      const result = await SettingsController.syncSettings();

      expect(SettingsService.syncSettings).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.syncedCount).toBe(1);
      expect(result.settings).toHaveLength(1);
      expect(result.settings[0].value).toBe("gemini");
    });

    it("returns error when sync fails", async () => {
      vi.mocked(SettingsService.syncSettings).mockResolvedValue({
        data: {
          status: {
            code: 403,
            success: false,
            message: "Forbidden",
            error: "Permission denied",
          },
          data: null,
        },
      } as never);

      const result = await SettingsController.syncSettings();

      expect(result.success).toBe(false);
      expect(result.syncedCount).toBe(0);
      expect(result.settings).toEqual([]);
      expect(result.error).toBe("Permission denied");
    });
  });
});
