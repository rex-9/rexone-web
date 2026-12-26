// src/modules/ai/ai.controller.ts
import AiService from "./ai.service";
import {
  getApiError,
  parsePagyList,
  parseRecord,
} from "../../services/api.service";
import {
  IAiSlashPreset,
  IChatMeta,
  IChatRequest,
  IChatResult,
  IMessage,
  IRoom,
} from "./types";
import SocketService, { ISocketMessage } from "../../services/socket.service";
import { IApiPagination } from "../../models";
import { AppLocales, t } from "../../locales";
import { getApiLocale } from "../../locales/api_locale";
import { AI_MESSAGE_STATUS, AI_SOCKET_EVENTS } from "./constants";
import { setActiveAiRoomContext } from "../../helpers/aiRoomContext.helper";
import { ASYNC_OPERATION_STATUSES } from "../notification";
import { SpeechController } from "../speech";

const AI_SOCKET_EVENT_TYPES: readonly string[] = [
  AI_SOCKET_EVENTS.RESPONSE_READY,
  AI_SOCKET_EVENTS.RESPONSE_FAILED,
  AI_SOCKET_EVENTS.TTS_READY,
  AI_SOCKET_EVENTS.TTS_FAILED,
];

const AI_PROCESSING_MESSAGE_STATUSES: readonly string[] = [
  AI_MESSAGE_STATUS.QUEUED,
  AI_MESSAGE_STATUS.PROCESSING,
];

export interface IRoomStatusUpdate {
  roomId: string;
  processing: boolean;
  status?: string;
}

class AiController {
  private currentRoomId: string | null = null;
  private active = false;

  private syncRoomContext() {
    setActiveAiRoomContext({
      isViewingAiChat: this.active,
      activeRoomId: this.currentRoomId,
    });
  }

  setRoomId(id: string | null) {
    this.currentRoomId = id;
    this.syncRoomContext();
  }

  getCurrentRoomId(): string | null {
    return this.currentRoomId;
  }

  setActive(active: boolean) {
    this.active = active;
    this.syncRoomContext();
  }

  isActive(): boolean {
    return this.active;
  }

  subscribeToAiMessages(
    callback: (eventType: string, roomId: string) => void,
  ): () => void {
    const handleAiMessage = (event: ISocketMessage) => {
      const eventType =
        typeof event.data?.type === "string" ? event.data.type : "";
      const roomId =
        typeof event.data?.room_id === "string" ? event.data.room_id : "";

      if (
        event.type !== "notification" ||
        !AI_SOCKET_EVENT_TYPES.includes(eventType)
      ) {
        return;
      }

      if (
        eventType === AI_SOCKET_EVENTS.RESPONSE_READY &&
        (event.operation_status === ASYNC_OPERATION_STATUSES.QUEUED ||
          event.operation_status === ASYNC_OPERATION_STATUSES.PROCESSING)
      ) {
        return;
      }

      if (roomId && this.currentRoomId && roomId !== this.currentRoomId) {
        return;
      }

      callback(eventType, roomId);
    };

    SocketService.addListener(handleAiMessage);
    return () => SocketService.removeListener(handleAiMessage);
  }

  subscribeToRoomStatus(
    callback: (update: IRoomStatusUpdate) => void,
  ): () => void {
    const handleStatus = (event: ISocketMessage) => {
      const eventType =
        typeof event.data?.type === "string" ? event.data.type : "";
      if (
        event.type !== "notification" ||
        eventType !== AI_SOCKET_EVENTS.CHAT_ROOM_STATUS
      ) {
        return;
      }

      const roomId =
        typeof event.data?.room_id === "string" ? event.data.room_id : "";
      if (!roomId) return;

      const processing = event.data?.processing === true;
      const status =
        typeof event.data?.status === "string"
          ? event.data.status
          : event.operation_status ?? undefined;

      callback({ roomId, processing, status });
    };

    SocketService.addListener(handleStatus);
    return () => SocketService.removeListener(handleStatus);
  }

  async queueTextToSpeech(messageId: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    return SpeechController.queueTextToSpeech(messageId);
  }

  async getPresets(): Promise<IAiSlashPreset[]> {
    const response = await AiService.getPresets();
    const { status, data } = response.data || {};
    if (status?.success && Array.isArray(data)) {
      return data;
    }
    return [];
  }

