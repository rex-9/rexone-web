// src/modules/admin/product/pages/AdminProductForm.tsx

import React, { useState } from "react";
import {
  AdminProductInterval,
  IAdminProduct,
  IAdminProductConfig,
  IAdminProductFormValues,
} from "../types";
import {
  buildProductPayload,
  isOneTimeInterval,
  ProductPriceMode,
  resolveEffectiveStripeMinimumAmount,
  resolveStripeMinimumAmount,
  validateProductChannels,
} from "../productForm.utils";
import {
  Dropdown,
  FormActionRow,
  FormContainer,
  Radio,
  TextInput,
  Toggle,
} from "../../components";
import { Button, Image, NumberInput } from "../../../../design";
import { ButtonVariants, ComponentSizes } from "../../../../design/constants";
import { iconsLib } from "../../../../assets";
import { ADMIN_ACTIONS } from "../../constants";
import { PRODUCT_CURRENCY, PRODUCT_INTERVAL, PRODUCT_TYPE } from "../constants";
import {
  PAYMENT_CURRENCY_OPTIONS,
  PAYMENT_PROVIDERS,
} from "../../../payment/constants";
import {
  formatCurrencyOptionLabel,
  formatMoney,
  formatPriceFeedback,
  getCurrencyDecimals,
  getCurrencyStep,
  normalizeCurrency,
  toMajorUnits,
  toSmallestUnits,
} from "../../../../helpers";
import { t, AppLocales } from "../../../../locales";
import { AdminAssetSelectDialog } from "../../asset/components/AdminAssetSelectDialog";
import { ASSET_TYPES } from "../../asset/constants";

interface IAdminProductFormProps {
  mode: typeof ADMIN_ACTIONS.CREATE | typeof ADMIN_ACTIONS.EDIT;
  product?: IAdminProduct | null;
  config?: IAdminProductConfig | null;
  onSubmit: (values: IAdminProductFormValues) => void;
  onCancel: () => void;
}

const initialValues: IAdminProductFormValues = {
  code: "",
  name: "",
  description: "",
  unit_amount: 1000,
  currency: PRODUCT_CURRENCY.USD,
  interval: PRODUCT_INTERVAL.MONTH,
  active: true,
  enable_stripe: true,
  consumable: false,
  google_play_product_id: null,
  app_store_product_id: null,
};

const buildInitialValues = (
  product?: IAdminProduct | null,
): IAdminProductFormValues => {
  if (!product) return initialValues;

  const enableStripe = Boolean(
    product.stripe_price_id ||
      product.supported_providers?.includes(PAYMENT_PROVIDERS.STRIPE),
  );

  return {
    code: product.code || "",
    name: product.name || "",
    description: product.description || "",
    unit_amount: product.unit_amount,
    currency: product.currency || PRODUCT_CURRENCY.USD,
    interval: product.interval || PRODUCT_INTERVAL.ONE_TIME,
    active: product.active,
    enable_stripe: enableStripe,
    consumable: Boolean(product.consumable),
    google_play_product_id: product.google_play_product_id ?? null,
    app_store_product_id: product.app_store_product_id ?? null,
  };
};

