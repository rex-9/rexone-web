// src/design/components/common/NotificationCenter.tsx

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { iconsLib } from "../../../assets";
import { AppLocales, t } from "../../../locales";
import { useToast } from "../../../contexts/ToastContext";
import {
  type IUserNotification,
  type INotificationMetadata,
  NotificationController,
  type NotificationFilter,
  NOTIFICATION_FILTERS,
  NOTIFICATION_CLIENTS,
  isExternalNotificationLink,
  resolveNotificationRoute,
} from "../../../modules/notification";
import SocketService, {
  ISocketMessage,
} from "../../../services/socket.service";
import { Button } from "../button";
import { Dialog } from "../overlay/Dialog";
import { Dropdown, DropdownSizes } from "../form/Dropdown";
import { Badge } from "./Badge";
import { ErrorState } from "./ErrorState";
import {
  ButtonTypes,
  ButtonVariants,
  ComponentSizes,
  BadgeVariants,
} from "../../constants";
import { cn } from "../../helpers";
import { getUtcNowIso } from "../../../helpers/date.helper";
import {
  isIntermediateAiChatEvent,
  isSilentNotificationEvent,
  isViewedInActiveAiRoom,
} from "../../../helpers/socket.helpers";
import { DateTime } from "./DateTime";
import type { IApiPagination } from "../../../models";
import { AnalyticsService } from "../../../services";
import { useLoading } from "../../../contexts";

export interface INotificationCenterProps {
  className?: string;
}

