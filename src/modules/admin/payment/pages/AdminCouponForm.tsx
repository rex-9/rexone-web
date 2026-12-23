import React, { useEffect, useState } from "react";
import { iconsLib } from "../../../../assets";
import { useLoading } from "../../../../contexts";
import { useToast } from "../../../../contexts/ToastContext";
import { Button, Dropdown } from "../../../../design";
import {
  Checkbox,
  DateTimePicker,
  FormContainer,
  NumberInput,
  TextArea,
  TextInput,
} from "../../../../design/components/form";
import { ButtonVariants, ComponentSizes } from "../../../../design/constants";
import { usePermissions } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import {
  COUPON_TYPES,
  MAX_PERCENTAGE_DISCOUNT,
  PAYMENT_CURRENCIES,
  PAYMENT_CURRENCY_OPTIONS,
  type TCouponType,
} from "../../../payment/constants";
import ClientPaymentController from "../../../payment/payment.controller";
import type { ICoupon, IProduct } from "../../../payment/types";
import { ADMIN_ACTIONS, ADMIN_RESOURCES } from "../../constants";
import {
  formatMoney,
  getCurrencyDecimals,
  getCurrencyStep,
  toMajorUnits,
  toSmallestUnits,
} from "../../../../helpers";
import RoleController from "../../role/role.controller";
import AdminPaymentController from "../payment.controller";
import type { IAdminRole } from "../../role/types";
import { COUPON_METADATA_KEYS, COUPON_SYNC_STATUS } from "../constants";
import type {
  IBatchCreateCouponPayload,
  ICreateCouponPayload,
} from "../types";

export type TAdminCouponFormSubmission =
  | { kind: "create"; payload: ICreateCouponPayload }
  | { kind: "batch"; payload: IBatchCreateCouponPayload }
  | { kind: "edit"; payload: Partial<ICreateCouponPayload> };

export interface IAdminCouponFormProps {
  mode: typeof ADMIN_ACTIONS.CREATE | typeof ADMIN_ACTIONS.EDIT;
  coupon?: ICoupon | null;
  onSubmit: (submission: TAdminCouponFormSubmission) => Promise<void> | void;
  onCancel: () => void;
}

