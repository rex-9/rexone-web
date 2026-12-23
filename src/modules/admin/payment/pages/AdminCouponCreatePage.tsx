import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import { useLoading } from "../../../../contexts";
import { useToast } from "../../../../contexts/ToastContext";
import { Button, Dialog } from "../../../../design";
import { ButtonSizes, ButtonVariants } from "../../../../design/constants";
import { useDocumentTitle, usePermissions } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import { COUPON_TYPES } from "../../../payment/constants";
import type { ICoupon } from "../../../payment/types";
import { PageHeader } from "../../components";
import { ADMIN_ACTIONS, ADMIN_RESOURCES } from "../../constants";
import { formatMoney } from "../../../../helpers";
import PaymentController from "../payment.controller";
import {
  AdminCouponForm,
  type TAdminCouponFormSubmission,
} from "./AdminCouponForm";

export const AdminCouponCreatePage: React.FC = () => {
  useDocumentTitle(t(AppLocales.Admin.Coupons.CreateTitle));
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { setLoading } = useLoading();
  const { can, isLoading: permissionsLoading } = usePermissions();

  const [createdBatchCoupons, setCreatedBatchCoupons] = useState<
    ICoupon[] | null
  >(null);

  const handleSubmit = async (submission: TAdminCouponFormSubmission) => {
    setLoading(true);
    if (submission.kind === "batch") {
      const result = await PaymentController.createBatchCoupons(
        submission.payload,
      );
      setLoading(false);

      if (result.success && result.coupons.length > 0) {
        success(t(AppLocales.Admin.Coupons.Toasts.BatchCreateSuccess));
        setCreatedBatchCoupons(result.coupons);
      } else if (result.success) {
        success(t(AppLocales.Admin.Coupons.Toasts.BatchCreateSuccess));
        navigate(AppRoutes.client.protected.admin.COUPONS);
      } else {
        toastError(result.error || t(AppLocales.Admin.Coupons.Errors.Create));
      }
      return;
    }

    if (submission.kind === "create") {
      const result = await PaymentController.createCoupon(submission.payload);
      setLoading(false);

      if (result.success) {
        success(t(AppLocales.Admin.Coupons.Toasts.CreateSuccess));
        navigate(AppRoutes.client.protected.admin.COUPONS);
      } else {
        toastError(result.error || t(AppLocales.Admin.Coupons.Errors.Create));
      }
    }
  };

  const handleCopyAllCodes = () => {
    if (!createdBatchCoupons || createdBatchCoupons.length === 0) return;
    const codes = createdBatchCoupons.map((c) => c.code).join("\n");
    void navigator.clipboard.writeText(codes);
    success("All coupon codes copied to clipboard!");
  };

  const handleDownloadCodes = () => {
    if (!createdBatchCoupons || createdBatchCoupons.length === 0) return;
    const header = "Code,Type,Amount,Currency,ExpiresAt\n";
    const rows = createdBatchCoupons
      .map(
        (c) =>
          `"${c.code}","${c.coupon_type}","${c.amount}","${c.currency || ""}","${c.expires_at || ""}"`,
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `coupons_batch_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (
    !permissionsLoading &&
    !can(ADMIN_ACTIONS.CREATE, ADMIN_RESOURCES.PAYMENT_COUPONS)
  ) {
    return (
      <div className="text-center py-12 text-error">
        {t(AppLocales.Admin.Coupons.Errors.Create)}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={t(AppLocales.Admin.Coupons.CreateTitle)}
        description={t(AppLocales.Admin.Coupons.CreateDescription)}
        action={
          <Button
            size={ButtonSizes.SM}
            variant={ButtonVariants.SECONDARY}
            className="shrink-0 gap-1.5"
            onClick={() => navigate(AppRoutes.client.protected.admin.COUPONS)}
          >
            <iconsLib.arrowLeft className="h-4 w-4" />
            {t(AppLocales.Admin.Common.Actions.Back)}
          </Button>
        }
      />

      <AdminCouponForm
        mode={ADMIN_ACTIONS.CREATE}
        onSubmit={handleSubmit}
        onCancel={() => navigate(AppRoutes.client.protected.admin.COUPONS)}
      />

      {/* Post-Batch Generation Results Modal */}
      <Dialog
        isOpen={Boolean(createdBatchCoupons && createdBatchCoupons.length > 0)}
        onClose={() => {
          setCreatedBatchCoupons(null);
          navigate(AppRoutes.client.protected.admin.COUPONS);
        }}
        title={`${createdBatchCoupons?.length ?? 0} Coupons Generated`}
        className="max-w-lg"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={ButtonVariants.SECONDARY}
                size={ButtonSizes.SM}
                onClick={handleCopyAllCodes}
                className="gap-1.5"
              >
                <iconsLib.copy className="h-4 w-4" />
                Copy All
              </Button>
              <Button
                type="button"
                variant={ButtonVariants.SECONDARY}
                size={ButtonSizes.SM}
                onClick={handleDownloadCodes}
                className="gap-1.5"
              >
                <iconsLib.download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>
            <Button
              type="button"
              variant={ButtonVariants.PRIMARY}
              size={ButtonSizes.SM}
              onClick={() => {
                setCreatedBatchCoupons(null);
                navigate(AppRoutes.client.protected.admin.COUPONS);
              }}
            >
              {t(AppLocales.Admin.Common.Actions.Done)}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-base-content/70">
            {t(AppLocales.Admin.Coupons.Toasts.BatchCreateSuccess)}
          </p>
          <div className="max-h-60 overflow-y-auto rounded-lg border border-base-300 bg-base-200/50 p-3 font-mono text-xs text-base-content space-y-1">
            {createdBatchCoupons?.map((c) => (
              <div
                key={c.id || c.code}
                className="flex justify-between items-center py-1 border-b border-base-300/40 last:border-0"
              >
                <span className="font-semibold text-primary">{c.code}</span>
                <span className="text-base-content/60">
                  {c.coupon_type === COUPON_TYPES.PERCENTAGE
                    ? `${c.amount}% off`
                    : formatMoney(c.amount, c.currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Dialog>
    </div>
  );
};
export default AdminCouponCreatePage;
