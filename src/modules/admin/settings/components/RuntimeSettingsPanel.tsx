// src/modules/admin/settings/components/RuntimeSettingsPanel.tsx

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { iconsLib } from "../../../../assets";
import { useLoading, useToast } from "../../../../contexts";
import {
  BadgeVariants,
  ButtonTypes,
  ButtonVariants,
  ComponentSizes,
  DropdownSizes,
} from "../../../../design/constants";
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
import {
  SETTING_DIFF_FROM_SENTINEL,
  SETTING_DIFF_TO_SENTINEL,
  splitSettingChangeTemplate,
} from "../helpers/settingDiff.helper";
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
  media: AppLocales.Admin.Settings.Runtime.Categories.Media,
};

const resolveCategoryLabel = (category: string): string => {
  const key = CATEGORY_LABEL_KEYS[category];
  return key ? t(key) : category;
};

const formatSecondsHint = (key: string, rawValue: string): string | null => {
  if (!key.endsWith("_seconds")) return null;
  const seconds = Number(rawValue);
  if (!Number.isFinite(seconds) || seconds < 60) return null;
  if (seconds % 86400 === 0) {
    const days = seconds / 86400;
    return `${days}d`;
  }
  if (seconds % 3600 === 0) {
    const hours = seconds / 3600;
    return `${hours}h`;
  }
  if (seconds % 60 === 0) {
    const mins = seconds / 60;
    return `${mins}m`;
  }
  return null;
};

