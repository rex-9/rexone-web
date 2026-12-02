import React from "react";
import { PageLayout } from "../../../design/pages";
import { AppLocales, t } from "../../../locales";
import { AnapanaPage } from "./AnapanaPage";

export const AnapanaRoute: React.FC = () => {

  return (
    <PageLayout
      headerLeading={
        <span className="text-body-m font-semibold text-base-content">
          {t(AppLocales.Anapana.TimerTitle)}
        </span>
      }
    >
      <AnapanaPage />
    </PageLayout>
  );
};

export default AnapanaRoute;
