// src/modules/admin/ai/pages/AdminAiPriceForm.tsx

import React, { useEffect, useMemo, useState } from "react";
import { t, AppLocales } from "../../../../locales";
import AiController from "../ai.controller";
import { AI_CUSTOM_MODEL_OPTION, AI_PRICING_CONSTANTS } from "../constants";
import {
  AlertDialog,
  Dropdown,
  FormActionRow,
  FormContainer,
  NumberInput,
  TextInput,
} from "../../components";
import type {
  IAdminAiConfig,
  IAdminAiPrice,
  IAdminAiPriceFormValues,
} from "../types";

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
  const [config, setConfig] = useState<IAdminAiConfig | null>(null);
  const [provider, setProvider] = useState(price?.provider ?? "");
  const [isCustomProvider, setIsCustomProvider] = useState(false);
  const [model, setModel] = useState(price?.model ?? "");
  const [currency, setCurrency] = useState(
    (price?.currency ?? AI_PRICING_CONSTANTS.CURRENCY).toUpperCase(),
  );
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

  useEffect(() => {
    let active = true;
    const loadConfig = async () => {
      const result = await AiController.getConfig();
      if (!active || !result.success || !result.config) return;
      setConfig(result.config);

      if (!price?.provider) {
        const fallbackProvider =
          result.config.default_provider ||
          result.config.providers[0]?.key ||
          "";
        setProvider((prev) => prev || fallbackProvider);
      } else {
        const exists = result.config.providers.some(
          (item) => item.key === price.provider,
        );
        if (!exists) {
          setIsCustomProvider(true);
        }
      }
    };
    void loadConfig();
    return () => {
      active = false;
    };
  }, [price?.provider]);

  const providerOptions = useMemo(() => {
    const base = (config?.providers || []).map((item) => ({
      value: item.key,
      label: item.label,
    }));
    if (
      price?.provider &&
      !base.some((opt) => opt.value === price.provider)
    ) {
      base.push({
        value: price.provider,
        label: price.provider,
      });
    }
    base.push({
      value: AI_CUSTOM_MODEL_OPTION,
      label: t(AppLocales.Admin.Ai.CustomModel),
    });
    return base;
  }, [config, price]);

  const handleProviderSelect = (selected: string) => {
    if (selected === AI_CUSTOM_MODEL_OPTION) {
      setIsCustomProvider(true);
      setProvider("");
      return;
    }
    setIsCustomProvider(false);
    setProvider(selected);
  };

  const activeAlert = localError || errorMessage;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");

    const normalizedProvider = provider.trim().toLowerCase();
    const normalizedModel = model.trim();
    const normalizedCurrency =
      currency.trim().toLowerCase() || AI_PRICING_CONSTANTS.CURRENCY;
    const trimmedInput = inputCostPerMillion.trim();
    const trimmedOutput = outputCostPerMillion.trim();
    const trimmedCached = cachedCostPerMillion.trim();
    const inputRate = trimmedInput === "" ? Number.NaN : Number(trimmedInput);
    const outputRate =
      trimmedOutput === "" ? Number.NaN : Number(trimmedOutput);
    const cachedRate = trimmedCached === "" ? null : Number(trimmedCached);

    if (
      !normalizedProvider ||
      !normalizedModel ||
      !Number.isFinite(inputRate) ||
      inputRate < 0 ||
      !Number.isFinite(outputRate) ||
      outputRate < 0 ||
      (cachedRate != null && (!Number.isFinite(cachedRate) || cachedRate < 0))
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
            <div className="space-y-2">
              <Dropdown
                label={t(AppLocales.Admin.Ai.PriceForm.ProviderLabel)}
                value={isCustomProvider ? AI_CUSTOM_MODEL_OPTION : provider}
                options={providerOptions}
                onValueChange={handleProviderSelect}
                searchable
              />
              {isCustomProvider && (
                <TextInput
                  placeholder={t(
                    AppLocales.Admin.Ai.PriceForm.ProviderPlaceholder,
                  )}
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  required
                  className="font-mono text-sm"
                />
              )}
            </div>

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