export const AdminProductForm: React.FC<IAdminProductFormProps> = ({
  mode,
  product,
  config,
  onSubmit,
  onCancel,
}) => {
  const [values, setValues] = useState<IAdminProductFormValues>(() =>
    buildInitialValues(product),
  );
  const [priceMode, setPriceMode] = useState<ProductPriceMode>(() =>
    product?.free || product?.unit_amount === 0
      ? PRODUCT_TYPE.FREE
      : PRODUCT_TYPE.PREMIUM,
  );
  const isFree = priceMode === PRODUCT_TYPE.FREE;
  const [majorAmount, setMajorAmount] = useState<number>(() =>
    product?.free || product?.unit_amount === 0
      ? 0
      : toMajorUnits(
          product?.unit_amount ?? initialValues.unit_amount,
          product?.currency || PRODUCT_CURRENCY.USD,
        ),
  );
  const [googlePlayEnabled, setGooglePlayEnabled] = useState<boolean>(() =>
    Boolean(
      product?.google_play_product_id ||
        product?.supported_providers?.includes(PAYMENT_PROVIDERS.GOOGLE_PLAY),
    ),
  );
  const [appStoreEnabled, setAppStoreEnabled] = useState<boolean>(() =>
    Boolean(
      product?.app_store_product_id ||
        product?.supported_providers?.includes(PAYMENT_PROVIDERS.APP_STORE),
    ),
  );
  const [descriptionError, setDescriptionError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [priceError, setPriceError] = useState("");
  const [channelError, setChannelError] = useState("");
  const [googlePlaySkuError, setGooglePlaySkuError] = useState("");
  const [appStoreSkuError, setAppStoreSkuError] = useState("");
  const [thumbnailAssetId, setThumbnailAssetId] = useState<string | null>(
    product?.thumbnail_asset_id ?? null,
  );
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(
    product?.thumbnail_url ?? null,
  );
  const [isAssetPickerOpen, setIsAssetPickerOpen] = useState(false);

  const isEditMode = mode === ADMIN_ACTIONS.EDIT;
  const isOneTime = isOneTimeInterval(
    isFree ? PRODUCT_INTERVAL.ONE_TIME : values.interval,
  );
  const minLimit = resolveEffectiveStripeMinimumAmount(
    values.currency,
    config,
    !isFree && values.enable_stripe,
  );

  const currencyOptions =
    config?.currencies && config.currencies.length > 0
      ? config.currencies.map((code) => {
          const normalized = normalizeCurrency(code);
          return {
            value: normalized,
            label: formatCurrencyOptionLabel(normalized),
          };
        })
      : PAYMENT_CURRENCY_OPTIONS.map((opt) => ({
          value: opt.value,
          label: opt.label,
        }));

  const intervalLabelByValue = new Map<string, string>([
    [
      PRODUCT_INTERVAL.ONE_TIME,
      t(AppLocales.Admin.Products.Form.IntervalOneTime),
    ],
    [PRODUCT_INTERVAL.DAY, t(AppLocales.Admin.Products.Form.IntervalDaily)],
    [PRODUCT_INTERVAL.WEEK, t(AppLocales.Admin.Products.Form.IntervalWeekly)],
    [PRODUCT_INTERVAL.MONTH, t(AppLocales.Admin.Products.Form.IntervalMonthly)],
    [PRODUCT_INTERVAL.YEAR, t(AppLocales.Admin.Products.Form.IntervalYearly)],
  ]);
  const configuredIntervals =
    config?.intervals && config.intervals.length > 0
      ? config.intervals
      : [
          PRODUCT_INTERVAL.DAY,
          PRODUCT_INTERVAL.WEEK,
          PRODUCT_INTERVAL.MONTH,
          PRODUCT_INTERVAL.YEAR,
        ];
  const intervalOptions = [PRODUCT_INTERVAL.ONE_TIME, ...configuredIntervals].map(
    (interval) => ({
      value: interval,
      label:
        intervalLabelByValue.get(interval) ??
        interval.charAt(0).toUpperCase() + interval.slice(1),
    }),
  );

  const updateValue = <K extends keyof IAdminProductFormValues>(
    field: K,
    value: IAdminProductFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const updatePriceMode = (nextMode: ProductPriceMode) => {
    if (isEditMode) {
      return;
    }

    setPriceMode(nextMode);
    setPriceError("");
    setChannelError("");
    setGooglePlaySkuError("");
    setAppStoreSkuError("");
    const nextStripeEnabled =
      nextMode === PRODUCT_TYPE.FREE ? false : values.enable_stripe;
    const floor =
      resolveEffectiveStripeMinimumAmount(
        values.currency,
        config,
        nextStripeEnabled,
      ) ?? 0;
    const nextSmallest =
      nextMode === PRODUCT_TYPE.FREE
        ? 0
        : values.unit_amount > 0 && values.unit_amount >= floor
          ? values.unit_amount
          : Math.max(initialValues.unit_amount, floor);

    setMajorAmount(toMajorUnits(nextSmallest, values.currency));
    setValues((current) => ({
      ...current,
      unit_amount: nextSmallest,
      interval:
        nextMode === PRODUCT_TYPE.FREE
          ? PRODUCT_INTERVAL.ONE_TIME
          : current.interval || initialValues.interval,
      enable_stripe:
        nextMode === PRODUCT_TYPE.FREE
          ? false
          : current.enable_stripe ||
            (!googlePlayEnabled && !appStoreEnabled),
      consumable:
        nextMode === PRODUCT_TYPE.FREE ? false : current.consumable,
    }));
  };

  const handleToggleStripe = (checked: boolean) => {
    updateValue("enable_stripe", checked);
    if (channelError) setChannelError("");

    if (!checked) {
      if (priceError) setPriceError("");
      return;
    }

    if (!isFree) {
      const nextMin = resolveStripeMinimumAmount(values.currency, config);
      const currentSmallest = toSmallestUnits(majorAmount, values.currency);
      if (nextMin !== null && currentSmallest < nextMin) {
        setPriceError(
          t(AppLocales.Admin.Products.Form.MinPriceError, {
            amount: nextMin,
            formatted: formatMoney(nextMin, values.currency, { style: "code" }),
          }),
        );
      } else if (priceError) {
        setPriceError("");
      }
    }
  };

  const handleToggleGooglePlay = (checked: boolean) => {
    setGooglePlayEnabled(checked);
    if (channelError) setChannelError("");
    if (googlePlaySkuError) setGooglePlaySkuError("");
  };

  const handleToggleAppStore = (checked: boolean) => {
    setAppStoreEnabled(checked);
    if (channelError) setChannelError("");
    if (appStoreSkuError) setAppStoreSkuError("");
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const description = values.description.trim();
    if (!description) {
      setDescriptionError(
        t(AppLocales.Admin.Products.Form.DescriptionPlaceholder),
      );
      return;
    }

    const code = values.code?.trim();
    if (code && !/^[A-Za-z0-9]{10}$/.test(code)) {
      setCodeError(t(AppLocales.Admin.Products.Form.CodePlaceholder));
      return;
    }

    const channelValidation = validateProductChannels({
      isFree,
      enableStripe: values.enable_stripe,
      availableOnGooglePlay: googlePlayEnabled,
      googlePlayProductId: values.google_play_product_id,
      availableOnAppStore: appStoreEnabled,
      appStoreProductId: values.app_store_product_id,
    });

    if (!channelValidation.valid) {
      setChannelError(
        channelValidation.missingChannel
          ? t(AppLocales.Admin.Products.Form.ChannelsRequiredError)
          : "",
      );
      setGooglePlaySkuError(
        channelValidation.missingGooglePlaySku
          ? t(AppLocales.Admin.Products.Form.GooglePlayProductIdRequired)
          : "",
      );
      setAppStoreSkuError(
        channelValidation.missingAppStoreSku
          ? t(AppLocales.Admin.Products.Form.AppStoreProductIdRequired)
          : "",
      );
      return;
    }

    const smallestAmount = isFree
      ? 0
      : toSmallestUnits(majorAmount, values.currency);

    if (!isFree && (!Number.isFinite(majorAmount) || smallestAmount <= 0)) {
      setPriceError(t(AppLocales.Admin.Products.Form.PositivePriceError));
      return;
    }

    if (!isFree && minLimit !== null && smallestAmount < minLimit) {
      setPriceError(
        t(AppLocales.Admin.Products.Form.MinPriceError, {
          amount: minLimit,
          formatted: formatMoney(minLimit, values.currency, { style: "code" }),
        }),
      );
      return;
    }

    setDescriptionError("");
    setCodeError("");
    setPriceError("");
    setChannelError("");
    setGooglePlaySkuError("");
    setAppStoreSkuError("");

    onSubmit(
      buildProductPayload(
        {
          ...values,
          code,
          description,
          unit_amount: smallestAmount,
          thumbnail_asset_id: thumbnailAssetId,
        },
        priceMode,
        {
          availableOnGooglePlay: googlePlayEnabled,
          availableOnAppStore: appStoreEnabled,
        },
      ),
    );
  };

  return (
    <FormContainer onSubmit={handleSubmit}>
      {/* Thumbnail Selection Card */}
      <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md mb-2">
        <div className="w-28 h-20 rounded-xl overflow-hidden border border-glass-border bg-glass-card shrink-0 flex items-center justify-center">
          <Image
            src={thumbnailUrl || ""}
            alt={values.name || "Product Thumbnail"}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 text-center sm:text-left space-y-1">
          <span className="text-sm font-semibold text-base-content block">
            {t(AppLocales.Admin.Products.Form.ThumbnailLabel)}
          </span>
          <span className="text-xs text-base-content/60 block">
            {t(AppLocales.Admin.Products.Form.ThumbnailHelper)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={ButtonVariants.SECONDARY}
            size={ComponentSizes.SM}
            onClick={() => setIsAssetPickerOpen(true)}
          >
            <iconsLib.photo className="w-4 h-4 mr-1.5" />
            {t(AppLocales.Admin.Products.Form.ChooseThumbnail)}
          </Button>
          {(thumbnailUrl || thumbnailAssetId) && (
            <Button
              variant={ButtonVariants.FLAT}
              size={ComponentSizes.SM}
              className="text-error hover:bg-error/10"
              onClick={() => {
                setThumbnailAssetId("");
                setThumbnailUrl(null);
              }}
            >
              <iconsLib.trash className="w-4 h-4 mr-1" />
              {t(AppLocales.Admin.Products.Form.RemoveThumbnail)}
            </Button>
          )}
        </div>
      </div>

      <AdminAssetSelectDialog
        isOpen={isAssetPickerOpen}
        onClose={() => setIsAssetPickerOpen(false)}
        assetType={ASSET_TYPES.THUMBNAIL}
        selectedAssetId={thumbnailAssetId}
        onSelect={(asset) => {
          setThumbnailAssetId(asset.id);
          setThumbnailUrl(asset.url);
        }}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <TextInput
          label={t(AppLocales.Admin.Products.Form.NameLabel)}
          placeholder={t(AppLocales.Admin.Products.Form.NamePlaceholder)}
          value={values.name}
          required
          onChange={(event) => updateValue("name", event.target.value)}
        />

        <div className="flex flex-col">
          <TextInput
            label={t(AppLocales.Admin.Products.Form.CodeLabel)}
            placeholder={
              mode === ADMIN_ACTIONS.CREATE
                ? t(AppLocales.Admin.Products.Form.CodePlaceholder)
                : "e.g. A1b2C3d4E5"
            }
            value={values.code || ""}
            maxLength={10}
            disabled={mode === ADMIN_ACTIONS.EDIT}
            error={codeError}
            onChange={(event) => {
              updateValue("code", event.target.value);
              if (codeError) setCodeError("");
            }}
          />
          <p className="mt-1 text-caption text-base-content opacity-60">
            {mode === ADMIN_ACTIONS.CREATE
              ? "Optional 10-character alphanumeric code. Auto-generated if left blank."
              : "🔒 Product code is permanent and cannot be modified."}
          </p>
        </div>

        <div className="flex flex-col">
          <label className="mb-1 text-body-s font-medium text-base-content">
            {t(AppLocales.Admin.Products.Form.PriceLabel)}
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            {[PRODUCT_TYPE.PREMIUM, PRODUCT_TYPE.FREE].map((option) => {
              const isDisabled = isEditMode;

              return (
                <Radio
                  key={option}
                  name="price_type"
                  checked={priceMode === option}
                  disabled={isDisabled}
                  onChange={() => updatePriceMode(option)}
                  containerClassName={
                    isDisabled
                      ? "min-h-10 opacity-50 cursor-not-allowed"
                      : "min-h-10"
                  }
                >
                  {option === PRODUCT_TYPE.PREMIUM
                    ? "Paid Product"
                    : "Free Product"}
                </Radio>
              );
            })}
          </div>
          {isEditMode && (
            <p className="mt-1 text-caption text-base-content opacity-60">
              🔒 Product pricing type ({isFree ? "Free" : "Paid"}) cannot be
              changed after creation.
            </p>
          )}
        </div>

        <div className="flex flex-col">
          <NumberInput
            label={t(AppLocales.Admin.Products.Form.PriceLabel)}
            min={
              isFree || minLimit === null
                ? 0
                : toMajorUnits(minLimit, values.currency)
            }
            step={getCurrencyStep(values.currency)}
            value={isFree ? 0 : majorAmount}
            required={!isFree}
            disabled={isFree}
            allowDecimals={getCurrencyDecimals(values.currency) > 0}
            error={priceError}
            helperText={
              isFree
                ? undefined
                : minLimit !== null
                  ? t(AppLocales.Admin.Products.Form.MinPriceHelper, {
                      amount: minLimit,
                      formatted: formatMoney(minLimit, values.currency, { style: "code" }),
                    })
                  : t(AppLocales.Admin.Products.Form.StorePricingHelper)
            }
            onChange={(val) => {
              const nextMajor =
                val !== undefined && Number.isFinite(val) && val >= 0 ? val : 0;
              const nextSmallest = toSmallestUnits(nextMajor, values.currency);
              setMajorAmount(nextMajor);
              updateValue("unit_amount", nextSmallest);
              if (!isFree && minLimit !== null && nextSmallest < minLimit) {
                setPriceError(
                  t(AppLocales.Admin.Products.Form.MinPriceError, {
                    amount: minLimit,
                    formatted: formatMoney(minLimit, values.currency, { style: "code" }),
                  }),
                );
              } else if (priceError) {
                setPriceError("");
              }
            }}
          />
          {!isFree && (
            <div className="mt-1 text-xs text-base-content/70 font-mono">
              💡 {formatPriceFeedback(majorAmount, values.currency)}
            </div>
          )}
        </div>

        <TextInput
          label={t(AppLocales.Admin.Products.Form.DescriptionLabel)}
          placeholder={t(AppLocales.Admin.Products.Form.DescriptionPlaceholder)}
          value={values.description}
          required
          error={descriptionError}
          onChange={(event) => {
            updateValue("description", event.target.value);
            if (descriptionError) setDescriptionError("");
          }}
        />

        <Dropdown
          label={t(AppLocales.Admin.Products.Form.CurrencyLabel)}
          value={values.currency}
          disabled={isEditMode}
          onValueChange={(val) => {
            updateValue("currency", val);
            const nextMin = resolveEffectiveStripeMinimumAmount(
              val,
              config,
              !isFree && values.enable_stripe,
            );
            const currentSmallest = toSmallestUnits(majorAmount, val);
            if (nextMin !== null && currentSmallest < nextMin) {
              const defaultMajor = toMajorUnits(nextMin, val);
              setMajorAmount(defaultMajor);
              updateValue("unit_amount", nextMin);
            } else {
              setMajorAmount(toMajorUnits(currentSmallest, val));
              updateValue("unit_amount", currentSmallest);
            }
            if (priceError) setPriceError("");
          }}
          options={currencyOptions}
        />

        <div>
          <Dropdown
            label={t(AppLocales.Admin.Products.Form.IntervalLabel)}
            value={
              isFree
                ? PRODUCT_INTERVAL.ONE_TIME
                : values.interval || PRODUCT_INTERVAL.ONE_TIME
            }
            disabled={isFree}
            onValueChange={(val) => {
              const nextInterval = val as AdminProductInterval;
              updateValue("interval", nextInterval);
              if (!isOneTimeInterval(nextInterval) && values.consumable) {
                updateValue("consumable", false);
              }
            }}
            options={intervalOptions}
          />
          {isFree && (
            <p className="mt-1 text-caption text-base-content opacity-60">
              Free products are always one-time and cannot be recurring.
            </p>
          )}
        </div>

        {!isFree && isOneTime && (
          <div className="flex items-center rounded-xl border border-glass-border bg-glass-card p-3.5 shadow-glass-card backdrop-blur-md">
            <Toggle
              checked={Boolean(values.consumable)}
              onCheckedChange={(checked) => updateValue("consumable", checked)}
              label={t(AppLocales.Admin.Products.Form.ConsumableLabel)}
              description={t(AppLocales.Admin.Products.Form.ConsumableHelper)}
            />
          </div>
        )}
      </div>

      {!isFree && (
        <div className="rounded-xl border border-glass-border bg-glass-card p-5 shadow-glass-card backdrop-blur-md space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-base-content">
              {t(AppLocales.Admin.Products.Form.ChannelsTitle)}
            </h3>
            <p className="text-xs text-base-content/60">
              {t(AppLocales.Admin.Products.Form.ChannelsHelper)}
            </p>
          </div>

          {channelError && (
            <div className="flex items-center gap-2 rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-xs text-error">
              <iconsLib.warning className="h-4 w-4 shrink-0" />
              <span>{channelError}</span>
            </div>
          )}

          <div className="space-y-3">
            <div className="rounded-xl border border-glass-border bg-base-100/40 p-4">
              <Toggle
                checked={values.enable_stripe}
                onCheckedChange={handleToggleStripe}
                label={t(AppLocales.Admin.Products.Form.ChannelStripeLabel)}
                description={t(
                  AppLocales.Admin.Products.Form.ChannelStripeHelper,
                )}
              />
            </div>

            <div className="rounded-xl border border-glass-border bg-base-100/40 p-4 space-y-3">
              <Toggle
                checked={googlePlayEnabled}
                onCheckedChange={handleToggleGooglePlay}
                label={t(
                  AppLocales.Admin.Products.Form.ChannelGooglePlayLabel,
                )}
                description={t(
                  AppLocales.Admin.Products.Form.ChannelGooglePlayHelper,
                )}
              />
              {googlePlayEnabled && (
                <TextInput
                  label={t(
                    AppLocales.Admin.Products.Form.GooglePlayProductIdLabel,
                  )}
                  placeholder={t(
                    AppLocales.Admin.Products.Form
                      .GooglePlayProductIdPlaceholder,
                  )}
                  value={values.google_play_product_id || ""}
                  required
                  error={googlePlaySkuError}
                  className="font-mono"
                  onChange={(event) => {
                    updateValue("google_play_product_id", event.target.value);
                    if (googlePlaySkuError) setGooglePlaySkuError("");
                    if (channelError) setChannelError("");
                  }}
                />
              )}
            </div>

            <div className="rounded-xl border border-glass-border bg-base-100/40 p-4 space-y-3">
              <Toggle
                checked={appStoreEnabled}
                onCheckedChange={handleToggleAppStore}
                label={t(AppLocales.Admin.Products.Form.ChannelAppStoreLabel)}
                description={t(
                  AppLocales.Admin.Products.Form.ChannelAppStoreHelper,
                )}
              />
              {appStoreEnabled && (
                <TextInput
                  label={t(
                    AppLocales.Admin.Products.Form.AppStoreProductIdLabel,
                  )}
                  placeholder={t(
                    AppLocales.Admin.Products.Form
                      .AppStoreProductIdPlaceholder,
                  )}
                  value={values.app_store_product_id || ""}
                  required
                  error={appStoreSkuError}
                  className="font-mono"
                  onChange={(event) => {
                    updateValue("app_store_product_id", event.target.value);
                    if (appStoreSkuError) setAppStoreSkuError("");
                    if (channelError) setChannelError("");
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      <FormActionRow
        cancelLabel={t(AppLocales.Admin.Common.Actions.Cancel)}
        submitLabel={
          mode === ADMIN_ACTIONS.CREATE
            ? t(AppLocales.Admin.Products.Form.CreateProduct)
            : t(AppLocales.Admin.Products.Form.SaveProduct)
        }
        onCancel={onCancel}
      />
    </FormContainer>
  );
};
