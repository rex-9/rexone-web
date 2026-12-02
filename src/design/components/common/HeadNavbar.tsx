import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import AppConfig from "../../../AppConfig";
import AppRoutes from "../../../AppRoutes";
import { icons, iconsLib } from "../../../assets";
import { AppLocales, t } from "../../../locales";
import { DialogParams } from "../../../modules/auth";
import { FeedbackDialog } from "../../../modules/feedback";
import { Button } from "../button";
import { Asset } from "../media";
import { LanguageDropdown } from "../settings/LanguageDropdown";
import { ThemeToggle } from "../settings/ThemeToggle";
import { ButtonTypes, ButtonVariants, ComponentSizes } from "../../constants";
import { cn } from "../../helpers";
import ProfileAvatar from "./ProfileAvatar";
import { NotificationCenter } from "./NotificationCenter";
import { TimeZoneIndicator } from "./TimeZoneIndicator";

export interface HeadNavbarProps {
  children?: React.ReactNode;
  className?: string;
  isAdmin?: boolean;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  showNotifications?: boolean;
  showFeedback?: boolean;
}

export interface IHeadNavbarBrandProps {
  className?: string;
  isAdmin?: boolean;
  to?: string;
  showText?: boolean;
}

export const HeadNavbarBrand: React.FC<IHeadNavbarBrandProps> = ({
  className,
  isAdmin = false,
  to,
  showText = true,
}) => {
  const targetTo =
    to ??
    (isAdmin
      ? AppRoutes.client.protected.admin.HOME
      : AppRoutes.client.protected.HOME);

  return (
    <Link
      to={targetTo}
      className={cn(
        "flex min-w-0 items-center gap-3 select-none no-underline transition-opacity hover:opacity-90",
        className,
      )}
      aria-label={`${AppConfig.APP_NAME} Home`}
    >
      <Asset
        asset={icons.logo}
        className={cn(
          "h-9 w-9 shrink-0 select-none transition-transform duration-300 hover:scale-105",
          isAdmin && "drop-shadow-[0_0_10px_rgba(var(--color-primary-rgb),0.5)]",
        )}
      />
      {showText && (
        <div className="min-w-0 hidden sm:block">
          <div className="truncate text-body-m font-bold tracking-wide text-base-content font-display">
            {AppConfig.APP_NAME}
          </div>
          {isAdmin && (
            <div className="truncate text-caption font-medium uppercase tracking-wider text-base-content/60">
              Control Center
            </div>
          )}
        </div>
      )}
    </Link>
  );
};

export const HeadNavbar: React.FC<HeadNavbarProps> = ({
  actions,
  children,
  className,
  isAdmin = false,
  leading,
  showNotifications = true,
  showFeedback = true,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const openFeedbackDialog = () => {
    const params = new URLSearchParams(searchParams);
    params.set(DialogParams.DIALOG, DialogParams.FEEDBACK);
    setSearchParams(params, { replace: true });
  };

  const resolvedLeading =
    leading !== undefined ? leading : !isAdmin ? <HeadNavbarBrand /> : null;

  return (
    <>
      <header
        className={cn(
          "fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-glass-border/50 bg-base-100/95 backdrop-blur-xl px-4 md:px-6",
          className,
        )}
      >
        {children ?? (
          <>
            <div className="flex min-w-0 items-center gap-3">
              {resolvedLeading}
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden md:flex">
                <TimeZoneIndicator />
              </div>
              {showFeedback && (
                <Button
                  type={ButtonTypes.BUTTON}
                  variant={ButtonVariants.GLASS}
                  size={ComponentSizes.SM}
                  className="h-9 w-9 p-0 inline-flex items-center justify-center rounded-lg"
                  onClick={openFeedbackDialog}
                  title={t(AppLocales.Feedback.Title)}
                  aria-label={t(AppLocales.Feedback.Title)}
                >
                  <iconsLib.feedback className="h-5 w-5 text-base-content/80 hover:text-base-content transition-colors" />
                </Button>
              )}
              {showNotifications && <NotificationCenter />}
              <ThemeToggle />
              <div className="hidden sm:block">
                <LanguageDropdown />
              </div>
              {actions}
              <ProfileAvatar />
            </div>
          </>
        )}
      </header>
      <FeedbackDialog />
    </>
  );
};

export default HeadNavbar;
