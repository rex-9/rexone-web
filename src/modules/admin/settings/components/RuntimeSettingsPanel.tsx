// src/modules/admin/settings/components/RuntimeSettingsPanel.tsx

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { iconsLib } from "../../../../assets";
import { useToast } from "../../../../contexts";
import {
  BadgeVariants,
  ButtonTypes,
  ButtonVariants,
  ComponentSizes,
  DropdownSizes,
} from "../../../../design/constants";
import { cn } from "../../../../design/helpers";
import { usePermissions } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import { Admin } from "../..";
import {
  AdminState,
  Badge,
  Button,
  ConfirmDialog,
  CopyButton,
  Dropdown,
  NumberInput,
  TextInput,
  Toggle,
} from "../../components";
import { ADMIN_ACTIONS, ADMIN_RESOURCES } from "../../constants";
import {
  SETTING_CATEGORIES,
  SETTING_CATEGORY_ORDER,
  SETTING_VALUE_TYPES,
} from "../constants";
import type {
  IAdminSetting,
  IAdminSettingIntegrationStatus,
} from "../types";

const CATEGORY_LABEL_KEYS: Record<string, string> = {
  general: AppLocales.Admin.Settings.Runtime.Categories.General,
  auth: AppLocales.Admin.Settings.Runtime.Categories.Auth,
  email: AppLocales.Admin.Settings.Runtime.Categories.Email,
  notification: AppLocales.Admin.Settings.Runtime.Categories.Notification,
  payment: AppLocales.Admin.Settings.Runtime.Categories.Payment,
  ai: AppLocales.Admin.Settings.Runtime.Categories.Ai,
  speech: AppLocales.Admin.Settings.Runtime.Categories.Speech,
  storage: AppLocales.Admin.Settings.Runtime.Categories.Storage,
  media: AppLocales.Admin.Settings.Runtime.Categories.Media,
};

const resolveCategoryLabel = (category: string): string => {
  const key = CATEGORY_LABEL_KEYS[category];
  return key ? t(key) : category;
};

