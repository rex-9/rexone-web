import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppRoutes from "../../../../AppRoutes";
import { iconsLib } from "../../../../assets";
import { useLoading } from "../../../../contexts";
import { useToast } from "../../../../contexts/ToastContext";
import { Button } from "../../../../design";
import { ButtonSizes, ButtonVariants } from "../../../../design/constants";
import { useDocumentTitle } from "../../../../hooks";
import { AppLocales, t } from "../../../../locales";
import type { ICoupon } from "../../../payment/types";
import { AdminState, PageHeader } from "../../components";
import { ADMIN_ACTIONS } from "../../constants";
import PaymentController from "../payment.controller";
import {
  AdminCouponForm,
  type TAdminCouponFormSubmission,
} from "./AdminCouponForm";

export const AdminCouponEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { setLoading } = useLoading();

  const [coupon, setCoupon] = useState<ICoupon | null>(null);
  const [error, setError] = useState("");

  useDocumentTitle(
    coupon
      ? `${t(AppLocales.Admin.Common.Actions.Edit)}: ${coupon.code}`
      : t(AppLocales.Admin.Common.Actions.Edit),
  );

  useEffect(() => {
    if (!id) return;
    let active = true;

    const loadCoupon = async () => {
      setLoading(true);
      const result = await PaymentController.getCoupon(id);
      if (!active) return;
      setLoading(false);

      if (result.success && result.coupon) {
        setCoupon(result.coupon);
      } else {
        setError(result.error || t(AppLocales.Admin.Coupons.Errors.LoadOne));
      }
    };

    void loadCoupon();
    return () => {
      active = false;
    };
  }, [id, setLoading]);

  const backTo = coupon
    ? AppRoutes.withId(AppRoutes.client.protected.admin.COUPON_DETAIL, coupon.id)
    : id
      ? AppRoutes.withId(AppRoutes.client.protected.admin.COUPON_DETAIL, id)
      : AppRoutes.client.protected.admin.COUPONS;

  const handleSubmit = async (submission: TAdminCouponFormSubmission) => {
    if (!coupon || submission.kind !== "edit") return;

    setLoading(true, { overlay: false });
    const result = await PaymentController.updateCoupon(
      coupon.id,
      submission.payload,
    );
    setLoading(false, { overlay: false });

    if (result.success) {
      success(`${t(AppLocales.Admin.Common.Actions.Save)}: ${coupon.code}`);
      navigate(backTo);
    } else {
      toastError(result.error || "Failed to update coupon");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={
          coupon
            ? `${t(AppLocales.Admin.Common.Actions.Edit)}: ${coupon.code}`
            : t(AppLocales.Admin.Common.Actions.Edit)
        }
        description={coupon?.title || t(AppLocales.Admin.Coupons.DetailDescription)}
        action={
          <Button
            size={ButtonSizes.SM}
            variant={ButtonVariants.SECONDARY}
            className="shrink-0 gap-1.5"
            onClick={() => navigate(backTo)}
          >
            <iconsLib.arrowLeft className="h-4 w-4" />
            {t(AppLocales.Admin.Common.Actions.Back)}
          </Button>
        }
      />

      {error && !coupon ? (
        <AdminState
          title={t(AppLocales.Admin.Common.State.ErrorTitle)}
          message={error}
        />
      ) : coupon ? (
        <AdminCouponForm
          key={`${coupon.id}-${coupon.updated_at}`}
          mode={ADMIN_ACTIONS.EDIT}
          coupon={coupon}
          onSubmit={handleSubmit}
          onCancel={() => navigate(backTo)}
        />
      ) : null}
    </div>
  );
};

export default AdminCouponEditPage;