export const AdminCouponForm: React.FC<IAdminCouponFormProps> = ({
  mode,
  coupon,
  onSubmit,
  onCancel,
}) => {
  const { error: toastError } = useToast();
  const { isLoading } = useLoading();
  const { can } = usePermissions();

  const isEditMode = mode === ADMIN_ACTIONS.EDIT;
  const canReadRoles = can(ADMIN_ACTIONS.READ, ADMIN_RESOURCES.IAM_ROLES);

  const [isBatch, setIsBatch] = useState(false);

  // Form Fields
  const [title, setTitle] = useState(() => coupon?.title || "");
  const [description, setDescription] = useState(
    () => coupon?.description || "",
  );
  const [active, setActive] = useState(() => Boolean(coupon?.active ?? true));
  const [code, setCode] = useState("");
  const [batchCount, setBatchCount] = useState(10);
  const [batchCouponLimit, setBatchCouponLimit] = useState(100);

  useEffect(() => {
    if (isEditMode) return;
    let activeFlag = true;
    const loadCouponLimit = async () => {
      const result = await AdminPaymentController.getCoupons({ limit: 1 });
      const limit = result.config?.batch_coupon_limit;
      if (activeFlag && typeof limit === "number" && limit > 0) {
        setBatchCouponLimit(limit);
      }
    };
    void loadCouponLimit();
    return () => {
      activeFlag = false;
    };
  }, [isEditMode]);
  const [batchPrefix, setBatchPrefix] = useState("PROMO");
  const [couponType, setCouponType] = useState<TCouponType>(
    COUPON_TYPES.PERCENTAGE,
  );
  const [amount, setAmount] = useState<number>(20);
  const [currency, setCurrency] = useState<string>(PAYMENT_CURRENCIES.USD);
  const [maxUsage, setMaxUsage] = useState<number>(0);
  const [maxUsagePerUser, setMaxUsagePerUser] = useState<number>(() =>
    isEditMode ? (coupon?.max_usage_per_user ?? 0) : 1,
  );
  const [expiresAt, setExpiresAt] = useState("");

  // Targeting
  const [roles, setRoles] = useState<IAdminRole[]>([]);
  const [products, setProducts] = useState<IProduct[]>([]);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>(
    () => coupon?.target_role_ids || [],
  );
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    () => coupon?.target_product_ids || [],
  );
  const [targetUserEmailsInput, setTargetUserEmailsInput] = useState(() =>
    (coupon?.target_user_ids || []).join(", "),
  );

  const isSyncFailed =
    coupon?.metadata?.[COUPON_METADATA_KEYS.STATUS] ===
    COUPON_SYNC_STATUS.FAILED;

  useEffect(() => {
    let activeRequest = true;
    const fetchDependencies = async () => {
      const rolePromise = canReadRoles
        ? RoleController.getRoles({ limit: 100 })
        : Promise.resolve({ success: false, roles: [] as IAdminRole[] });
      const prodPromise = ClientPaymentController.getProducts({ limit: 100 });

      const [roleRes, prodRes] = await Promise.all([rolePromise, prodPromise]);
      if (!activeRequest) return;
      if (roleRes.success) setRoles(roleRes.roles);
      if (prodRes.success) setProducts(prodRes.products);
    };
    void fetchDependencies();
    return () => {
      activeRequest = false;
    };
  }, [canReadRoles]);

  const toggleRoleSelection = (roleId: string) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : [...prev, roleId],
    );
  };

  const toggleProductSelection = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toastError(t(AppLocales.Admin.Coupons.Form.TitleLabel));
      return;
    }

    const parsedTargetUsers = targetUserEmailsInput
      .split(/[,;\n\s]+/)
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);

    if (isEditMode) {
      const safeMaxUsagePerUser =
        Number.isFinite(maxUsagePerUser) && maxUsagePerUser >= 0
          ? Math.floor(maxUsagePerUser)
          : 0;
      await onSubmit({
        kind: "edit",
        payload: {
          title: title.trim(),
          description: description.trim(),
          active,
          max_usage_per_user: safeMaxUsagePerUser,
          target_role_ids: canReadRoles ? selectedRoleIds : [],
          target_product_ids: selectedProductIds,
          target_user_ids: parsedTargetUsers,
        },
      });
      return;
    }

    if (!isBatch) {
      const cleanCode = code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
      if (!cleanCode) {
        toastError(t(AppLocales.Admin.Coupons.Form.CodeLabel));
        return;
      }
      if (cleanCode.length < 6) {
        toastError(t(AppLocales.Admin.Coupons.Form.CodeInvalid));
        return;
      }
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      toastError(t(AppLocales.Admin.Coupons.Form.AmountLabel));
      return;
    }

    if (
      couponType === COUPON_TYPES.PERCENTAGE &&
      amount > MAX_PERCENTAGE_DISCOUNT
    ) {
      toastError(t(AppLocales.Admin.Coupons.Form.PercentagePlaceholder));
      return;
    }

    const finalAmount =
      couponType === COUPON_TYPES.PERCENTAGE
        ? Math.round(amount)
        : toSmallestUnits(amount, currency);

    if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
      toastError(t(AppLocales.Admin.Coupons.Form.AmountLabel));
      return;
    }

    if (
      couponType === COUPON_TYPES.PERCENTAGE &&
      finalAmount > MAX_PERCENTAGE_DISCOUNT
    ) {
      toastError(t(AppLocales.Admin.Coupons.Form.PercentagePlaceholder));
      return;
    }

    const safeMaxUsage =
      Number.isFinite(maxUsage) && maxUsage >= 0 ? Math.floor(maxUsage) : 0;
    const safeMaxUsagePerUser =
      Number.isFinite(maxUsagePerUser) && maxUsagePerUser > 0
        ? Math.floor(maxUsagePerUser)
        : 1;

    if (safeMaxUsage > 0 && safeMaxUsagePerUser > safeMaxUsage) {
      toastError(t(AppLocales.Admin.Coupons.Form.MaxPerUserExceedsMax));
      return;
    }

    const targetUserEmails = parsedTargetUsers.filter((entry) =>
      entry.includes("@"),
    );
    const targetUserIds = parsedTargetUsers.filter(
      (entry) => !entry.includes("@"),
    );

    const basePayload: ICreateCouponPayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      coupon_type: couponType,
      amount: finalAmount,
      currency: currency || undefined,
      max_usage: safeMaxUsage,
      max_usage_per_user: safeMaxUsagePerUser,
      expires_at: expiresAt || undefined,
      target_role_ids: canReadRoles ? selectedRoleIds : [],
      target_product_ids: selectedProductIds,
      target_user_ids: targetUserIds.length > 0 ? targetUserIds : undefined,
      target_user_emails:
        targetUserEmails.length > 0 ? targetUserEmails : undefined,
    };

    if (isBatch) {
      const cleanPrefix = batchPrefix
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
      const safeBatchCount = Number.isFinite(batchCount)
        ? Math.floor(batchCount)
        : 1;
      const clampedBatchCount = Math.min(
        Math.max(1, safeBatchCount),
        batchCouponLimit,
      );
      await onSubmit({
        kind: "batch",
        payload: {
          count: clampedBatchCount,
          prefix: cleanPrefix,
          coupon: basePayload,
        },
      });
      return;
    }

    const cleanCode = code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    await onSubmit({
      kind: "create",
      payload: {
        ...basePayload,
        code: cleanCode,
      },
    });
  };

  const currencyDecimals = getCurrencyDecimals(currency);
  const fixedAmountStep = getCurrencyStep(currency);
  const amountMin =
    couponType === COUPON_TYPES.PERCENTAGE ? 1 : fixedAmountStep;
  const amountMax =
    couponType === COUPON_TYPES.PERCENTAGE
      ? MAX_PERCENTAGE_DISCOUNT
      : currencyDecimals === 0
        ? 100000000
        : 100000;
  const amountStep =
    couponType === COUPON_TYPES.PERCENTAGE ? 1 : fixedAmountStep;

  return (
    <FormContainer onSubmit={handleSubmit} className="space-y-6">
      {!isEditMode && (
        <div className="rounded-xl border border-glass-border bg-glass-card p-4 shadow-glass-card backdrop-blur-md flex items-center justify-between">
          <div>
            <span className="font-semibold text-base-content block">
              {t(AppLocales.Admin.Coupons.Form.TypeLabel)}
            </span>
            <span className="text-xs text-base-content/60">
              {t(AppLocales.Admin.Coupons.Form.BatchHelper)}
            </span>
          </div>
          <div className="flex bg-glass-card border border-glass-border p-1 rounded-xl shadow-glass-card backdrop-blur-md gap-1">
            <Button
              type="button"
              variant={!isBatch ? ButtonVariants.PRIMARY : ButtonVariants.FLAT}
              size={ComponentSizes.SM}
              onClick={() => setIsBatch(false)}
            >
              {t(AppLocales.Admin.Coupons.Form.SingleMode)}
            </Button>
            <Button
              type="button"
              variant={isBatch ? ButtonVariants.PRIMARY : ButtonVariants.FLAT}
              size={ComponentSizes.SM}
              onClick={() => setIsBatch(true)}
            >
              {t(AppLocales.Admin.Coupons.Form.BatchMode)}
            </Button>
          </div>
        </div>
      )}

      {/* Basic Information */}
      <div className="rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-4">
        <h3 className="font-bold text-base text-base-content font-primary">
          {t(AppLocales.Admin.Coupons.DetailTitle)}
        </h3>

        <TextInput
          label={`${t(AppLocales.Admin.Coupons.Form.TitleLabel)} *`}
          placeholder={t(AppLocales.Admin.Coupons.Form.TitlePlaceholder)}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <TextArea
          label={t(AppLocales.Admin.Coupons.Form.DescriptionLabel)}
          placeholder={t(AppLocales.Admin.Coupons.Form.DescriptionPlaceholder)}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />

        {isEditMode ? (
          <div>
            <Checkbox
              checked={active}
              disabled={isSyncFailed}
              onChange={(e) => setActive(e.target.checked)}
              containerClassName="py-2"
            >
              <span>{t(AppLocales.Admin.Coupons.Tabs.Active)}</span>
            </Checkbox>
            {isSyncFailed && (
              <p className="text-xs text-error mt-1">
                {t(AppLocales.Admin.Coupons.Status.SyncFailedHelper)}
              </p>
            )}
          </div>
        ) : !isBatch ? (
          <TextInput
            label={`${t(AppLocales.Admin.Coupons.Form.CodeLabel)} *`}
            placeholder={t(AppLocales.Admin.Coupons.Form.CodePlaceholder)}
            value={code}
            onChange={(e) =>
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
            }
            helperText={t(AppLocales.Admin.Coupons.Form.CodeHelper)}
            className="font-mono uppercase tracking-wider"
            required
          />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <TextInput
              label={t(AppLocales.Admin.Coupons.Form.BatchPrefixLabel)}
              placeholder={t(
                AppLocales.Admin.Coupons.Form.BatchPrefixPlaceholder,
              )}
              value={batchPrefix}
              onChange={(e) =>
                setBatchPrefix(
                  e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                )
              }
              helperText={t(AppLocales.Admin.Coupons.Form.BatchHelper)}
              className="font-mono uppercase"
            />
            <NumberInput
              label={t(AppLocales.Admin.Coupons.Form.BatchCountLabel)}
              min={1}
              max={batchCouponLimit}
              step={1}
              allowDecimals={false}
              value={batchCount}
              onChange={(val) => setBatchCount(val ?? 1)}
              required
            />
          </div>
        )}
      </div>

      {/* Discount Configuration */}
      {!isEditMode && (
        <div className="rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-4">
          <h3 className="font-bold text-base text-base-content font-primary">
            {t(AppLocales.Admin.Coupons.Table.Discount)}
          </h3>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-body-s font-medium mb-1 block">
                {t(AppLocales.Admin.Coupons.Form.TypeLabel)}
              </label>
              <Dropdown
                value={couponType}
                onValueChange={(val) => setCouponType(val as TCouponType)}
                options={[
                  {
                    value: COUPON_TYPES.PERCENTAGE,
                    label: t(AppLocales.Admin.Coupons.Form.TypePercentage),
                  },
                  {
                    value: COUPON_TYPES.FIXED,
                    label: t(AppLocales.Admin.Coupons.Form.TypeFixed),
                  },
                ]}
              />
            </div>

            <NumberInput
              label={`${t(AppLocales.Admin.Coupons.Form.AmountLabel)} *`}
              min={amountMin}
              max={amountMax}
              step={amountStep}
              allowDecimals={
                couponType !== COUPON_TYPES.PERCENTAGE && currencyDecimals > 0
              }
              value={amount}
              onChange={(val) => setAmount(val ?? 0)}
              required
            />

            <div>
              <label className="text-body-s font-medium mb-1 block">
                {t(AppLocales.Admin.Coupons.Form.CurrencyLabel)}
              </label>
              <Dropdown
                value={currency}
                onValueChange={(val) => {
                  setCurrency(val);
                  if (couponType === COUPON_TYPES.FIXED && Number.isFinite(amount)) {
                    setAmount(toMajorUnits(toSmallestUnits(amount, val), val));
                  }
                }}
                options={[...PAYMENT_CURRENCY_OPTIONS]}
              />
            </div>
          </div>
        </div>
      )}

      {/* Usage Limits & Expiration */}
      <div className="rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-4">
        <h3 className="font-bold text-base text-base-content font-primary">
          {t(AppLocales.Admin.Coupons.Table.Usage)}
        </h3>

        <div
          className={`grid gap-4 items-start ${
            isEditMode ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-3"
          }`}
        >
          {!isEditMode && (
            <NumberInput
              label={t(AppLocales.Admin.Coupons.Form.MaxUsageLabel)}
              min={0}
              step={1}
              allowDecimals={false}
              value={maxUsage}
              onChange={(val) => setMaxUsage(val ?? 0)}
              placeholder={t(AppLocales.Admin.Coupons.Form.MaxUsagePlaceholder)}
              tooltip={t(AppLocales.Admin.Coupons.Form.MaxUsageTooltip)}
            />
          )}

          <NumberInput
            label={t(AppLocales.Admin.Coupons.Form.MaxPerUserLabel)}
            min={isEditMode ? 0 : 1}
            step={1}
            allowDecimals={false}
            value={maxUsagePerUser}
            onChange={(val) => setMaxUsagePerUser(val ?? (isEditMode ? 0 : 1))}
            placeholder={t(
              AppLocales.Admin.Coupons.Form.MaxPerUserPlaceholder,
            )}
          />

          {!isEditMode && (
            <DateTimePicker
              label={t(AppLocales.Admin.Coupons.Form.ExpiresLabel)}
              type="datetime-local"
              value={expiresAt}
              onChange={setExpiresAt}
              min={new Date().toISOString()}
            />
          )}
        </div>
      </div>

      {/* Targeting Restrictions (Roles & Products) */}
      <div className="rounded-xl border border-glass-border bg-glass-card p-6 shadow-glass-card backdrop-blur-md space-y-4">
        <div>
          <h3 className="font-bold text-base text-base-content font-primary">
            {t(AppLocales.Admin.Coupons.Detail.TargetingRestrictions)}
          </h3>
          <p className="text-xs text-base-content/60">
            {t(AppLocales.Admin.Coupons.Detail.TargetingAllRoles)}
          </p>
        </div>

        {canReadRoles && roles.length > 0 && (
          <div>
            <label className="text-body-s font-semibold text-base-content block mb-2">
              {t(AppLocales.Admin.Coupons.Detail.TargetRoles)}
            </label>
            <div className="flex flex-wrap gap-3">
              {roles.map((role) => (
                <label
                  key={role.id}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-xs font-medium transition-colors ${
                    selectedRoleIds.includes(role.id)
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-base-300 hover:bg-base-200"
                  }`}
                >
                  <Checkbox
                    checked={selectedRoleIds.includes(role.id)}
                    onChange={() => toggleRoleSelection(role.id)}
                  />
                  <span>{role.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {products.length > 0 && (
          <div>
            <label className="text-body-s font-semibold text-base-content block mb-2">
              {t(AppLocales.Admin.Coupons.Detail.TargetProducts)}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {products.map((prod) => (
                <label
                  key={prod.id}
                  className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer text-xs font-medium transition-colors ${
                    selectedProductIds.includes(prod.id)
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-base-300 hover:bg-base-200"
                  }`}
                >
                  <Checkbox
                    checked={selectedProductIds.includes(prod.id)}
                    onChange={() => toggleProductSelection(prod.id)}
                  />
                  <div className="truncate">
                    <span className="font-bold block truncate">{prod.name}</span>
                    <span className="text-base-content/60">
                      {prod.free || prod.unit_amount === 0
                        ? t(AppLocales.Admin.Products.Providers.Free)
                        : formatMoney(prod.unit_amount, prod.currency)}{" "}
                      {prod.recurring ? `/${prod.period_label}` : ""}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        <TextArea
          label={t(AppLocales.Admin.Coupons.Detail.TargetUsers)}
          placeholder={t(AppLocales.Admin.Coupons.Form.TargetUsersPlaceholder)}
          value={targetUserEmailsInput}
          onChange={(e) => setTargetUserEmailsInput(e.target.value)}
          helperText={t(AppLocales.Admin.Coupons.Form.TargetUsersHelper)}
          rows={2}
        />
      </div>

      {/* Action Row */}
      <div className="flex justify-end gap-3 pt-4">
        <Button
          type="button"
          variant={ButtonVariants.FLAT}
          size={ComponentSizes.MD}
          onClick={onCancel}
          disabled={isLoading}
        >
          {t(AppLocales.Admin.Common.Actions.Cancel)}
        </Button>
        <Button
          type="submit"
          variant={ButtonVariants.PRIMARY}
          size={ComponentSizes.MD}
          disabled={isLoading}
        >
          {isEditMode ? (
            <>
              <iconsLib.pencilSquare className="w-4 h-4 mr-1.5" />
              {t(AppLocales.Admin.Common.Actions.Save)}
            </>
          ) : isBatch ? (
            t(AppLocales.Admin.Coupons.Form.SubmitBatch)
          ) : (
            t(AppLocales.Admin.Coupons.Form.SubmitSingle)
          )}
        </Button>
      </div>
    </FormContainer>
  );
};
