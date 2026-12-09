// src/modules/admin/ai/pages/AdminAiPriceCreatePage.tsx

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { useLoading } from "../../../../contexts/LoadingContext";
import { useToast } from "../../../../contexts/ToastContext";
import { DetailHeader } from "../../../../design";
import { useDocumentTitle } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import AiController from "../ai.controller";
import type { IAdminAiPriceFormValues } from "../types";
import { AdminAiPriceForm } from "./AdminAiPriceForm";

export const AdminAiPriceCreatePage: React.FC = () => {
  useDocumentTitle(`${t(AppLocales.Admin.Ai.PriceCreateTitle)} | Admin`);

  const navigate = useNavigate();
  const toast = useToast();
  const { setLoading } = useLoading();
  const [errorMessage, setErrorMessage] = useState("");

  const listPath = AppRoutes.client.protected.admin.AI_PRICES;

  const handleCreate = async (values: IAdminAiPriceFormValues) => {
    setErrorMessage("");
    setLoading(true);
    const result = await AiController.createPrice(values);
    setLoading(false);

    if (result.success && result.price) {
      toast.success(t(AppLocales.Admin.Ai.Toasts.PriceCreateSuccess));
      navigate(
        AppRoutes.withId(
          AppRoutes.client.protected.admin.AI_PRICE_DETAIL,
          result.price.id,
        ),
      );
    } else {
      setErrorMessage(result.error || t(AppLocales.Admin.Ai.Errors.CreatePrice));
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
          { label: t(AppLocales.Admin.Ai.PriceCreateTitle) },
        ]}
        title={t(AppLocales.Admin.Ai.PriceCreateTitle)}
        description={t(AppLocales.Admin.Ai.PriceCreateDescription)}
        backTo={listPath}
      />

      <AdminAiPriceForm
        mode="create"
        onSubmit={handleCreate}
        onCancel={() => navigate(listPath)}
        errorMessage={errorMessage}
        onClearError={() => setErrorMessage("")}
      />
    </div>
  );
};

export default AdminAiPriceCreatePage;