export const NotificationCenter: React.FC<INotificationCenterProps> = ({
  className,
}) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const { error: showError } = useToast();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<IUserNotification[]>([]);
  const notificationsRef = useRef<IUserNotification[]>([]);
  const [pagination, setPagination] = useState<IApiPagination | null>(null);
  const [filter, setFilter] = useState<NotificationFilter>(
    NOTIFICATION_FILTERS.ALL,
  );
  const { isLoading, setLoading } = useLoading();
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [detailNotification, setDetailNotification] =
    useState<IUserNotification | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isNotificationOverflowing = (item: IUserNotification) => {
    return (
      item.message.length > 85 ||
      item.message.includes("\n") ||
      item.title.length > 50
    );
  };

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  // Fetch unread count for badge
  const fetchUnreadCount = useCallback(async () => {
    try {
      const count = await NotificationController.getUnreadCount();
      setUnreadCount(count);
    } catch (err) {
      console.error("Failed to fetch unread count:", err);
    }
  }, []);

  // Fetch paginated notifications
  const fetchNotifications = useCallback(
    async (page: number = 1, currentFilter: NotificationFilter = filter) => {
      if (page === 1) {
        setLoading(true);
        setLoadError(null);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const result = await NotificationController.getNotifications({
          page,
          limit: 20,
          filter: currentFilter,
        });

        if (result.error) {
          if (page === 1) {
            setLoadError(result.error);
          } else {
            showError(result.error);
          }
          return;
        }

        setNotifications((prev) =>
          page === 1 ? result.records : [...prev, ...result.records],
        );
        setPagination(result.pagination);
      } catch (err) {
        console.error("Failed to fetch notifications:", err);
        if (page === 1) {
          setLoadError(t(AppLocales.Common.Network.ConnectionError));
        } else {
          showError(t(AppLocales.Common.Network.ConnectionError));
        }
      } finally {
        setLoading(false);
        setIsLoadingMore(false);
      }
    },
    [filter, setLoading, showError],
  );

  // Initial load of unread count
  useEffect(() => {
    const timeoutId = window.setTimeout(() => void fetchUnreadCount(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [fetchUnreadCount]);

  // When opening or filter changing, load notifications
  useEffect(() => {
    if (!isOpen) return;

    const timeoutId = window.setTimeout(() => {
      void fetchNotifications(1, filter);
      void fetchUnreadCount();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [isOpen, filter, fetchNotifications, fetchUnreadCount]);

  // Handle outside click & Esc key
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Real-time Action Cable socket listener
  useEffect(() => {
    const handleSocketMessage = (msg: ISocketMessage) => {
      // If message is an in-app notification payload
      const envelope = msg as ISocketMessage & Partial<IUserNotification>;
      if (
        envelope.clients &&
        !envelope.clients.includes(NOTIFICATION_CLIENTS.WEB)
      )
        return;
      const notificationId = envelope.id;
      const title = envelope.title || msg.message;

      if (
        isSilentNotificationEvent(envelope) ||
        isIntermediateAiChatEvent(envelope)
      ) {
        return;
      }

      if (notificationId && title) {
        const metadata: INotificationMetadata =
          (envelope.data as INotificationMetadata) || {};
        const viewedInPlace = isViewedInActiveAiRoom(envelope);
        const nowIso = viewedInPlace ? getUtcNowIso() : null;
        const newNotification: IUserNotification = {
          id: notificationId,
          title: title,
          message: envelope.message || "",
          link: envelope.link || null,
          clients: envelope.clients || [
            NOTIFICATION_CLIENTS.WEB,
            NOTIFICATION_CLIENTS.MOBILE,
          ],
          metadata,
          operation_id: envelope.operation_id ?? null,
          operation_type: envelope.operation_type ?? null,
          operation_status: envelope.operation_status ?? null,
          read: viewedInPlace,
          read_at: nowIso,
          notification_id: envelope.notification_id ?? null,
          created_at: envelope.created_at || getUtcNowIso(),
        };

        const operationId = newNotification.operation_id;
        const existing = notificationsRef.current.find(
          (notification) =>
            notification.id === newNotification.id ||
            (operationId && notification.operation_id === operationId),
        );
        if (!existing && !viewedInPlace) setUnreadCount((prev) => prev + 1);
        if (viewedInPlace) void NotificationController.markAsRead(notificationId);

        setNotifications((prev) => {
          const existingIndex = prev.findIndex(
            (notification) =>
              notification.id === newNotification.id ||
              (operationId && notification.operation_id === operationId),
          );
          if (existingIndex >= 0) {
            return prev.map((notification, index) =>
              index === existingIndex
                ? { ...notification, ...newNotification }
                : notification,
            );
          }
          if (filter === NOTIFICATION_FILTERS.READ) return prev;
          return [newNotification, ...prev];
        });
      }
    };

    SocketService.addListener(handleSocketMessage);
    return () => {
      SocketService.removeListener(handleSocketMessage);
    };
  }, [filter]);

  // Mark single as read & navigate if link exists
  const handleItemClick = async (item: IUserNotification) => {
    void AnalyticsService.logOpenNotification(item.id);
    if (!item.read) {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, read: true, read_at: getUtcNowIso() } : n,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        await NotificationController.markAsRead(item.id);
      } catch (err) {
        console.error("Failed to mark as read:", err);
      }
    }

    // If message is overflowing or informational (no link), close dropdown and open detail modal cleanly
    if (isNotificationOverflowing(item) || !item.link?.trim()) {
      setIsOpen(false);
      setDetailNotification(item);
      return;
    }

    // Otherwise, direct navigation flow for compact notifications
    if (item.link) {
      setIsOpen(false);
      if (isExternalNotificationLink(item.link)) {
        window.open(item.link, "_blank", "noopener,noreferrer");
        return;
      }
      navigate(resolveNotificationRoute(item.link));
    }
  };

  const handleDetailActionClick = (item: IUserNotification) => {
    if (!item.link) return;
    setDetailNotification(null);
    setIsOpen(false);
    if (isExternalNotificationLink(item.link)) {
      window.open(item.link, "_blank", "noopener,noreferrer");
      return;
    }
    navigate(resolveNotificationRoute(item.link));
  };

  // Mark all as read
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        read: true,
        read_at: getUtcNowIso(),
      })),
    );
    setUnreadCount(0);

    try {
      await NotificationController.markAllAsRead();
    } catch (err) {
      console.error("Failed to mark all as read:", err);
      showError(t(AppLocales.Common.Network.ConnectionError));
      void fetchNotifications(1, filter);
      void fetchUnreadCount();
    }
  };

  // Discard an individual notification
  const handleDiscard = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    const target = notifications.find((n) => n.id === id);
    // Optimistic removal
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (target && !target.read) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }

    try {
      await NotificationController.discardNotification(id);
    } catch (err) {
      console.error("Failed to discard notification:", err);
      showError(t(AppLocales.Common.Network.ConnectionError));
      fetchNotifications(1, filter);
    }
  };

  // Filter options for Dropdown
  const filterOptions = [
    {
      value: NOTIFICATION_FILTERS.ALL,
      label: t(AppLocales.Notifications.FilterAll),
    },
    {
      value: NOTIFICATION_FILTERS.UNREAD,
      label: t(AppLocales.Notifications.FilterUnread),
    },
    {
      value: NOTIFICATION_FILTERS.READ,
      label: t(AppLocales.Notifications.FilterRead),
    },
  ];

  return (
    <div ref={containerRef} className={cn("relative inline-block", className)}>
      {/* Bell Trigger Button */}
      <Button
        type={ButtonTypes.BUTTON}
        variant={ButtonVariants.GLASS}
        size={ComponentSizes.SM}
        className="relative h-9 w-9 p-0 inline-flex items-center justify-center rounded-lg cursor-pointer"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t(AppLocales.Notifications.Title)}
        title={t(AppLocales.Notifications.Title)}
      >
        <iconsLib.bell className="h-5 w-5 text-base-content/80 hover:text-base-content transition-colors" />
      </Button>

      {/* Unread Count Badge - perched on top right corner edge */}
      {unreadCount > 0 && (
        <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-content shadow-sm ring-2 ring-base-100 animate-pulse">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}

      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity sm:hidden"
          onClick={() => setIsOpen(false)}
          onTouchEnd={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Popover Dropdown Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={t(AppLocales.Notifications.Title)}
          className={cn(
            "fixed inset-x-3 top-16 mt-2 z-50 mx-auto max-w-sm sm:absolute sm:inset-auto sm:right-0 sm:top-12 sm:mt-1 sm:w-96 sm:max-w-none sm:mx-0",
            "rounded-2xl border border-glass-border bg-base-200 shadow-2xl backdrop-blur-2xl overflow-hidden flex flex-col font-primary",
            "max-h-[calc(100dvh-5rem)] sm:max-h-[85vh] animate-in fade-in-0 zoom-in-95 duration-150",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-glass-border/50 px-4 py-3 bg-base-300/80 sticky top-0 z-10">
            <div className="flex items-center gap-2">
              <h3 className="text-body-m font-bold text-base-content">
                {t(AppLocales.Notifications.Title)}
              </h3>
              {unreadCount > 0 && (
                <Badge
                  variant={BadgeVariants.PRIMARY}
                  size={ComponentSizes.XS}
                  className="font-semibold"
                >
                  {unreadCount}{" "}
                  {t(
                    AppLocales.Notifications.FilterUnread,
                  ).toLowerCase()}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="text-caption text-primary hover:text-primary-focus transition-colors flex items-center gap-1 cursor-pointer font-medium"
                  title={t(AppLocales.Notifications.MarkAllRead)}
                >
                  <iconsLib.checkr className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {t(AppLocales.Notifications.MarkAllRead)}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-base-content/60 hover:text-base-content rounded-lg transition-colors cursor-pointer sm:hidden"
                aria-label="Close"
              >
                <iconsLib.close className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="px-4 py-2 border-b border-glass-border/40 bg-base-300/50 flex items-center justify-between gap-2">
            <span className="text-caption font-medium text-base-content/60">
              {t(AppLocales.Notifications.FilterLabel)}
            </span>
            <div className="w-32">
              <Dropdown
                options={filterOptions}
                value={filter}
                onValueChange={(val) => setFilter(val as NotificationFilter)}
                size={DropdownSizes.SM}
                className="w-full text-caption"
              />
            </div>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto divide-y divide-glass-border/40 min-h-40 max-h-[calc(100dvh-13rem)] sm:max-h-115">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-3 animate-pulse items-start">
                    <div className="w-2 h-2 rounded-full bg-base-300 mt-2 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-base-300 rounded w-3/4" />
                      <div className="h-3 bg-base-200 rounded w-full" />
                      <div className="h-2.5 bg-base-200 rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError && notifications.length === 0 ? (
              <ErrorState
                compact
                message={loadError}
                onRetry={() => void fetchNotifications(1, filter)}
              />
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-base-content/60">
                <iconsLib.bell className="w-10 h-10 mb-2 stroke-1 opacity-40 text-base-content" />
                <p className="font-semibold text-body-s text-base-content/80">
                  {filter === NOTIFICATION_FILTERS.UNREAD
                    ? t(AppLocales.Notifications.EmptyUnread)
                    : filter === NOTIFICATION_FILTERS.READ
                      ? t(AppLocales.Notifications.EmptyRead)
                      : t(AppLocales.Notifications.EmptyAll)}
                </p>
                <p className="text-caption text-base-content/50 mt-1 max-w-60">
                  {t(AppLocales.Notifications.EmptyDesc)}
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={cn(
                    "group relative flex items-start gap-3 p-3.5 transition-colors cursor-pointer text-left select-none",
                    item.read
                      ? "hover:bg-glass-card-hover bg-transparent"
                      : "bg-primary/10 hover:bg-primary/20",
                  )}
                >
                  {/* Unread dot indicator */}
                  <div className="pt-1.5 shrink-0">
                    <span
                      className={cn(
                        "block w-2 h-2 rounded-full transition-colors",
                        item.read ? "bg-transparent" : "bg-primary shadow-sm",
                      )}
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pr-6">
                    <h4
                      className={cn(
                        "text-body-s line-clamp-2",
                        item.read
                          ? "font-medium text-base-content/80"
                          : "font-bold text-base-content",
                      )}
                    >
                      {item.title}
                    </h4>
                    <p className="text-caption text-base-content/70 line-clamp-2 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-caption tabular-nums text-base-content/40">
                        <DateTime value={item.created_at} />
                      </span>
                      {isNotificationOverflowing(item) && (
                        <span className="text-caption font-medium text-primary hover:underline">
                          {t(AppLocales.Notifications.ReadMore)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Discard Button */}
                  <button
                    type="button"
                    onClick={(e) => handleDiscard(e, item.id)}
                    className="absolute right-2.5 top-3 p-1.5 rounded-lg text-base-content/40 hover:text-error hover:bg-glass-card-hover transition-colors opacity-70 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                    title={t(AppLocales.Notifications.Delete)}
                    aria-label={t(AppLocales.Notifications.Delete)}
                  >
                    <iconsLib.trash className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}

            {/* Load More Button */}
            {pagination?.next_page && (
              <div className="p-3 text-center border-t border-glass-border bg-glass-card/60">
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={() =>
                    fetchNotifications(
                      (pagination.current_page || 1) + 1,
                      filter,
                    )
                  }
                  className="text-body-s font-medium text-primary hover:text-primary-focus transition-colors disabled:opacity-50 cursor-pointer py-1 px-3 rounded-lg hover:bg-primary/10"
                >
                  {isLoadingMore
                    ? t(AppLocales.Notifications.Loading)
                    : t(AppLocales.Notifications.LoadMore)}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Long Notification Detail Modal */}
      <Dialog
        isOpen={Boolean(detailNotification)}
        onClose={() => setDetailNotification(null)}
        title={
          detailNotification?.title || t(AppLocales.Notifications.Title)
        }
        footer={
          detailNotification?.link?.trim() ? (
            <div className="flex items-center justify-end w-full">
              <Button
                type={ButtonTypes.BUTTON}
                variant={ButtonVariants.PRIMARY}
                size={ComponentSizes.SM}
                onClick={() => handleDetailActionClick(detailNotification)}
              >
                {detailNotification.metadata?.cta_text ||
                  t(AppLocales.Notifications.OpenLink)}
              </Button>
            </div>
          ) : undefined
        }
      >
        <div className="space-y-4 pt-2">
          <div className="text-body text-base-content/90 whitespace-pre-wrap wrap-break-word leading-relaxed">
            {detailNotification?.message}
          </div>
          {detailNotification?.created_at && (
            <div className="text-caption text-base-content/50 pt-2 border-t border-base-200">
              <DateTime value={detailNotification.created_at} />
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
};

export default NotificationCenter;
