import React, { useEffect, useMemo } from "react";
import { ArrowUturnLeftIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
import { useLocation } from "react-router-dom";
import AppConfig from "../../../AppConfig";
import { Button } from "../../../design/components/button/Button";
import { ButtonVariants } from "../../../design/constants";
import { AppLocales, t } from "../../../locales";
import {
  buildMobileReturnDeepLink,
  parseMobileReturnParams,
} from "../helpers/mobileReturn.helper";

export const PaymentMobileReturnPage: React.FC = () => {
  const { search } = useLocation();

  const { status, deepLink } = useMemo(() => {
    const parsed = parseMobileReturnParams(new URLSearchParams(search));
    const link = buildMobileReturnDeepLink({
      scheme: AppConfig.APP_DEEP_LINK_SCHEME,
      status: parsed.status,
      sessionId: parsed.sessionId,
    });
    return { status: parsed.status, deepLink: link };
  }, [search]);

  useEffect(() => {
    window.location.replace(deepLink);
  }, [deepLink]);

  const isSuccess = status === "success";
  const titleKey = isSuccess
    ? AppLocales.Payment.MobileReturnSuccessTitle
    : AppLocales.Payment.MobileReturnCancelTitle;
  const descKey = isSuccess
    ? AppLocales.Payment.MobileReturnSuccessDesc
    : AppLocales.Payment.MobileReturnCancelDesc;

  return (
    <main className="min-h-screen w-full bg-base-200 text-base-content flex items-center justify-center px-4 py-8">
      <div className="max-w-md mx-auto w-full bg-glass-card border border-glass-border rounded-2xl p-8 shadow-glass-card backdrop-blur-md text-center space-y-4">
        <div
          className={`mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full ${
            isSuccess
              ? "bg-success/10 text-success"
              : "bg-base-content/8 text-base-content/75"
          }`}
        >
          {isSuccess ? (
            <CheckCircleIcon className="h-8 w-8" />
          ) : (
            <ArrowUturnLeftIcon className="h-7 w-7" />
          )}
        </div>
        <h1 className="text-2xl font-bold font-primary text-base-content">
          {t(titleKey)}
        </h1>
        <p className="text-body-m text-base-content/70">
          {t(descKey, { appName: AppConfig.APP_NAME })}
        </p>
        <div className="pt-2">
          <Button variant={ButtonVariants.PRIMARY} href={deepLink} fullWidth>
            {t(AppLocales.Payment.MobileReturnCta, {
              appName: AppConfig.APP_NAME,
            })}
          </Button>
        </div>
      </div>
    </main>
  );
};

export default PaymentMobileReturnPage;
