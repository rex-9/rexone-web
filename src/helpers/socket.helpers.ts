import { ToastTypes, type TToastTypes } from "../design";
import {
  getActiveAiRoomContext,
  type IAiRoomContext,
} from "./aiRoomContext.helper";
import {
  ASYNC_OPERATION_STATUSES,
  ASYNC_OPERATION_TYPES,
  NOTIFICATION_SOCKET_TYPES,
  type TAsyncOperationStatus,
  type TAsyncOperationType,
} from "../modules/notification";

export type ISocketMessage = {
  type: string;
  message?: string;
  id?: string;
  notification_id?: string | null;
  title?: string;
  link?: string | null;
  clients?: string[];
  operation_id?: string | null;
  operation_type?: TAsyncOperationType | null;
  operation_status?: TAsyncOperationStatus | null;
  data?: Record<string, unknown>;
  created_at?: string;
  channel?: string;
};

export type ISocketToastContext = IAiRoomContext;

export const SOCKET_MESSAGE_TYPES = {
  NOTIFICATION: "notification",
  SPEECH: "speech",
} as const;

export const SOCKET_CHANNELS = {
  NOTIFICATION: "NotificationChannel",
  SPEECH_LIVE: "SpeechLiveChannel",
} as const;

export const SPEECH_EVENT_TYPES = {
  PARTIAL: "partial",
  FINAL: "final",
  ERROR: "error",
} as const;

export const SOCKET_SUBSCRIBE_TIMEOUT_MS = 10_000;
export const SOCKET_CONNECT_WAIT_MS = 5_000;

export const NOTIFICATION_TOAST_SUCCESS_TYPES = [
  NOTIFICATION_SOCKET_TYPES.PAYMENT_SUCCESS,
  NOTIFICATION_SOCKET_TYPES.SUBSCRIPTION_CREATED,
  NOTIFICATION_SOCKET_TYPES.SUBSCRIPTION_RESUMED,
  NOTIFICATION_SOCKET_TYPES.WELCOME,
  NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_READY,
  NOTIFICATION_SOCKET_TYPES.TTS_READY,
  NOTIFICATION_SOCKET_TYPES.ASSET_THUMBNAIL_GENERATED,
] as const;

export const NOTIFICATION_TOAST_ERROR_TYPES = [
  NOTIFICATION_SOCKET_TYPES.PAYMENT_FAILED,
  NOTIFICATION_SOCKET_TYPES.SUBSCRIPTION_CANCELED,
  NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_FAILED,
  NOTIFICATION_SOCKET_TYPES.TTS_FAILED,
  NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSION_FAILED,
  NOTIFICATION_SOCKET_TYPES.ASSET_THUMBNAIL_FAILED,
] as const;

export function parseCableChannel(identifier: unknown): string {
  if (identifier && typeof identifier === "object") {
    const channel = (identifier as { channel?: unknown }).channel;
    return typeof channel === "string" ? channel : "";
  }

  if (typeof identifier !== "string" || identifier.trim() === "") {
    return "";
  }

  try {
    const parsed = JSON.parse(identifier) as { channel?: unknown };
    return typeof parsed.channel === "string" ? parsed.channel : "";
  } catch (error) {
    console.warn("Socket identifier parse error:", error);
    return "";
  }
}

export function getSpeechEventType(data: ISocketMessage): string {
  return typeof data.data?.type === "string" ? data.data.type : "";
}

export function isSpeechLiveMessage(data: ISocketMessage): boolean {
  if (data.channel === SOCKET_CHANNELS.SPEECH_LIVE) {
    return true;
  }

  if (data.type === SOCKET_MESSAGE_TYPES.SPEECH) {
    const eventType = getSpeechEventType(data);
    return (
      eventType === SPEECH_EVENT_TYPES.PARTIAL ||
      eventType === SPEECH_EVENT_TYPES.FINAL ||
      eventType === SPEECH_EVENT_TYPES.ERROR
    );
  }

  return false;
}

export function isAiChatSocketEvent(eventType: string): boolean {
  return (
    eventType === NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_READY ||
    eventType === NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_FAILED
  );
}

export function isIntermediateAiChatEvent(data: ISocketMessage): boolean {
  return (
    getSpeechEventType(data) === NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_READY &&
    (data.operation_status === ASYNC_OPERATION_STATUSES.QUEUED ||
      data.operation_status === ASYNC_OPERATION_STATUSES.PROCESSING)
  );
}

export function isViewedInActiveAiRoom(
  data: ISocketMessage,
  context: ISocketToastContext = getActiveAiRoomContext(),
): boolean {
  if (!context.isViewingAiChat) {
    return false;
  }

  if (!isAiChatSocketEvent(getSpeechEventType(data))) {
    return false;
  }

  const roomId = typeof data.data?.room_id === "string" ? data.data.room_id : "";
  const activeRoomId = context.activeRoomId ?? "";
  return roomId === "" || activeRoomId === "" || roomId === activeRoomId;
}

export function isSilentNotificationEvent(data: ISocketMessage): boolean {
  if (data.data?.silent === true) {
    return true;
  }

  return getSpeechEventType(data) === NOTIFICATION_SOCKET_TYPES.CHAT_ROOM_STATUS;
}

export function shouldSuppressSocketToast(
  data: ISocketMessage,
  context?: ISocketToastContext,
): boolean {
  if (isSilentNotificationEvent(data)) {
    return true;
  }

  if (isIntermediateAiChatEvent(data)) {
    return true;
  }

  const eventType = getSpeechEventType(data);
  if (
    eventType === NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSING ||
    eventType === NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSED ||
    (data.operation_type === ASYNC_OPERATION_TYPES.ASSET_COMPRESSION &&
      data.operation_status !== ASYNC_OPERATION_STATUSES.FAILED)
  ) {
    return true;
  }

  return isViewedInActiveAiRoom(data, context);
}

export function getSocketToast(
  data: ISocketMessage,
  context?: ISocketToastContext,
): {
  kind: TToastTypes;
  message: string;
} | null {
  const message = data.message?.trim() ?? "";

  if (isSpeechLiveMessage(data)) {
    if (getSpeechEventType(data) === SPEECH_EVENT_TYPES.ERROR && message) {
      return { kind: ToastTypes.ERROR, message };
    }
    return null;
  }

  if (data.type !== SOCKET_MESSAGE_TYPES.NOTIFICATION || !message) {
    return null;
  }

  if (shouldSuppressSocketToast(data, context)) {
    return null;
  }

  const eventType = getSpeechEventType(data);

  if (
    (NOTIFICATION_TOAST_SUCCESS_TYPES as readonly string[]).includes(eventType)
  ) {
    return { kind: ToastTypes.SUCCESS, message };
  }

  if (
    (NOTIFICATION_TOAST_ERROR_TYPES as readonly string[]).includes(eventType)
  ) {
    return { kind: ToastTypes.ERROR, message };
  }

  return { kind: ToastTypes.INFO, message };
}
