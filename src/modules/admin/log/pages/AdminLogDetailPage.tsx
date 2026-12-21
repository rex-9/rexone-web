// src/modules/admin/log/pages/AdminLogDetailPage.tsx

import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import { iconsLib } from "../../../../assets";
import { useDocumentTitle, usePermissions } from "../../../../hooks";
import {
  Button,
  DateTime,
  DateTimeFormats,
  DetailField,
  DetailGrid,
  DetailHeader,
  DetailSection,
  StatusBadge,
} from "../../../../design";
import {
  BadgeVariants,
  ButtonTypes,
  ButtonVariants,
} from "../../../../design/constants";
import { ADMIN_LOG_RESOLUTION, ADMIN_LOG_SEVERITY } from "../constants";
import { HTTP_METHODS } from "../../../log/constants";
import type { IAdminLog } from "../types";
import AdminLogController from "../log.controller";
import { AlertDialog, AdminState } from "../../components";
import { ADMIN_ACTIONS, ADMIN_RESOURCES } from "../../constants";
import { t, AppLocales } from "../../../../locales";
import { copyTextToClipboard, formatLogForAi } from "../utils/formatLogForAi";

export const AdminLogDetailPage: React.FC = () => {
  useDocumentTitle(
    `${t(AppLocales.Admin.Logs.Drawer.Title)} | ${t(AppLocales.Admin.Common.Detail.Admin)}`,
  );

  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { isLoading, setLoading } = useLoading();
  const { can } = usePermissions();

  const [log, setLog] = useState<IAdminLog | null>(null);
  const [error, setError] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const canUpdate = can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.CLIENT_LOGS);

  useEffect(() => {
    if (!id) return;

    const loadLog = async () => {
      setLoading(true, { overlay: true });
      try {
        const result = await AdminLogController.getLog(id);
        if (result.success && result.log) {
          setLog(result.log);
        } else {
          setError(result.error || t(AppLocales.Admin.Logs.Detail.LoadFailed));
        }
      } finally {
        setLoading(false, { overlay: true });
      }
    };

    void loadLog();
  }, [id, setLoading]);

  const handleToggleResolve = async () => {
    if (!id || !log) return;

    const isResolved = Boolean(log.resolved_at);
    setLoading(true, { overlay: false });

    try {
      const result = isResolved
        ? await AdminLogController.unresolveLog(id)
        : await AdminLogController.resolveLog(id);

      if (result.success && result.log) {
        setLog(result.log);
        toast.success(
          isResolved
            ? t(AppLocales.Admin.Logs.Toasts.UnresolveSuccess)
            : t(AppLocales.Admin.Logs.Toasts.ResolveSuccess),
        );
      } else {
        setAlertMessage(
          result.error || t(AppLocales.Admin.Logs.Detail.UpdateFailed),
        );
      }
    } finally {
      setLoading(false, { overlay: false });
    }
  };

  const handleCopyForAi = async () => {
    if (!log) return;

    const ok = await copyTextToClipboard(formatLogForAi(log));
    if (ok) {
      setCopied(true);
      toast.success(t(AppLocales.Admin.Logs.Toasts.CopySuccess));
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error(t(AppLocales.Admin.Logs.Toasts.CopyFailed));
    }
  };

  const isResolved = Boolean(log?.resolved_at);

  return (
    <div className="space-y-6">
      <AlertDialog
        isOpen={Boolean(alertMessage)}
        message={alertMessage}
        onClose={() => setAlertMessage("")}
      />

      <DetailHeader
        breadcrumbs={[
          {
            label: t(AppLocales.Admin.Common.Detail.Admin),
            to: AppRoutes.client.protected.admin.HOME,
          },
          {
            label: t(AppLocales.Admin.Logs.Title),
            to: AppRoutes.client.protected.admin.LOGS,
          },
          { label: log?.message || t(AppLocales.Admin.Logs.Drawer.Title) },
        ]}
        title={log?.message || t(AppLocales.Admin.Logs.Drawer.Title)}
        description={log?.url || t(AppLocales.Admin.Logs.Detail.Description)}
        backTo={AppRoutes.client.protected.admin.LOGS}
        icon={iconsLib.document}
        statusBadge={
          log ? (
            <StatusBadge status={isResolved ? "resolved" : "unresolved"} />
          ) : undefined
        }
        entityId={log?.id}
        timestamps={
          log
            ? {
                createdAt: log.created_at,
                updatedAt: log.updated_at,
              }
            : undefined
        }
        action={
          log ? (
            <div className="flex items-center gap-2">
              <Button
                variant={ButtonVariants.SECONDARY}
                onClick={() => void handleCopyForAi()}
              >
                {copied ? (
                  <iconsLib.checkr className="h-4 w-4 shrink-0 text-success" />
                ) : (
                  <iconsLib.copy className="h-4 w-4 shrink-0" />
                )}
                <span>{t(AppLocales.Admin.Logs.Detail.CopyForAi)}</span>
              </Button>
              {canUpdate && (
                <Button
                  variant={
                    isResolved
                      ? ButtonVariants.SECONDARY
                      : ButtonVariants.PRIMARY
                  }
                  onClick={handleToggleResolve}
                  isLoading={isLoading}
                >
                  {isResolved
                    ? t(AppLocales.Admin.Logs.Drawer.MarkUnresolved)
                    : t(AppLocales.Admin.Logs.Drawer.MarkResolved)}
                </Button>
              )}
            </div>
          ) : null
        }
      />

      {error && !log ? (
        <AdminState
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : log ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Metadata Card */}
          <div className="lg:col-span-1 rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-4">
            <h3 className="font-semibold text-base-content text-lg">
              {t(AppLocales.Admin.Logs.Detail.Summary)}
            </h3>

            <div className="space-y-3 pt-2 text-sm">
              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">
                  {t(AppLocales.Admin.Logs.Detail.Severity)}
                </span>
                <StatusBadge
                  status={log.severity}
                  variant={
                    log.severity === ADMIN_LOG_SEVERITY.CRITICAL ||
                    log.severity === ADMIN_LOG_SEVERITY.ERROR
                      ? BadgeVariants.ERROR
                      : BadgeVariants.WARNING
                  }
                />
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">
                  {t(AppLocales.Admin.Logs.Detail.Status)}
                </span>
                <StatusBadge
                  status={
                    isResolved
                      ? ADMIN_LOG_RESOLUTION.RESOLVED
                      : ADMIN_LOG_RESOLUTION.UNRESOLVED
                  }
                  variant={
                    isResolved ? BadgeVariants.SUCCESS : BadgeVariants.WARNING
                  }
                />
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">
                  {t(AppLocales.Admin.Logs.Table.Occurrences)}
                </span>
                <span className="font-semibold text-base-content">
                  {log.occurrence_count}
                </span>
              </div>

              {log.platform && (
                <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                  <span className="text-base-content/60">
                    {t(AppLocales.Admin.Logs.Table.Platform)}
                  </span>
                  <StatusBadge
                    status={log.platform}
                    variant={BadgeVariants.SECONDARY}
                  />
                </div>
              )}

              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">
                  {t(AppLocales.Admin.Common.Table.CreatedAt)}
                </span>
                <span className="text-base-content/70">
                  <DateTime
                    value={log.created_at}
                    format={DateTimeFormats.ADMIN}
                  />
                </span>
              </div>

              {log.last_occurred_at && (
                <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                  <span className="text-base-content/60">
                    {t(AppLocales.Admin.Logs.Table.Timestamp)}
                  </span>
                  <span className="text-base-content/70">
                    <DateTime
                      value={log.last_occurred_at}
                      format={DateTimeFormats.ADMIN}
                    />
                  </span>
                </div>
              )}

              {log.resolved_at && (
                <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                  <span className="text-base-content/60">
                    {t(AppLocales.Admin.Logs.Detail.ResolvedAt)}
                  </span>
                  <span className="text-success font-medium">
                    <DateTime
                      value={log.resolved_at}
                      format={DateTimeFormats.ADMIN}
                    />
                  </span>
                </div>
              )}

              <div className="pt-2 text-xs opacity-75 font-mono space-y-1">
                <div>
                  <span className="font-semibold">
                    {t(AppLocales.Admin.Logs.Drawer.Url)}:
                  </span>{" "}
                  {log.method || HTTP_METHODS.GET}{" "}
                  {log.url || t(AppLocales.Admin.Logs.Detail.NotAvailable)}
                </div>
                <div>
                  <span className="font-semibold">
                    {t(AppLocales.Admin.Logs.Detail.DeviceSpec)}:
                  </span>{" "}
                  {[log.browser, log.os, log.device]
                    .filter(Boolean)
                    .join(" • ")}
                  {(log.browser || log.os || log.device) &&
                    (log.app_version || log.version_id) &&
                    " • "}
                  {log.app_version && log.version_id ? (
                    <Button
                      type={ButtonTypes.BUTTON}
                      variant={ButtonVariants.FLAT}
                      className="h-auto min-h-0 p-0 font-mono text-xs font-medium text-primary underline-offset-2 hover:underline"
                      onClick={() => {
                        if (!log.version_id) return;
                        navigate(
                          AppRoutes.withId(
                            AppRoutes.client.protected.admin.VERSION_DETAIL,
                            log.version_id,
                          ),
                        );
                      }}
                    >
                      {log.app_version}
                    </Button>
                  ) : (
                    log.app_version ||
                    (!(log.browser || log.os || log.device)
                      ? t(AppLocales.Admin.Logs.Detail.NotAvailable)
                      : null)
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Diagnostic Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Error Message */}
            <div className="rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-2">
              <label className="block text-caption font-semibold text-base-content opacity-70">
                {t(AppLocales.Admin.Logs.Drawer.Message)}
              </label>
              <div className="rounded-lg border border-error/30 bg-error/5 p-4 font-mono text-sm text-error font-medium break-all">
                {log.message}
              </div>
            </div>

            {/* Stack Trace */}
            {log.stack_trace && log.stack_trace.length > 0 && (
              <div className="rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-2">
                <label className="block text-caption font-semibold text-base-content opacity-70">
                  {t(AppLocales.Admin.Logs.Drawer.StackTrace)}
                </label>
                <div className="max-h-80 overflow-auto rounded-xl border border-glass-border bg-glass-card/90 shadow-glass-card backdrop-blur-md p-4 font-mono text-xs text-base-content whitespace-pre leading-relaxed">
                  {log.stack_trace.join("\n")}
                </div>
              </div>
            )}

            {/* Metadata Payload */}
            {log.metadata && Object.keys(log.metadata).length > 0 && (
              <DetailSection
                title={t(AppLocales.Admin.Common.Detail.Metadata)}
                icon={iconsLib.cube}
              >
                <DetailGrid columns={2}>
                  <DetailField
                    label={t(AppLocales.Admin.Logs.Detail.Component)}
                    value={log.metadata.component || "-"}
                  />
                  <DetailField
                    label={t(AppLocales.Admin.Logs.Detail.Action)}
                    value={log.metadata.action || "-"}
                  />
                  <DetailField
                    label={t(AppLocales.Admin.Logs.Detail.Endpoint)}
                    value={log.metadata.endpoint || "-"}
                  />
                  <DetailField
                    label={t(AppLocales.Admin.Logs.Detail.ErrorType)}
                    value={log.metadata.error_type || "-"}
                  />
                  <DetailField
                    label={t(AppLocales.Admin.Logs.Detail.StatusCode)}
                    value={
                      log.metadata.status_code != null
                        ? String(log.metadata.status_code)
                        : "-"
                    }
                  />
                  <DetailField
                    label={t(AppLocales.Admin.Logs.Detail.Attempt)}
                    value={
                      log.metadata.attempt != null
                        ? String(log.metadata.attempt)
                        : "-"
                    }
                  />
                </DetailGrid>
              </DetailSection>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