export const RuntimeSettingsPanel: React.FC = () => {
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const { isLoading, setLoading } = useLoading();
  const { can } = usePermissions();
  const canUpdate = can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.SETTINGS);

  const [settings, setSettings] = useState<IAdminSetting[]>([]);
  const [serverCategories, setServerCategories] = useState<string[]>([]);
  const [integrations, setIntegrations] = useState<
    IAdminSettingIntegrationStatus[]
  >([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [activeCategory, setActiveCategory] = useState<string>(
    SETTING_CATEGORIES.ALL,
  );
  const [customizedOnly, setCustomizedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadError, setLoadError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveTarget, setSaveTarget] = useState<IAdminSetting | null>(null);
  const [resetTarget, setResetTarget] = useState<IAdminSetting | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [showSyncConfirm, setShowSyncConfirm] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const result = await Admin.SettingsController.getSettings();
      if (result.success) {
        setSettings(result.settings);
        setServerCategories(result.categories || []);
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
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const hasUnsavedChanges = useMemo(
    () =>
      settings.some(
        (item) => (drafts[item.id] ?? "") !== (item.value ?? ""),
      ),
    [settings, drafts],
  );

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    settings.forEach((item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return counts;
  }, [settings]);

  const customizedCount = useMemo(
    () => settings.filter((item) => item.customized).length,
    [settings],
  );

  const orderedCategories = useMemo(() => {
    const present = new Set(settings.map((item) => item.category));
    if (serverCategories.length > 0) {
      const fromServer = serverCategories.filter((cat) => present.has(cat));
      const extras = Array.from(present).filter(
        (cat) => !serverCategories.includes(cat),
      );
      return [...fromServer, ...extras];
    }
    const ordered = SETTING_CATEGORY_ORDER.filter((cat) => present.has(cat));
    const extras = Array.from(present).filter(
      (cat) => !(SETTING_CATEGORY_ORDER as readonly string[]).includes(cat),
    );
    return [...ordered, ...extras];
  }, [serverCategories, settings]);

  const filteredSettings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return settings.filter((item) => {
      if (customizedOnly && !item.customized) {
        return false;
      }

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
  }, [settings, activeCategory, customizedOnly, searchQuery]);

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

  const unconfiguredActiveByCategory = useMemo(() => {
    const map = new Map<string, IAdminSettingIntegrationStatus[]>();
    integrations.forEach((item) => {
      if (item.configured || !item.active) return;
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

  const refreshIntegrations = useCallback(async () => {
    const result = await Admin.SettingsController.getSettings();
    if (result.success) {
      setIntegrations(result.integrations);
    }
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
      if (result.setting.allowed_values.length > 0) {
        void refreshIntegrations();
      }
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

  const handleConfirmSave = async () => {
    if (!saveTarget || !canUpdate || savingId !== null) return;

    await handleSave(saveTarget);
    setSaveTarget(null);
  };

  const handleConfirmReset = async () => {
    if (!resetTarget || !canUpdate || isResetting) return;

    setIsResetting(true);
    const result = await Admin.SettingsController.resetSetting(resetTarget.id);

    if (result.success && result.setting) {
      replaceSettingRecord(result.setting);
      if (result.setting.allowed_values.length > 0) {
        void refreshIntegrations();
      }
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

  const handleConfirmSync = async () => {
    if (!canUpdate || isSyncing) return;

    setIsSyncing(true);
    const result = await Admin.SettingsController.syncSettings();

    if (result.success) {
      setSettings(result.settings);
      setIntegrations(result.integrations);
      const nextDrafts: Record<string, string> = {};
      result.settings.forEach((item) => {
        nextDrafts[item.id] = item.value ?? "";
      });
      setDrafts(nextDrafts);
      setLoadError("");
      showSuccessToast(
        t(AppLocales.Admin.Settings.Runtime.SyncLatestToast, {
          count: result.syncedCount,
        }),
      );
      setShowSyncConfirm(false);
    } else {
      showErrorToast(
        result.error ||
          t(AppLocales.Admin.Settings.Runtime.SyncLatestErrorToast),
      );
    }

    setIsSyncing(false);
  };

  const renderControl = (setting: IAdminSetting) => {
    const draftValue = drafts[setting.id] ?? "";
    const disabled =
      !canUpdate || savingId === setting.id || isResetting || isSyncing;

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

  const renderFilterChip = (
    key: string,
    label: string,
    count: number,
    isActive: boolean,
    onClick: () => void,
  ) => (
    <Button
      key={key}
      type={ButtonTypes.BUTTON}
      variant={ButtonVariants.FLAT}
      size={ComponentSizes.SM}
      aria-pressed={isActive}
      className={
        isActive
          ? "gap-2 rounded-full border border-primary/50 bg-primary/15 px-3 py-1.5 font-semibold text-primary hover:bg-primary/20"
          : "gap-2 rounded-full border border-glass-border bg-base-200/40 px-3 py-1.5 font-medium text-base-content/75 hover:border-glass-border-hover hover:bg-base-200/80 hover:text-base-content"
      }
      onClick={onClick}
    >
      <span>{label}</span>
      <span
        className={
          isActive
            ? "rounded-full bg-primary/20 px-1.5 py-0.5 text-caption leading-none font-semibold text-primary tabular-nums"
            : "rounded-full bg-base-content/10 px-1.5 py-0.5 text-caption leading-none font-medium text-base-content/60 tabular-nums"
        }
      >
        {count}
      </span>
    </Button>
  );

  const renderSettingChangeMessage = (
    templateKey: string,
    label: string,
    key: string,
    fromValue: string,
    toValue: string,
  ): React.ReactNode => {
    const template = t(templateKey, {
      label,
      key,
      from: SETTING_DIFF_FROM_SENTINEL,
      to: SETTING_DIFF_TO_SENTINEL,
    });
    const segments = splitSettingChangeTemplate(template, fromValue, toValue);

    return (
      <span>
        {segments.map((segment, index) => {
          if (segment.type === "from") {
            return (
              <span
                key={`from-${index}`}
                className="font-bold text-error tabular-nums break-all"
              >
                {segment.value}
              </span>
            );
          }

          if (segment.type === "to") {
            return (
              <span
                key={`to-${index}`}
                className="font-bold text-success tabular-nums break-all"
              >
                {segment.value}
              </span>
            );
          }

          return <React.Fragment key={`text-${index}`}>{segment.value}</React.Fragment>;
        })}
      </span>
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

          <div className="flex flex-wrap items-center gap-2">
            {searchQuery && (
              <Button
                type={ButtonTypes.BUTTON}
                variant={ButtonVariants.FLAT}
                size={ComponentSizes.SM}
                disabled={isSyncing}
                onClick={() => setSearchQuery("")}
              >
                {t(AppLocales.Admin.Settings.Runtime.Clear)}
              </Button>
            )}
            {canUpdate && (
              <Button
                type={ButtonTypes.BUTTON}
                variant={ButtonVariants.GLASS}
                size={ComponentSizes.SM}
                className="gap-2 rounded-xl"
                disabled={
                  isLoading || isSyncing || isResetting || savingId !== null
                }
                isLoading={isSyncing}
                onClick={() => setShowSyncConfirm(true)}
              >
                {t(AppLocales.Admin.Settings.Runtime.SyncLatest)}
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {renderFilterChip(
            SETTING_CATEGORIES.ALL,
            t(AppLocales.Admin.Settings.Runtime.AllCategories),
            settings.length,
            activeCategory === SETTING_CATEGORIES.ALL && !customizedOnly,
            () => {
              setActiveCategory(SETTING_CATEGORIES.ALL);
              setCustomizedOnly(false);
            },
          )}

          {renderFilterChip(
            "customized",
            t(AppLocales.Admin.Settings.Runtime.CustomizedOnly),
            customizedCount,
            customizedOnly,
            () => setCustomizedOnly((prev) => !prev),
          )}

          {orderedCategories.length > 0 && (
            <span
              aria-hidden="true"
              className="mx-0.5 hidden h-5 w-px self-center bg-glass-border sm:block"
            />
          )}

          {orderedCategories.map((category) =>
            renderFilterChip(
              category,
              resolveCategoryLabel(category),
              categoryCounts[category] ?? 0,
              activeCategory === category,
              () => setActiveCategory(category),
            ),
          )}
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
            actionLabel={t(AppLocales.Admin.Settings.Runtime.Retry)}
            onAction={() => void loadSettings()}
          />
        </div>
      ) : groupedSections.length === 0 ? (
        <div className="rounded-2xl border border-glass-border bg-glass-card">
          <AdminState
            icon={iconsLib.settings}
            title={t(AppLocales.Admin.Settings.Runtime.EmptyTitle)}
            message={t(AppLocales.Admin.Settings.Runtime.EmptyDesc)}
            actionLabel={t(AppLocales.Admin.Settings.Runtime.ResetFilters)}
            onAction={() => {
              setActiveCategory(SETTING_CATEGORIES.ALL);
              setCustomizedOnly(false);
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

              {(unconfiguredActiveByCategory.get(section.category)?.length ??
                0) > 0 && (
                <div className="rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-body-s text-base-content">
                  <p className="font-semibold text-warning">
                    {t(AppLocales.Admin.Settings.Runtime.EnvRequiredTitle)}
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-caption text-base-content/80">
                    {unconfiguredActiveByCategory
                      .get(section.category)
                      ?.map((integration) => (
                        <li key={integration.key}>
                          {t(
                            AppLocales.Admin.Settings.Runtime.EnvRequiredItem,
                            {
                              label: integration.label,
                              keys: integration.missing_env_keys.join(", "),
                            },
                          )}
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
                  const durationHint = formatSecondsHint(
                    setting.key,
                    draftValue || setting.default_value,
                  );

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
                                variant={
                                  integration.active
                                    ? BadgeVariants.WARNING
                                    : BadgeVariants.DEFAULT
                                }
                                size={ComponentSizes.XS}
                              >
                                {t(
                                  integration.active
                                    ? AppLocales.Admin.Settings.Runtime
                                        .EnvMissingBadge
                                    : AppLocales.Admin.Settings.Runtime
                                        .OptionalEnvMissingBadge,
                                  { label: integration.label },
                                )}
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
                            {durationHint ? ` (${durationHint})` : ""}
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
                                  disabled={
                                    isRowSaving || isResetting || isSyncing
                                  }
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
                                  disabled={
                                    savingId !== null ||
                                    isResetting ||
                                    isSyncing
                                  }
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
                                  isResetting ||
                                  isSyncing
                                }
                                isLoading={isRowSaving}
                                onClick={() => setSaveTarget(setting)}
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
        isOpen={saveTarget !== null}
        onClose={() => {
          if (savingId === null) setSaveTarget(null);
        }}
        onConfirm={() => void handleConfirmSave()}
        title={t(AppLocales.Admin.Settings.Runtime.SaveTitle)}
        message={
          saveTarget
            ? renderSettingChangeMessage(
                AppLocales.Admin.Settings.Runtime.SaveMessage,
                saveTarget.label,
                saveTarget.key,
                saveTarget.value ||
                  t(AppLocales.Admin.Settings.Runtime.EmptyValue),
                drafts[saveTarget.id] ||
                  t(AppLocales.Admin.Settings.Runtime.EmptyValue),
              )
            : ""
        }
        confirmLabel={t(AppLocales.Admin.Settings.Runtime.SaveConfirm)}
        cancelLabel={t(AppLocales.Admin.Settings.Runtime.Discard)}
        isDestructive={false}
        isLoading={savingId !== null}
      />

      <ConfirmDialog
        isOpen={resetTarget !== null}
        onClose={() => {
          if (!isResetting) setResetTarget(null);
        }}
        onConfirm={() => void handleConfirmReset()}
        title={t(AppLocales.Admin.Settings.Runtime.ResetTitle)}
        message={
          resetTarget
            ? renderSettingChangeMessage(
                AppLocales.Admin.Settings.Runtime.ResetMessage,
                resetTarget.label,
                resetTarget.key,
                resetTarget.value ||
                  t(AppLocales.Admin.Settings.Runtime.EmptyValue),
                resetTarget.default_value ||
                  t(AppLocales.Admin.Settings.Runtime.EmptyValue),
              )
            : ""
        }
        confirmLabel={t(AppLocales.Admin.Settings.Runtime.ResetConfirm)}
        cancelLabel={t(AppLocales.Admin.Settings.Runtime.Discard)}
        isDestructive={false}
        isLoading={isResetting}
      />

      <ConfirmDialog
        isOpen={showSyncConfirm}
        onClose={() => {
          if (!isSyncing) setShowSyncConfirm(false);
        }}
        onConfirm={() => void handleConfirmSync()}
        title={t(AppLocales.Admin.Settings.Runtime.SyncLatestTitle)}
        message={t(AppLocales.Admin.Settings.Runtime.SyncLatestMessage)}
        confirmLabel={t(AppLocales.Admin.Settings.Runtime.SyncLatestConfirm)}
        cancelLabel={t(AppLocales.Admin.Settings.Runtime.Discard)}
        isDestructive={false}
        isLoading={isSyncing}
      />
    </div>
  );
};
