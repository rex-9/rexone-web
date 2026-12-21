// src/modules/admin/feedback/pages/AdminFeedbackDetailPage.tsx

import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import { useDocumentTitle } from "../../../../hooks";
import { iconsLib } from "../../../../assets";
import {
  Dropdown,
  StatusBadge,
  TextArea,
} from "../../../../design/components";
import {
  BadgeVariants,
  DropdownSizes,
} from "../../../../design/constants";
import { DateTime, DateTimeFormats, DetailHeader } from "../../../../design";
import type { IAdminFeedback, IAdminFeedbackConfig } from "../types";
import {
  AlertDialog,
  AdminState,
  FormActionRow,
  FormContainer,
} from "../../components";
import { ADMIN_FEEDBACK_PRIORITY, ADMIN_FEEDBACK_STATUS } from "../constants";
import { t, AppLocales } from "../../../../locales";
import { Admin } from "../..";

export const AdminFeedbackDetailPage: React.FC = () => {
  useDocumentTitle(
    `${t(AppLocales.Admin.Feedback.Drawer.Title)} | ${t(AppLocales.Admin.Common.Detail.Admin)}`,
  );

  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { setLoading } = useLoading();

  const [feedback, setFeedback] = useState<IAdminFeedback | null>(null);
  const [feedbackConfig, setFeedbackConfig] =
    useState<IAdminFeedbackConfig | null>(null);
  const [status, setStatus] = useState<string>(ADMIN_FEEDBACK_STATUS.NEW);
  const [priority, setPriority] = useState<string>(
    ADMIN_FEEDBACK_PRIORITY.MEDIUM,
  );
  const [adminNotes, setAdminNotes] = useState<string>("");
  const [error, setError] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

  const statusOptions = (() => {
    const labels: Record<string, string> = {
      [ADMIN_FEEDBACK_STATUS.NEW]: t(AppLocales.Admin.Feedback.Filters.Open),
      [ADMIN_FEEDBACK_STATUS.REVIEWED]: "Reviewed",
      [ADMIN_FEEDBACK_STATUS.IN_PROGRESS]: t(
        AppLocales.Admin.Feedback.Filters.InReview,
      ),
      [ADMIN_FEEDBACK_STATUS.RESOLVED]: t(
        AppLocales.Admin.Feedback.Filters.Resolved,
      ),
      [ADMIN_FEEDBACK_STATUS.CLOSED]: t(
        AppLocales.Admin.Feedback.Filters.Closed,
      ),
    };
    const keys =
      feedbackConfig?.statuses && feedbackConfig.statuses.length > 0
        ? feedbackConfig.statuses
        : Object.values(ADMIN_FEEDBACK_STATUS);
    return keys.map((key) => ({
      value: key,
      label:
        labels[key] ||
        key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    }));
  })();

  const priorityOptions = (() => {
    const labels: Record<string, string> = {
      [ADMIN_FEEDBACK_PRIORITY.LOW]: t(AppLocales.Admin.Feedback.Filters.Low),
      [ADMIN_FEEDBACK_PRIORITY.MEDIUM]: t(
        AppLocales.Admin.Feedback.Filters.Normal,
      ),
      [ADMIN_FEEDBACK_PRIORITY.HIGH]: t(AppLocales.Admin.Feedback.Filters.High),
      [ADMIN_FEEDBACK_PRIORITY.URGENT]: t(
        AppLocales.Admin.Feedback.Filters.Urgent,
      ),
      [ADMIN_FEEDBACK_PRIORITY.CRITICAL]: "Critical",
    };
    const keys =
      feedbackConfig?.priorities && feedbackConfig.priorities.length > 0
        ? feedbackConfig.priorities
        : Object.values(ADMIN_FEEDBACK_PRIORITY);
    return keys.map((key) => ({
      value: key,
      label:
        labels[key] ||
        key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    }));
  })();

  useEffect(() => {
    if (!id) return;

    const loadFeedback = async () => {
      setLoading(true);
      const result = await Admin.FeedbackController.getFeedback(id);
      setLoading(false);

      if (result.success && result.feedback) {
        setFeedback(result.feedback);
        if (result.config) setFeedbackConfig(result.config);
        setStatus(result.feedback.status || ADMIN_FEEDBACK_STATUS.NEW);
        setPriority(result.feedback.priority || ADMIN_FEEDBACK_PRIORITY.MEDIUM);
        setAdminNotes(result.feedback.admin_notes || "");
      } else {
        setError(
          result.error || t(AppLocales.Admin.Feedback.Errors.LoadListFailed),
        );
      }
    };

    void loadFeedback();
  }, [id, setLoading]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setLoading(true, { overlay: false });

    const result = await Admin.FeedbackController.updateFeedback(id, {
      status,
      priority,
      admin_notes: adminNotes,
    });
    setLoading(false, { overlay: false });

    if (result.success) {
      toast.success(t(AppLocales.Admin.Feedback.Toasts.StatusUpdateSuccess));
      navigate(AppRoutes.client.protected.admin.FEEDBACK);
    } else {
      setAlertMessage(
        result.error || t(AppLocales.Admin.Feedback.Errors.UpdateStatusFailed),
      );
    }
  };

  return (
    <div className="space-y-6">
      <AlertDialog
        isOpen={Boolean(alertMessage)}
        message={alertMessage}
        onClose={() => setAlertMessage("")}
      />

      <DetailHeader
        breadcrumbs={[
          { label: t(AppLocales.Admin.Common.Detail.Admin), to: AppRoutes.client.protected.admin.HOME },
          {
            label: t(AppLocales.Admin.Feedback.Title),
            to: AppRoutes.client.protected.admin.FEEDBACK,
          },
          { label: feedback?.user_name || t(AppLocales.Admin.Feedback.Drawer.Title) },
        ]}
        title={feedback?.user_name ? `${t(AppLocales.Admin.Feedback.Drawer.Title)}: ${feedback.user_name}` : t(AppLocales.Admin.Feedback.Drawer.Title)}
        description={feedback?.user_email || t(AppLocales.Admin.Feedback.Detail.Description)}
        backTo={AppRoutes.client.protected.admin.FEEDBACK}
        icon={iconsLib.feedback}
        statusBadge={feedback?.status ? <StatusBadge status={feedback.status} /> : undefined}
        entityId={feedback?.id}
        timestamps={
          feedback
            ? {
                createdAt: feedback.created_at,
              }
            : undefined
        }
      />

      {error && !feedback ? (
        <AdminState
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : feedback ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Feedback Metadata Card */}
          <div className="lg:col-span-1 rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-4">
            <h3 className="font-semibold text-base-content text-lg">
              {t(AppLocales.Admin.Feedback.Detail.SubmissionInfo)}
            </h3>

            <div className="space-y-3 pt-2 text-sm">
              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">
                  {t(AppLocales.Admin.Feedback.Table.User)}
                </span>
                <span className="font-medium text-base-content">
                  {feedback.user_name || feedback.user_email || t(AppLocales.Admin.Feedback.Detail.Anonymous)}
                </span>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">
                  {t(AppLocales.Admin.Feedback.Table.Category)}
                </span>
                <StatusBadge
                  status={feedback.category}
                  variant={BadgeVariants.SECONDARY}
                />
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">{t(AppLocales.Admin.Feedback.Table.Rating)}</span>
                <span className="text-warning font-semibold">
                  {feedback.rating ? `⭐ ${feedback.rating}/10` : t(AppLocales.Admin.Feedback.Detail.None)}
                </span>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                <span className="text-base-content/60">{t(AppLocales.Admin.Common.Detail.Created)}</span>
                <span className="text-base-content/70">
                  <DateTime value={feedback.created_at} format={DateTimeFormats.ADMIN} />
                </span>
              </div>

              {feedback.platform && (
                <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                  <span className="text-base-content/60">{t(AppLocales.Admin.Feedback.Detail.Platform)}</span>
                  <StatusBadge
                    status={feedback.platform}
                    variant={BadgeVariants.INFO}
                  />
                </div>
              )}

              {(feedback.app_version || feedback.metadata?.app_version) && (
                <div className="flex justify-between items-center py-1.5 border-b border-glass-border/40">
                  <span className="text-base-content/60">{t(AppLocales.Admin.Feedback.Detail.AppVersion)}</span>
                  <span className="font-mono text-base-content">
                    {feedback.app_version || feedback.metadata?.app_version}
                  </span>
                </div>
              )}

              {(feedback.device ||
                feedback.browser ||
                feedback.os ||
                feedback.page ||
                feedback.metadata?.locale ||
                feedback.metadata?.viewport ||
                feedback.metadata?.user_agent) && (
                <div className="pt-2 text-xs opacity-60 font-mono space-y-1">
                  <div>{t(AppLocales.Admin.Feedback.Detail.DeviceTelemetry)}:</div>
                  <div className="p-2 rounded-lg border border-glass-border bg-glass-card/60 shadow-glass-card break-all">
                    {[
                      feedback.platform,
                      feedback.os,
                      feedback.browser,
                      feedback.device,
                      feedback.metadata?.viewport,
                      feedback.metadata?.locale,
                      feedback.page,
                      feedback.metadata?.user_agent,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Feedback Content & Triage Form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-2">
              <label className="block text-caption font-semibold text-base-content opacity-70">
                {t(AppLocales.Admin.Feedback.Table.Content)}
              </label>
              <div className="rounded-xl border border-glass-border bg-glass-card/40 p-4 text-body-m text-base-content whitespace-pre-wrap leading-relaxed">
                {feedback.content}
              </div>
            </div>

            <FormContainer onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Dropdown
                    label={t(AppLocales.Admin.Feedback.Table.Status)}
                    value={status}
                    onValueChange={(val) => setStatus(val)}
                    options={statusOptions}
                    size={DropdownSizes.MD}
                  />
                  <Dropdown
                    label={t(AppLocales.Admin.Feedback.Table.Priority)}
                    value={priority}
                    onValueChange={(val) => setPriority(val)}
                    options={priorityOptions}
                    size={DropdownSizes.MD}
                  />
                </div>

                <TextArea
                  label={t(AppLocales.Admin.Feedback.Detail.AdminNotes)}
                  placeholder={t(AppLocales.Admin.Feedback.Detail.AdminNotesPlaceholder)}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={4}
                />
              </div>

              <FormActionRow
                cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
                submitLabel={t(AppLocales.Admin.Feedback.Drawer.UpdateStatus)}
                onCancel={() =>
                  navigate(AppRoutes.client.protected.admin.FEEDBACK)
                }
              />
            </FormContainer>
          </div>
        </div>
      ) : null}
    </div>
  );
};
