// src/modules/notification/types.ts

import {
  TAsyncOperationStatus,
  TAsyncOperationType,
  TNotificationFilter,
} from "./constants";

export type NotificationFilter = TNotificationFilter;

export interface IUserNotification {
  id: string;
  title: string;
  message: string;
  link: string | null;
  clients: string[];
  metadata: INotificationMetadata;
  operation_id?: string | null;
  operation_type?: TAsyncOperationType | null;
  operation_status?: TAsyncOperationStatus | null;
  read: boolean;
  read_at: string | null;
  notification_id?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface INotificationMetadata {
  type?: string;
  source?: string;
  user_name?: string;
  time?: string;
  cta_text?: string;
  error?: string;
  assets?: unknown[];
  product_name?: string;
  active_until?: string;
  amount?: string;
  currency?: string;
  asset_id?: string;
  status?: string;
  size_bytes?: number;
  url?: string;
  message_id?: string;
  message_ids?: string[];
  room_id?: string;
  order_id?: string;
  channel?: string;
  thumbnail?: unknown;
}

export interface INotificationListParams {
  [key: string]: unknown;
  page?: number;
  limit?: number;
  filter?: NotificationFilter;
}

export interface IUnreadCountResponse {
  unread_count: number;
}
