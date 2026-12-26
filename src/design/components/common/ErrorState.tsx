import React from "react";
import { iconsLib } from "../../../assets";
import { AppLocales, t } from "../../../locales";
import { ButtonVariants, ComponentSizes } from "../../constants";
import { cn } from "../../helpers";
import { Button } from "../button/Button";

export interface IErrorStateProps {
  title?: string;
  message?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
  bordered?: boolean;
  fullScreen?: boolean;
  actions?: React.ReactNode;
  className?: string;
}

export const ErrorState: React.FC<IErrorStateProps> = ({
  title,
  message,
  onRetry,
  retryLabel,
  compact = false,
  bordered = false,
  fullScreen = false,
  actions,
  className,
}) => {
  const WifiOffIcon = iconsLib.wifiOff;
  const RefreshIcon = iconsLib.arrowPath;
  const resolvedMessage =
    message?.trim() || t(AppLocales.Common.Network.ConnectionError);
  const resolvedRetryLabel = retryLabel || t(AppLocales.Common.Retry);

  const content = (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-3 p-5" : "gap-4 p-6",
        bordered && "rounded-2xl border border-error/25 bg-error/8",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-full border border-error/20 bg-error/10 text-error shrink-0",
          compact ? "h-10 w-10" : "h-12 w-12",
        )}
      >
        <WifiOffIcon className={compact ? "h-5 w-5" : "h-6 w-6"} />
      </div>

      <div className="space-y-1.5 min-w-0 max-w-md">
        {title && (
          <h2
            className={cn(
              "font-bold font-primary text-base-content",
              compact ? "text-base" : "text-xl",
            )}
          >
            {title}
          </h2>
        )}
        <p className="text-body-s text-base-content/75 wrap-break-word">
          {resolvedMessage}
        </p>
      </div>

      {(onRetry || actions) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {onRetry && (
            <Button
              variant={
                compact ? ButtonVariants.SECONDARY : ButtonVariants.PRIMARY
              }
              size={compact ? ComponentSizes.SM : ComponentSizes.MD}
              onClick={onRetry}
              className="gap-1.5"
            >
              <RefreshIcon className="h-4 w-4 shrink-0" />
              <span>{resolvedRetryLabel}</span>
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-base-100 p-6 text-base-content">
        {content}
      </div>
    );
  }

  return content;
};
