// src/modules/admin/ai/pages/AdminAiPriceForm.tsx

import React, { useState } from "react";
import { t, AppLocales } from "../../../../locales";
import {
  AlertDialog,
  FormActionRow,
  FormContainer,
  NumberInput,
  TextInput,
} from "../../components";
import type { IAdminAiPrice, IAdminAiPriceFormValues } from "../types";

interface AdminAiPriceFormProps {
  mode: "create" | "edit";
  price?: IAdminAiPrice;
  onSubmit: (values: IAdminAiPriceFormValues) => Promise<void>;
  onCancel: () => void;
  errorMessage?: string;
  onClearError?: () => void;
}

export const AdminAiPriceForm: React.FC<AdminAiPriceFormProps> = ({
  mode,
  price,
  onSubmit,
  onCancel,
  errorMessage = "",
  onClearError,
}) => {
  const [provider, setProvider] = useState(price?.provider ?? "gemini");
  const [model, setModel] = useState(price?.model ?? "");
  const [currency, setCurrency] = useState(price?.currency ?? "USD");
  const [inputCostPerMillion, setInputCostPerMillion] = useState(
    price?.input_cost_per_million != null
      ? String(price.input_cost_per_million)
      : "",
  );
  const [cachedCostPerMillion, setCachedCostPerMillion] = useState(
    price?.cached_cost_per_million != null
      ? String(price.cached_cost_per_million)
      : "",
  );
  const [outputCostPerMillion, setOutputCostPerMillion] = useState(
    price?.output_cost_per_million != null
      ? String(price.output_cost_per_million)
      : "",
  );
  const [localError, setLocalError] = useState("");

  const activeAlert = localError || errorMessage;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");

    const normalizedProvider = provider.trim().toLowerCase();
    const normalizedModel = model.trim();
    const normalizedCurrency = currency.trim().toUpperCase() || "USD";
    const inputRate = Number(inputCostPerMillion);
    const outputRate = Number(outputCostPerMillion);
    const trimmedCached = cachedCostPerMillion.trim();
    const cachedRate = trimmedCached === "" ? null : Number(trimmedCached);

    if (
      !normalizedProvider ||
      !normalizedModel ||
      Number.isNaN(inputRate) ||
      inputRate < 0 ||
      Number.isNaN(outputRate) ||
      outputRate < 0 ||
      (cachedRate != null && (Number.isNaN(cachedRate) || cachedRate < 0))
    ) {
      setLocalError(
        mode === "create"
          ? t(AppLocales.Admin.Ai.Errors.CreatePrice)
          : t(AppLocales.Admin.Ai.Errors.UpdatePrice),
      );
      return;
    }

    await onSubmit({
      provider: normalizedProvider,
      model: normalizedModel,
      currency: normalizedCurrency,
      input_cost_per_million: inputRate,
      cached_cost_per_million: cachedRate,
      output_cost_per_million: outputRate,
    });
  };

  return (
    <>
      <AlertDialog
        isOpen={Boolean(activeAlert)}
        message={activeAlert}
        onClose={() => {
          setLocalError("");
          onClearError?.();
        }}
      />

      <FormContainer onSubmit={handleSubmit}>
        <div className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-3">
            <TextInput
              label={t(AppLocales.Admin.Ai.PriceForm.ProviderLabel)}
              placeholder={t(AppLocales.Admin.Ai.PriceForm.ProviderPlaceholder)}
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              required
              className="font-mono text-sm"
            />

            <TextInput
              label={t(AppLocales.Admin.Ai.PriceForm.ModelLabel)}
              placeholder={t(AppLocales.Admin.Ai.PriceForm.ModelPlaceholder)}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
              className="font-mono text-sm"
            />

            <TextInput
              label={t(AppLocales.Admin.Ai.PriceForm.CurrencyLabel)}
              placeholder={t(AppLocales.Admin.Ai.PriceForm.CurrencyPlaceholder)}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              required
              className="font-mono text-sm uppercase"
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <NumberInput
              label={t(AppLocales.Admin.Ai.PriceForm.InputCostLabel)}
              min={0}
              step={0.0001}
              value={inputCostPerMillion}
              onChange={(_val, raw) => setInputCostPerMillion(raw)}
              required
            />

            <NumberInput
              label={t(AppLocales.Admin.Ai.PriceForm.CachedCostLabel)}
              min={0}
              step={0.0001}
              value={cachedCostPerMillion}
              onChange={(_val, raw) => setCachedCostPerMillion(raw)}
            />

            <NumberInput
              label={t(AppLocales.Admin.Ai.PriceForm.OutputCostLabel)}
              min={0}
              step={0.0001}
              value={outputCostPerMillion}
              onChange={(_val, raw) => setOutputCostPerMillion(raw)}
              required
            />
          </div>

          <FormActionRow
            submitLabel={
              mode === "create"
                ? t(AppLocales.Admin.Ai.PriceForm.CreatePriceSubmit)
                : t(AppLocales.Admin.Ai.PriceForm.UpdatePriceSubmit)
            }
            cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
            onCancel={onCancel}
          />
        </div>
      </FormContainer>
    </>
  );
};

export default AdminAiPriceForm;
