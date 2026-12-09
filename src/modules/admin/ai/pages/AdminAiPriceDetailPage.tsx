// src/modules/admin/ai/pages/AdminAiPriceDetailPage.tsx

import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import {
  Badge,
  BadgeVariants,
  Button,
  ButtonSizes,
  ButtonVariants,
  ComponentSizes,
  ConfirmDialog,
  DateTime,
  DateTimeFormats,
  DetailField,
  DetailGrid,
  DetailHeader,
  DetailSection,
} from "../../../../design";
import { useDocumentTitle, usePermissions } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import { AdminState } from "../../components";
import { ADMIN_ACTIONS, ADMIN_RESOURCES } from "../../constants";
import AiController from "../ai.controller";
import { formatAiRatePerMillion } from "../helpers/aiCost.helper";
import type { IAdminAiPrice } from "../types";

export const AdminAiPriceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const { isLoading, setLoading } = useLoading();

  const [price, setPrice] = useState<IAdminAiPrice | null>(null);
  const [error, setError] = useState("");
  const [isDiscardDialogOpen, setIsDiscardDialogOpen] = useState(false);

  useDocumentTitle(
    `${price?.model || t(AppLocales.Admin.Ai.PricesTitle)} | Admin`,
  );

  const listPath = AppRoutes.client.protected.admin.AI_PRICES;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const loadDetail = async () => {
      setLoading(true);
      setError("");
      const result = await AiController.getPrice(id);
      if (cancelled) return;
      setLoading(false);

      if (result.success && result.price) {
        setPrice(result.price);
      } else {
        setError(result.error || t(AppLocales.Admin.Ai.Errors.LoadPrice));
      }
    };

    void loadDetail();
    return () => {
      cancelled = true;
    };
  }, [id, setLoading]);

  const handleDiscard = async () => {
    if (!price) return;
    setLoading(true);
    const result = await AiController.discardPrice(price.id);
    setLoading(false);

    if (result.success) {
      toast.success(t(AppLocales.Admin.Ai.Toasts.PriceDiscardSuccess));
      setIsDiscardDialogOpen(false);
      navigate(listPath);
    } else {
      toast.error(result.error || t(AppLocales.Admin.Ai.Errors.DiscardPrice));
    }
  };

  return (
    <div className="space-y-6">
      <DetailHeader
        breadcrumbs={[
          {
            label: t(AppLocales.Admin.Common.Detail.Admin),
            to: AppRoutes.client.protected.admin.HOME,
          },
          { label: t(AppLocales.Admin.Ai.PricesTitle), to: listPath },
          { label: price?.model || id || "-" },
        ]}
        title={price?.model || "-"}
        description={t(AppLocales.Admin.Ai.PriceDetail.Description)}
        backTo={listPath}
        badge={
          price ? (
            <Badge
              variant={BadgeVariants.SECONDARY}
              size={ComponentSizes.SM}
              className="uppercase font-medium"
            >
              {price.provider}
            </Badge>
          ) : undefined
        }
        entityId={price?.id}
        timestamps={
          price
            ? {
                createdAt: price.created_at,
                updatedAt: price.updated_at,
              }
            : undefined
        }
        action={
          price ? (
            <div className="flex flex-wrap items-center gap-2">
              {can(ADMIN_ACTIONS.UPDATE, ADMIN_RESOURCES.AI_PRICES) && (
                <Button
                  size={ButtonSizes.SM}
                  variant={ButtonVariants.PRIMARY}
                  onClick={() =>
                    navigate(
                      AppRoutes.withId(
                        AppRoutes.client.protected.admin.AI_PRICE_EDIT,
                        price.id,
                      ),
                    )
                  }
                >
                  <iconsLib.pencilSquare className="mr-1.5 h-4 w-4 shrink-0" />
                  {t(AppLocales.Admin.Common.Actions.Edit)}
                </Button>
              )}
              {can(ADMIN_ACTIONS.DELETE, ADMIN_RESOURCES.AI_PRICES) && (
                <Button
                  size={ButtonSizes.SM}
                  variant={ButtonVariants.SECONDARY}
                  className="text-error border-error/30 hover:bg-error/10"
                  onClick={() => setIsDiscardDialogOpen(true)}
                >
                  <iconsLib.trash className="mr-1.5 h-4 w-4 shrink-0" />
                  {t(AppLocales.Admin.Common.Actions.Discard)}
                </Button>
              )}
            </div>
          ) : undefined
        }
      />

      {error ? (
        <AdminState
          icon={iconsLib.warning}
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : price ? (
        <div className="space-y-6">
          <DetailSection
            title={t(AppLocales.Admin.Ai.PriceDetail.Overview)}
            icon={iconsLib.cube}
          >
            <DetailGrid className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              <DetailField
                label={t(AppLocales.Admin.Ai.PricesTable.Provider)}
                value={
                  <Badge
                    variant={BadgeVariants.SECONDARY}
                    size={ComponentSizes.XS}
                    className="uppercase font-medium"
                  >
                    {price.provider}
                  </Badge>
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.PricesTable.Model)}
                value={
                  <span className="font-mono text-xs font-semibold text-base-content break-all select-all">
                    {price.model}
                  </span>
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.PricesTable.Currency)}
                value={
                  <span className="font-mono text-xs uppercase">
                    {price.currency}
                  </span>
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.PricesTable.Updated)}
                value={
                  price.updated_at ? (
                    <span className="tabular-nums text-xs">
                      <DateTime
                        value={price.updated_at}
                        format={DateTimeFormats.ADMIN}
                      />
                    </span>
                  ) : (
                    "-"
                  )
                }
              />
            </DetailGrid>
          </DetailSection>

          <DetailSection
            title={t(AppLocales.Admin.Ai.PriceDetail.Rates)}
            icon={iconsLib.banknotes}
          >
            <DetailGrid className="grid-cols-1 sm:grid-cols-3">
              <DetailField
                label={t(AppLocales.Admin.Ai.PricesTable.InputRate)}
                value={
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatAiRatePerMillion(price.input_cost_per_million)}
                  </span>
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.PricesTable.CachedRate)}
                value={
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {price.cached_cost_per_million != null
                      ? formatAiRatePerMillion(price.cached_cost_per_million)
                      : "-"}
                  </span>
                }
              />
              <DetailField
                label={t(AppLocales.Admin.Ai.PricesTable.OutputRate)}
                value={
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatAiRatePerMillion(price.output_cost_per_million)}
                  </span>
                }
              />
            </DetailGrid>
          </DetailSection>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={isDiscardDialogOpen}
        title={t(AppLocales.Admin.Common.Confirm.DiscardTitle)}
        message={t(AppLocales.Admin.Common.Confirm.DiscardMessage)}
        confirmLabel={t(AppLocales.Admin.Common.Actions.Discard)}
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        isDestructive={true}
        isLoading={isLoading}
        onClose={() => setIsDiscardDialogOpen(false)}
        onConfirm={() => void handleDiscard()}
      />
    </div>
  );
};

export default AdminAiPriceDetailPage;