export const RuntimeSettingsPanel: React.FC = () => {
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const { can } = usePermissions();
  const canUpdate = can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.SETTINGS);

  const [settings, setSettings] = useState<IAdminSetting[]>([]);
  const [integrations, setIntegrations] = useState<
    IAdminSettingIntegrationStatus[]
  >([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [activeCategory, setActiveCategory] = useState<string>(
    SETTING_CATEGORIES.ALL,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<IAdminSetting | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    const result = await Admin.SettingsController.getSettings();
    if (result.success) {
      setSettings(result.settings);
      setIntegrations(result.integrations);
      const nextDrafts: Record<string, string> = {};
      result.settings.forEach((item) => {
        nextDrafts[item.id] = item.value ?? "";
      });
      setDrafts(nextDrafts);
    } else {
      setLoadError(
        result.error || t(AppLocales.Admin.Settings.Runtime.LoadErrorTitle),
      );
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    settings.forEach((item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return counts;
  }, [settings]);

  const orderedCategories = useMemo(() => {
    const present = new Set(settings.map((item) => item.category));
    const ordered = SETTING_CATEGORY_ORDER.filter((cat) => present.has(cat));
    const extras = Array.from(present).filter(
      (cat) => !(SETTING_CATEGORY_ORDER as readonly string[]).includes(cat),
    );
    return [...ordered, ...extras];
  }, [settings]);

  const filteredSettings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return settings.filter((item) => {
      if (
        activeCategory !== SETTING_CATEGORIES.ALL &&
        item.category !== activeCategory
      ) {
        return false;
      }

      if (!query) return true;

      return (
        item.key.toLowerCase().includes(query) ||
        item.label.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    });
  }, [settings, activeCategory, searchQuery]);

  const groupedSections = useMemo(() => {
    const groups = new Map<string, IAdminSetting[]>();
    filteredSettings.forEach((item) => {
      const bucket = groups.get(item.category);
      if (bucket) {
        bucket.push(item);
      } else {
        groups.set(item.category, [item]);
      }
    });

    const result: Array<{ category: string; items: IAdminSetting[] }> = [];
    orderedCategories.forEach((category) => {
      const items = groups.get(category);
      if (items && items.length > 0) {
        result.push({ category, items });
      }
    });

    groups.forEach((items, category) => {
      if (!orderedCategories.includes(category)) {
        result.push({ category, items });
      }
    });

    return result;
  }, [filteredSettings, orderedCategories]);

  const unconfiguredByCategory = useMemo(() => {
    const map = new Map<string, IAdminSettingIntegrationStatus[]>();
    integrations.forEach((item) => {
      if (item.configured) return;
      const bucket = map.get(item.category);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(item.category, [item]);
      }
    });
    return map;
  }, [integrations]);

  const unconfiguredBySettingKey = useMemo(() => {
    const map = new Map<string, IAdminSettingIntegrationStatus[]>();
    integrations.forEach((item) => {
      if (item.configured) return;
      item.setting_keys.forEach((settingKey) => {
        const bucket = map.get(settingKey);
        if (bucket) {
          bucket.push(item);
        } else {
          map.set(settingKey, [item]);
        }
      });
    });
    return map;
  }, [integrations]);

  const setDraftValue = useCallback((id: string, value: string) => {
    setDrafts((prev) => ({ ...prev, [id]: value }));
  }, []);

  const replaceSettingRecord = useCallback((updated: IAdminSetting) => {
    setSettings((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    setDrafts((prev) => ({
      ...prev,
      [updated.id]: updated.value ?? "",
    }));
  }, []);

  const handleSave = async (setting: IAdminSetting) => {
    if (!canUpdate || savingId !== null) return;

    const draftValue = drafts[setting.id] ?? "";
    setSavingId(setting.id);

    const result = await Admin.SettingsController.updateSetting(
      setting.id,
      draftValue,
    );

    if (result.success && result.setting) {
      replaceSettingRecord(result.setting);
      showSuccessToast(
        t(AppLocales.Admin.Settings.Runtime.SavedToast, {
          label: result.setting.label,
        }),
      );
    } else {
      showErrorToast(
        result.error || t(AppLocales.Admin.Settings.Runtime.SaveErrorToast),
      );
    }

    setSavingId(null);
  };

  const handleConfirmReset = async () => {
    if (!resetTarget || !canUpdate || isResetting) return;

    setIsResetting(true);
    const result = await Admin.SettingsController.resetSetting(resetTarget.id);

    if (result.success && result.setting) {
      replaceSettingRecord(result.setting);
      showSuccessToast(
        t(AppLocales.Admin.Settings.Runtime.ResetToast, {
          label: result.setting.label,
        }),
      );
      setResetTarget(null);
    } else {
      showErrorToast(
        result.error || t(AppLocales.Admin.Settings.Runtime.SaveErrorToast),
      );
    }

    setIsResetting(false);
  };

  const renderControl = (setting: IAdminSetting) => {
    const draftValue = drafts[setting.id] ?? "";
    const disabled = !canUpdate || savingId === setting.id || isResetting;

    if (setting.value_type === SETTING_VALUE_TYPES.BOOLEAN) {
      const checked = draftValue === "true";
      return (
        <Toggle
          checked={checked}
          disabled={disabled}
          onCheckedChange={(nextChecked) =>
            setDraftValue(setting.id, nextChecked ? "true" : "false")
          }
          label={
            checked
              ? t(AppLocales.Admin.Settings.Runtime.EnabledLabel)
              : t(AppLocales.Admin.Settings.Runtime.DisabledLabel)
          }
        />
      );
    }

    if (setting.allowed_values && setting.allowed_values.length > 0) {
      return (
        <Dropdown
          options={setting.allowed_values.map((option) => ({
            value: option,
            label: option,
          }))}
          value={draftValue}
          onValueChange={(nextValue) => setDraftValue(setting.id, nextValue)}
          disabled={disabled}
          size={DropdownSizes.SM}
        />
      );
    }

    if (
      setting.value_type === SETTING_VALUE_TYPES.INTEGER ||
      setting.value_type === SETTING_VALUE_TYPES.DECIMAL
    ) {
      return (
        <NumberInput
          value={draftValue}
          allowDecimals={setting.value_type === SETTING_VALUE_TYPES.DECIMAL}
          allowNegative={false}
          disabled={disabled}
          onChange={(_num, rawString) => setDraftValue(setting.id, rawString)}
        />
      );
    }

    return (
      <TextInput
        type={setting.value_type === SETTING_VALUE_TYPES.URL ? "url" : "text"}
        value={draftValue}
        disabled={disabled}
        onChange={(event) => setDraftValue(setting.id, event.target.value)}
        placeholder={
          setting.default_value || t(AppLocales.Admin.Settings.Runtime.EmptyValue)
        }
      />
    );
  };

  return (
    <div className="space-y-6">
      {!canUpdate && (
        <div className="rounded-xl border border-info/30 bg-info/10 px-4 py-3 text-body-s text-base-content">
          {t(AppLocales.Admin.Settings.Runtime.ReadOnlyNotice)}
        </div>
      )}

      {/* Search & Category Filter Bar */}
      <div className="space-y-4 rounded-2xl border border-glass-border bg-glass-card p-4 shadow-glass-card backdrop-blur-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <TextInput
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t(AppLocales.Admin.Settings.Runtime.SearchPlaceholder)}
              aria-label={t(AppLocales.Admin.Settings.Runtime.SearchPlaceholder)}
            />
          </div>

          <div className="flex items-center gap-2">
            {searchQuery && (
              <Button
                type={ButtonTypes.BUTTON}
                variant={ButtonVariants.FLAT}
                size={ComponentSizes.SM}
                onClick={() => setSearchQuery("")}
              >
                {t(AppLocales.Admin.Settings.Runtime.Discard)}
              </Button>
            )}
            <Button
              type={ButtonTypes.BUTTON}
              variant={ButtonVariants.GLASS}
              size={ComponentSizes.SM}
              onClick={() => void loadSettings()}
              isLoading={isLoading}
            >
              {t(AppLocales.Admin.Settings.Runtime.Refresh)}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory(SETTING_CATEGORIES.ALL)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-body-s font-medium transition-all",
              activeCategory === SETTING_CATEGORIES.ALL
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-glass-border bg-base-200/40 text-base-content/75 hover:border-primary/30 hover:text-base-content",
            )}
          >
            <span>{t(AppLocales.Admin.Settings.Runtime.AllCategories)}</span>
            <span className="text-caption opacity-70">{settings.length}</span>
          </button>

          {orderedCategories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-body-s font-medium transition-all",
                activeCategory === category
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-glass-border bg-base-200/40 text-base-content/75 hover:border-primary/30 hover:text-base-content",
              )}
            >
              <span>{resolveCategoryLabel(category)}</span>
              <span className="text-caption opacity-70">
                {categoryCounts[category] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {isLoading && settings.length === 0 ? (
        <div className="flex min-h-60 items-center justify-center rounded-2xl border border-glass-border bg-glass-card">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-glass-border bg-glass-card">
          <AdminState
            icon={iconsLib.warning}
            title={t(AppLocales.Admin.Settings.Runtime.LoadErrorTitle)}
            message={loadError}
            actionLabel={t(AppLocales.Admin.Settings.Runtime.Refresh)}
            onAction={() => void loadSettings()}
          />
        </div>
      ) : groupedSections.length === 0 ? (
        <div className="rounded-2xl border border-glass-border bg-glass-card">
          <AdminState
            icon={iconsLib.settings}
            title={t(AppLocales.Admin.Settings.Runtime.EmptyTitle)}
            message={t(AppLocales.Admin.Settings.Runtime.EmptyDesc)}
            actionLabel={t(AppLocales.Admin.Settings.Runtime.Refresh)}
            onAction={() => {
              setActiveCategory(SETTING_CATEGORIES.ALL);
              setSearchQuery("");
            }}
          />
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSections.map((section) => (
            <section key={section.category} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-h5 font-display font-semibold text-base-content">
                  {resolveCategoryLabel(section.category)}
                </h2>
                <span className="text-caption font-medium text-base-content/60">
                  {section.items.length}
                </span>
              </div>

              {(unconfiguredByCategory.get(section.category)?.length ?? 0) >
                0 && (
                <div className="rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-body-s text-base-content">
                  <p className="font-semibold text-warning">
                    Server environment credentials required for full effect
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-caption text-base-content/80">
                    {unconfiguredByCategory
                      .get(section.category)
                      ?.map((integration) => (
                        <li key={integration.key}>
                          <span className="font-medium text-base-content">
                            {integration.label}
                          </span>{" "}
                          is not configured on the server (missing{" "}
                          <code className="rounded bg-base-200/80 px-1 py-0.5 font-mono">
                            {integration.missing_env_keys.join(", ")}
                          </code>
                          ). Developers must set and deploy these environment
                          variables before these settings take effect.
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              <div className="space-y-3">
                {section.items.map((setting) => {
                  const draftValue = drafts[setting.id] ?? "";
                  const savedValue = setting.value ?? "";
                  const isDirty = draftValue !== savedValue;
                  const isRowSaving = savingId === setting.id;
                  const missingIntegrations =
                    unconfiguredBySettingKey.get(setting.key) ?? [];

                  return (
                    <div
                      key={setting.id}
                      className="rounded-2xl border border-glass-border bg-glass-card p-5 shadow-glass-card backdrop-blur-xl transition-colors"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-body-m font-semibold text-base-content">
                              {setting.label}
                            </span>
                            {setting.is_public && (
                              <Badge
                                variant={BadgeVariants.INFO}
                                size={ComponentSizes.XS}
                              >
                                {t(AppLocales.Admin.Settings.Runtime.PublicBadge)}
                              </Badge>
                            )}
                            {setting.customized && (
                              <Badge
                                variant={BadgeVariants.WARNING}
                                size={ComponentSizes.XS}
                              >
                                {t(
                                  AppLocales.Admin.Settings.Runtime
                                    .CustomizedBadge,
                                )}
                              </Badge>
                            )}
                            {missingIntegrations.map((integration) => (
                              <Badge
                                key={integration.key}
                                variant={BadgeVariants.WARNING}
                                size={ComponentSizes.XS}
                              >
                                {integration.label} env missing
                              </Badge>
                            ))}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <code className="rounded-md bg-base-200/70 px-2 py-0.5 font-mono text-caption text-base-content/80">
                              {setting.key}
                            </code>
                            <CopyButton text={setting.key} />
                          </div>

                          <p className="text-body-s text-base-content/75">
                            {setting.description}
                          </p>

                          <p className="text-caption text-base-content/55">
                            {t(AppLocales.Admin.Settings.Runtime.DefaultHint, {
                              value:
                                setting.default_value ||
                                t(AppLocales.Admin.Settings.Runtime.EmptyValue),
                            })}
                          </p>
                        </div>

                        <div className="flex w-full shrink-0 flex-col gap-2.5 lg:w-88">
                          <div>{renderControl(setting)}</div>

                          {canUpdate && (
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {isDirty && (
                                <Button
                                  type={ButtonTypes.BUTTON}
                                  variant={ButtonVariants.FLAT}
                                  size={ComponentSizes.SM}
                                  disabled={isRowSaving || isResetting}
                                  onClick={() =>
                                    setDraftValue(setting.id, savedValue)
                                  }
                                >
                                  {t(AppLocales.Admin.Settings.Runtime.Discard)}
                                </Button>
                              )}

                              {setting.customized && (
                                <Button
                                  type={ButtonTypes.BUTTON}
                                  variant={ButtonVariants.GLASS}
                                  size={ComponentSizes.SM}
                                  disabled={savingId !== null || isResetting}
                                  onClick={() => setResetTarget(setting)}
                                >
                                  {t(AppLocales.Admin.Settings.Runtime.Reset)}
                                </Button>
                              )}

                              <Button
                                type={ButtonTypes.BUTTON}
                                variant={ButtonVariants.PRIMARY}
                                size={ComponentSizes.SM}
                                disabled={
                                  !isDirty ||
                                  savingId !== null ||
                                  isResetting
                                }
                                isLoading={isRowSaving}
                                onClick={() => void handleSave(setting)}
                              >
                                {t(AppLocales.Admin.Settings.Runtime.Save)}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={resetTarget !== null}
        onClose={() => {
          if (!isResetting) setResetTarget(null);
        }}
        onConfirm={() => void handleConfirmReset()}
        title={t(AppLocales.Admin.Settings.Runtime.ResetTitle)}
        message={
          resetTarget
            ? t(AppLocales.Admin.Settings.Runtime.ResetMessage, {
                label: resetTarget.label,
                key: resetTarget.key,
                value:
                  resetTarget.default_value ||
                  t(AppLocales.Admin.Settings.Runtime.EmptyValue),
              })
            : ""
        }
        confirmLabel={t(AppLocales.Admin.Settings.Runtime.ResetConfirm)}
        cancelLabel={t(AppLocales.Admin.Settings.Runtime.Discard)}
        isDestructive={false}
        isLoading={isResetting}
      />
    </div>
  );
};
