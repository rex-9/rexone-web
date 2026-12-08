// src/modules/admin/ai/pages/AdminAiProfileDetailPage.tsx

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import {
  Button,
  ButtonSizes,
  ButtonVariants,
  ConfirmDialog,
  DateTime,
  DateTimeFormats,
  DetailField,
  DetailGrid,
  DetailHeader,
  DetailSection,
  StatusBadge,
  Badge,
  BadgeVariants,
  ComponentSizes,
} from "../../../../design";
import { AdminState } from "../../components";
import { usePermissions } from "../../../../hooks";
import {
  ADMIN_ACTIONS,
  ADMIN_RESOURCES,
  ADMIN_COMMON_LABELS,
} from "../../constants";
import { AppLocales, t } from "../../../../locales";
import AiController from "../ai.controller";
import { ADMIN_AI_FILTER } from "../constants";
import { formatAiRatePerMillion } from "../helpers/aiCost.helper";
import type { IAdminAiConfig, IAdminAiProfile } from "../types";

export const AdminAiProfileDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const { isLoading, setLoading } = useLoading();

  const [profile, setProfile] = useState<IAdminAiProfile | null>(null);
  const [config, setConfig] = useState<IAdminAiConfig | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isDestroyDialogOpen, setIsDestroyDialogOpen] = useState(false);

  const listPath = AppRoutes.client.protected.admin.AI_PROFILES;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const fetchDetail = async () => {
      setLoading(true);
      setError(null);
      const result = await AiController.getProfile(id);
      if (cancelled) return;
      setLoading(false);

      if (result.success && result.profile) {
        setProfile(result.profile);
        setConfig(result.config || null);
      } else {
        setError(result.error || t(AppLocales.Admin.Ai.Errors.LoadProfile));
      }
    };

    void fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [id, setLoading]);

  const providerMeta = useMemo(
    () =>
      config?.providers.find((item) => item.key === profile?.provider) ||
      null,
    [config, profile],
  );

  const modelMeta = useMemo(
    () =>
      providerMeta?.models.find((item) => item.model === profile?.model) ||
      null,
    [providerMeta, profile],
  );

  const isBuiltInPreset = useMemo(() => {
    if (!profile) return true;
    return (config?.profile_key_presets || []).some(
      (item) => item.key === profile.key,
    );
  }, [config, profile]);

  const handleDestroy = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const result = await AiController.destroyProfile(profile.id);
    setLoading(false);

    if (result.success) {
      toast.success(t(AppLocales.Admin.Ai.Toasts.ProfileDestroySuccess));
      navigate(listPath);
    } else {
      toast.error(result.error || t(AppLocales.Admin.Ai.Errors.DestroyProfile));
    }
  }, [listPath, navigate, profile, setLoading, toast]);

  return (
    <div className="space-y-6">
      <DetailHeader
        breadcrumbs={[
          {
            label: t(AppLocales.Admin.Common.Detail.Admin),
            to: AppRoutes.client.protected.admin.HOME,
          },
          { label: t(AppLocales.Admin.Ai.ProfilesTitle), to: listPath },
          {
            label: profile?.name || t(AppLocales.Admin.Common.Detail.Details),
          },
        ]}
        title={profile?.name || t(AppLocales.Admin.Ai.ProfileDetail.Title)}
        description={t(AppLocales.Admin.Ai.ProfileDetail.Description)}
        backTo={listPath}
        icon={iconsLib.cube}
        statusBadge={
          profile ? (
            <StatusBadge
              status={
                profile.enabled
                  ? ADMIN_AI_FILTER.ACTIVE
                  : ADMIN_AI_FILTER.INACTIVE
              }
            />
          ) : undefined
        }
        entityId={profile?.id}
        timestamps={
          profile
            ? {
                createdAt: profile.created_at,
                updatedAt: profile.updated_at,
              }
            : undefined
        }
        action={
          profile ? (
            <div className="flex flex-wrap items-center gap-2">
              {can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.AI_PROFILES) && (
                <Button
                  size={ButtonSizes.SM}
                  variant={ButtonVariants.PRIMARY}
                  onClick={() =>
                    navigate(
                      AppRoutes.withId(
                        AppRoutes.client.protected.admin.AI_PROFILE_EDIT,
                        profile.id,
                      ),
                    )
                  }
                >
                  <iconsLib.pencilSquare className="mr-1.5 h-4 w-4" />
                  {t(AppLocales.Admin.Common.Actions.Edit)}
                </Button>
              )}
              {!isBuiltInPreset &&
                can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.AI_PROFILES) && (
                  <Button
                    size={ButtonSizes.SM}
                    variant={ButtonVariants.SECONDARY}
                    className="text-error border-error/30 hover:bg-error/10"
                    onClick={() => setIsDestroyDialogOpen(true)}
                  >
                    <iconsLib.trash className="mr-1.5 h-4 w-4" />
                    {t(AppLocales.Admin.Common.Actions.Destroy)}
                  </Button>
                )}
            </div>
          ) : undefined
        }
      />

      {error ? (
        <AdminState
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : profile ? (
        <div className="space-y-6">
          {/* Overview Card: Full Width Panoramic Layout */}
          <DetailSection
            title={t(AppLocales.Admin.Ai.ProfileDetail.Overview)}
            icon={iconsLib.cube}
          >
            <DetailGrid className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
              <DetailField
                label={t(AppLocales.Admin.Ai.ProfilesTable.Key)}
                value={
                  <span className="font-mono text-xs font-semibold text-primary select-all">
                    {profile.key}
                  </span>
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.ProfilesTable.Name)}
                value={profile.name}
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.ProfilesTable.Provider)}
                value={
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={BadgeVariants.SECONDARY}
                      size={ComponentSizes.XS}
                      className="uppercase font-medium"
                    >
                      {providerMeta?.label || profile.provider}
                    </Badge>
                    {providerMeta && (
                      <Badge
                        variant={
                          providerMeta.configured
                            ? BadgeVariants.SUCCESS
                            : BadgeVariants.WARNING
                        }
                        size={ComponentSizes.XS}
                      >
                        {providerMeta.configured
                          ? t(AppLocales.Admin.Ai.ApiKeyConfigured)
                          : t(AppLocales.Admin.Ai.ApiKeyMissing)}
                      </Badge>
                    )}
                  </div>
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.ProfilesTable.Model)}
                value={
                  <span className="font-mono text-xs font-medium rounded-md border border-glass-border bg-glass-card px-2 py-1 select-all">
                    {profile.model}
                  </span>
                }
              />
              {modelMeta &&
                (modelMeta.input_cost_per_million != null ||
                  modelMeta.output_cost_per_million != null) && (
                  <DetailField
                    label={t(AppLocales.Admin.Ai.ModelPricing)}
                    value={
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={BadgeVariants.DEFAULT}
                          size={ComponentSizes.XS}
                          className="font-mono"
                        >
                          {t(AppLocales.Admin.Ai.InputRate)}:{" "}
                          {formatAiRatePerMillion(
                            modelMeta.input_cost_per_million,
                          )}
                        </Badge>
                        {modelMeta.cached_cost_per_million != null && (
                          <Badge
                            variant={BadgeVariants.DEFAULT}
                            size={ComponentSizes.XS}
                            className="font-mono"
                          >
                            {t(AppLocales.Admin.Ai.CachedRate)}:{" "}
                            {formatAiRatePerMillion(
                              modelMeta.cached_cost_per_million,
                            )}
                          </Badge>
                        )}
                        <Badge
                          variant={BadgeVariants.DEFAULT}
                          size={ComponentSizes.XS}
                          className="font-mono"
                        >
                          {t(AppLocales.Admin.Ai.OutputRate)}:{" "}
                          {formatAiRatePerMillion(
                            modelMeta.output_cost_per_million,
                          )}
                        </Badge>
                      </div>
                    }
                  />
                )}
              <DetailField
                label={t(AppLocales.Admin.Ai.ProfilesTable.Status)}
                value={
                  <StatusBadge
                    status={
                      profile.enabled
                        ? ADMIN_AI_FILTER.ACTIVE
                        : ADMIN_AI_FILTER.INACTIVE
                    }
                    label={
                      profile.enabled
                        ? ADMIN_COMMON_LABELS.ACTIVE
                        : ADMIN_COMMON_LABELS.INACTIVE
                    }
                  />
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Common.Detail.Created)}
                value={
                  profile.created_at ? (
                    <DateTime
                      value={profile.created_at}
                      format={DateTimeFormats.ADMIN}
                    />
                  ) : (
                    "-"
                  )
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Common.Detail.Updated)}
                value={
                  profile.updated_at ? (
                    <DateTime
                      value={profile.updated_at}
                      format={DateTimeFormats.ADMIN}
                    />
                  ) : (
                    "-"
                  )
                }
              />
            </DetailGrid>
          </DetailSection>

          {/* 2 Equal Columns: Execution Parameters & System Prompt */}
          <div className="grid gap-6 lg:grid-cols-2 items-start">
            <div className="space-y-6">
              <DetailSection
                title={t(AppLocales.Admin.Ai.ProfileDetail.Parameters)}
                icon={iconsLib.sparkles}
              >
                <DetailGrid className="grid-cols-1 sm:grid-cols-2">
                  <DetailField
                    label={t(AppLocales.Admin.Ai.ProfileForm.TemperatureLabel)}
                    value={
                      profile.temperature != null
                        ? String(profile.temperature)
                        : "-"
                    }
                  />
                  <DetailField
                    label={t(
                      AppLocales.Admin.Ai.ProfileForm.MaxOutputTokensLabel,
                    )}
                    value={
                      profile.max_output_tokens != null
                        ? profile.max_output_tokens.toLocaleString()
                        : "-"
                    }
                  />
                  <DetailField
                    label={t(
                      AppLocales.Admin.Ai.ProfileForm.ContextMaxTokensLabel,
                    )}
                    value={
                      profile.context_max_tokens != null
                        ? profile.context_max_tokens.toLocaleString()
                        : "-"
                    }
                  />
                  <DetailField
                    label={t(
                      AppLocales.Admin.Ai.ProfileForm.HistoryMaxMessagesLabel,
                    )}
                    value={
                      profile.history_max_messages != null
                        ? String(profile.history_max_messages)
                        : "-"
                    }
                  />
                  <DetailField
                    label={t(AppLocales.Admin.Ai.ProfileForm.TimeoutSecondsLabel)}
                    value={
                      profile.timeout_seconds != null
                        ? `${profile.timeout_seconds}s`
                        : "-"
                    }
                  />
                </DetailGrid>
              </DetailSection>

              {profile.settings && Object.keys(profile.settings).length > 0 && (
                <DetailSection
                  title={t(AppLocales.Admin.Ai.ProfileDetail.Settings)}
                  icon={iconsLib.cube}
                >
                  <DetailGrid columns={2}>
                    {profile.settings.top_p != null && (
                      <DetailField
                        label={t(AppLocales.Admin.Ai.ProfileDetail.TopP)}
                        value={String(profile.settings.top_p)}
                      />
                    )}
                    {profile.settings.presence_penalty != null && (
                      <DetailField
                        label={t(
                          AppLocales.Admin.Ai.ProfileDetail.PresencePenalty,
                        )}
                        value={String(profile.settings.presence_penalty)}
                      />
                    )}
                    {profile.settings.frequency_penalty != null && (
                      <DetailField
                        label={t(
                          AppLocales.Admin.Ai.ProfileDetail.FrequencyPenalty,
                        )}
                        value={String(profile.settings.frequency_penalty)}
                      />
                    )}
                    {profile.settings.stop_sequences &&
                      profile.settings.stop_sequences.length > 0 && (
                        <DetailField
                          label={t(
                            AppLocales.Admin.Ai.ProfileDetail.StopSequences,
                          )}
                          value={
                            <span className="font-mono text-xs">
                              {profile.settings.stop_sequences.join(", ")}
                            </span>
                          }
                        />
                      )}
                  </DetailGrid>
                </DetailSection>
              )}
            </div>

            <DetailSection
              title={t(AppLocales.Admin.Ai.ProfileDetail.SystemPrompt)}
              icon={iconsLib.document}
            >
              {profile.system_prompt ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-base-content/60">
                    <div className="flex items-center gap-2">
                      <Badge variant={BadgeVariants.DEFAULT} size={ComponentSizes.XS} className="font-mono">
                        {profile.system_prompt.length} chars
                      </Badge>
                      <Badge variant={BadgeVariants.DEFAULT} size={ComponentSizes.XS} className="font-mono">
                        {
                          profile.system_prompt
                            .trim()
                            .split(/\s+/)
                            .filter(Boolean).length
                        } words
                      </Badge>
                    </div>
                  </div>
                  <div className="rounded-xl border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-base-content/90 max-h-96 overflow-y-auto select-text">
                    {profile.system_prompt}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-glass-border bg-glass-card/40 p-8 text-center text-sm text-base-content/50">
                  {t(AppLocales.Admin.Ai.ProfileDetail.NoSystemPrompt)}
                </div>
              )}
            </DetailSection>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={isDestroyDialogOpen}
        title={t(AppLocales.Admin.Ai.DestroyProfileTitle)}
        message={t(AppLocales.Admin.Ai.DestroyProfileMessage)}
        confirmLabel={t(AppLocales.Admin.Common.Actions.Destroy)}
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        isDestructive={true}
        isLoading={isLoading}
        onClose={() => setIsDestroyDialogOpen(false)}
        onConfirm={handleDestroy}
      />
    </div>
  );
};
