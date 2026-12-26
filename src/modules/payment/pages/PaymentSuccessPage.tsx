import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useToast } from "../../../contexts/ToastContext";
import { Button } from "../../../design/components/button/Button";
import { ButtonVariants } from "../../../design/constants";
import AppRoutes from "../../../AppRoutes";
import { t, AppLocales } from "../../../locales";
import { PaymentController } from "..";

export const PaymentSuccessPage: React.FC = () => {
  const { success, error } = useToast();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [verifying, setVerifying] = useState(!!sessionId);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;
    if (sessionId) {
      setVerifying(true);
      setVerifyError(null);
      void PaymentController.getSessionStatus(sessionId).then((result) => {
        if (!active) return;
        setVerifying(false);
        if (result.success) {
          success(t(AppLocales.Payment.SuccessDesc));
        } else {
          const msg = result.error || t(AppLocales.Common.Network.ConnectionError);
          setVerifyError(msg);
          error(msg);
        }
      });
    } else {
      success(t(AppLocales.Payment.SuccessDesc));
    }

    return () => {
      active = false;
    };
  }, [sessionId, success, error, retryTick]);

  return (
    <div className="max-w-md mx-auto w-full bg-glass-card border border-glass-border rounded-2xl p-8 shadow-glass-card backdrop-blur-md text-center space-y-4">
      <div className="text-5xl">{verifyError ? "!" : "🎉"}</div>
      <h1 className="text-2xl font-bold font-primary text-base-content">
        {verifyError
          ? t(AppLocales.Common.Error)
          : t(AppLocales.Payment.SuccessTitle)}
      </h1>
      <p className="text-body-m text-base-content/70">
        {verifying
          ? "Confirming your subscription and activating your access..."
          : verifyError || t(AppLocales.Payment.SuccessDesc)}
      </p>
      <div className="pt-2 space-y-2">
        {verifyError && (
          <Button
            variant={ButtonVariants.PRIMARY}
            fullWidth
            onClick={() => setRetryTick((n) => n + 1)}
          >
            {t(AppLocales.Common.Retry)}
          </Button>
        )}
        <Link to={AppRoutes.client.protected.HOME} className="block w-full">
          <Button
            variant={verifyError ? ButtonVariants.SECONDARY : ButtonVariants.PRIMARY}
            fullWidth
            disabled={verifying}
          >
            {t(AppLocales.Common.Home)}
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default PaymentSuccessPage;
