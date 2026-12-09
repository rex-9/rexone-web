// src/modules/admin/ai/pages/AdminAiPriceEditPage.tsx

import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import { DetailHeader } from "../../../../design";
import { useDocumentTitle } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import { AdminState } from "../../components";
import AiController from "../ai.controller";
import type { IAdminAiPrice, IAdminAiPriceFormValues } from "../types";
import { AdminAiPriceForm } from "./AdminAiPriceForm";

export const AdminAiPriceEditPage: React.FC = () => {
  useDocumentTitle(`${t(AppLocales.Admin.Ai.PriceEditTitle)} | Admin`);

  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { setLoading } = useLoading();

  const [price, setPrice] = useState<IAdminAiPrice | null>(null);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const listPath = AppRoutes.client.protected.admin.AI_PRICES;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const loadPrice = async () => {
      setLoading(true);
      setLoadError("");
      const result = await AiController.getPrice(id);
      if (cancelled) return;
      setLoading(false);

      if (result.success && result.price) {
        setPrice(result.price);
      } else {
        setLoadError(result.error || t(AppLocales.Admin.Ai.Errors.LoadPrice));
      }
    };

    void loadPrice();
    return () => {
      cancelled = true;
    };
  }, [id, setLoading]);

  const handleUpdate = async (values: IAdminAiPriceFormValues) => {
    if (!id) return;
    setSubmitError("");
    setLoading(true);
    const result = await AiController.updatePrice(id, values);
    setLoading(false);

    if (result.success && result.price) {
      toast.success(t(AppLocales.Admin.Ai.Toasts.PriceUpdateSuccess));
      navigate(
        AppRoutes.withId(
          AppRoutes.client.protected.admin.AI_PRICE_DETAIL,
          result.price.id,
        ),
      );
    } else {
      setSubmitError(result.error || t(AppLocales.Admin.Ai.Errors.UpdatePrice));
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
          { label: price?.model || t(AppLocales.Admin.Ai.PriceEditTitle) },
        ]}
        title={t(AppLocales.Admin.Ai.PriceEditTitle)}
        description={t(AppLocales.Admin.Ai.PriceEditDescription)}
        entityId={price?.id}
        backTo={listPath}
      />

      {loadError ? (
        <AdminState
          icon={iconsLib.warning}
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={loadError}
        />
      ) : price ? (
        <AdminAiPriceForm
          mode="edit"
          price={price}
          onSubmit={handleUpdate}
          onCancel={() =>
            navigate(
              AppRoutes.withId(
                AppRoutes.client.protected.admin.AI_PRICE_DETAIL,
                price.id,
              ),
            )
          }
          errorMessage={submitError}
          onClearError={() => setSubmitError("")}
        />
      ) : null}
    </div>
  );
};

export default AdminAiPriceEditPage;