  async getRooms(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<{
    success: boolean;
    rooms: IRoom[];
    pagination?: IApiPagination | null;
    error?: string;
  }> {
    const query: { page?: number; limit?: number; search?: string } = {
      page: params?.page,
      limit: params?.limit,
    };
    const trimmed = params?.search?.trim();
    if (trimmed) query.search = trimmed;

    const response = await AiService.getRooms(query);
    const { status, data, meta } = response.data || {};

    if (status?.success && data) {
      const { records, pagination } = parsePagyList<IRoom>(response);
      return {
        success: true,
        rooms: records,
        pagination: pagination ?? meta?.pagination,
      };
    }

    return {
      success: false,
      rooms: [],
      pagination: null,
      error: getApiError(response, t(AppLocales.Ai.Errors.LoadRooms)),
    };
  }

  async createRoom(title: string): Promise<{
    success: boolean;
    room?: IRoom;
    error?: string;
  }> {
    const response = await AiService.createRoom(title);
    const { status, data } = response.data || {};

    if (status?.success && data) {
      const parsedRoom = parseRecord<IRoom>(data);
      this.currentRoomId = parsedRoom.id;
      this.syncRoomContext();
      return {
        success: true,
        room: parsedRoom,
      };
    }

    return {
      success: false,
      error: getApiError(response, t(AppLocales.Ai.Errors.CreateRoom)),
    };
  }

  async loadHistory(
    roomId: string | null = null,
    params?: { page?: number; limit?: number },
  ): Promise<{
    success: boolean;
    messages: IMessage[];
    roomId: string;
    processing: boolean;
    pagination?: IApiPagination | null;
    error?: string;
  }> {
    const response = await AiService.getHistory(
      roomId || this.currentRoomId || undefined,
      params,
    );
    const { status, data, meta } = response.data || {};

    if (status?.success && data) {
      const { records: messages } = parsePagyList<IMessage>(response);
      const rId = messages[0]?.room_id ?? roomId ?? "";
      const processing = messages.some((m) =>
        AI_PROCESSING_MESSAGE_STATUSES.includes(m.metadata?.status ?? ""),
      );
      this.currentRoomId = rId || null;
      this.syncRoomContext();
      return {
        success: true,
        messages,
        roomId: rId,
        processing,
        pagination: meta?.pagination,
      };
    }

    return {
      success: false,
      messages: [],
      roomId: roomId || this.currentRoomId || "",
      processing: false,
      pagination: null,
      error: getApiError(response, t(AppLocales.Ai.Errors.LoadHistory)),
    };
  }

  async chat(
    message: string,
    roomId: string | null = null,
    options?: {
      profileKey?: string;
      assetIds?: string[];
    },
  ): Promise<IChatResult> {
    const request: IChatRequest = {
      message,
      locale: getApiLocale(),
    };
    const activeRoomId = roomId || this.currentRoomId;
    if (activeRoomId) {
      request.room_id = activeRoomId;
    }
    if (options?.profileKey) {
      request.profile_key = options.profileKey;
    }
    if (options?.assetIds && options.assetIds.length > 0) {
      request.asset_ids = options.assetIds;
    }

    const response = await AiService.chat(request);
    const { status, data, meta } = response.data || {};
    const chatMeta = meta as IChatMeta | undefined;

    if (status?.success && data) {
      const rawMessages = chatMeta?.messages;
      const parsedMessages =
        Array.isArray(rawMessages) && rawMessages.length > 0
          ? rawMessages.map((item) => parseRecord<IMessage>(item))
          : [parseRecord<IMessage>(data)];

      const parsedRoom = chatMeta?.room
        ? parseRecord<IRoom>(chatMeta.room)
        : undefined;

      const resolvedRoomId =
        chatMeta?.room_id ||
        parsedRoom?.id ||
        parsedMessages[0]?.room_id ||
        roomId ||
        this.currentRoomId ||
        "";

      if (resolvedRoomId) {
        this.currentRoomId = resolvedRoomId;
        this.syncRoomContext();
      }

      return {
        success: true,
        messages: parsedMessages,
        roomId: resolvedRoomId,
        room: parsedRoom,
        notice: status.message || undefined,
      };
    }

    return {
      success: false,
      messages: [],
      error: getApiError(response, t(AppLocales.Ai.Errors.GetResponse)),
    };
  }

  async cancelRoom(roomId: string): Promise<{
    success: boolean;
    room?: IRoom;
    error?: string;
  }> {
    const response = await AiService.cancelRoom(roomId);
    const { status, data } = response.data || {};
    if (status?.success && data) {
      return {
        success: true,
        room: parseRecord<IRoom>(data),
      };
    }
    return {
      success: false,
      error: getApiError(response, t(AppLocales.Ai.Errors.Unexpected)),
    };
  }

  async clearHistory(roomId: string | null = null): Promise<{
    success: boolean;
    error?: string;
  }> {
    const response = await AiService.clearHistory(
      roomId || this.currentRoomId || undefined,
    );
    const { status } = response.data || {};

    if (status?.success) {
      return { success: true };
    }

    return {
      success: false,
      error: getApiError(response, t(AppLocales.Ai.Errors.ClearHistory)),
    };
  }

  async renameRoom(
    roomId: string,
    title: string,
  ): Promise<{
    success: boolean;
    title?: string;
    error?: string;
  }> {
    const response = await AiService.renameRoom(roomId, title);
    const { status, data } = response.data || {};

    if (status?.success && data) {
      const parsedRoom = parseRecord<IRoom>(data);
      return {
        success: true,
        title: parsedRoom.title || title,
      };
    }

    return {
      success: false,
      error: getApiError(response, t(AppLocales.Ai.Errors.RenameRoom)),
    };
  }

  async deleteRoom(roomId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    const response = await AiService.deleteRoom(roomId);
    const { status } = response.data || {};

    if (status?.success) {
      if (this.currentRoomId === roomId) {
        this.currentRoomId = null;
        this.syncRoomContext();
      }
      return { success: true };
    }

    return {
      success: false,
      error: getApiError(response, t(AppLocales.Ai.Errors.DeleteRoom)),
    };
  }
}

export default new AiController();
