import { describe, expect, it } from "vitest";
import { ToastTypes } from "../design";
import {
  ASYNC_OPERATION_STATUSES,
  ASYNC_OPERATION_TYPES,
  NOTIFICATION_SOCKET_TYPES,
} from "../modules/notification";
import {
  getSocketToast,
  isIntermediateAiChatEvent,
  isViewedInActiveAiRoom,
  SOCKET_MESSAGE_TYPES,
  type ISocketMessage,
} from "./socket.helpers";

describe("socket.helpers", () => {
  it("suppresses toast and marks intermediate queued or processing AI chat frames", () => {
    const queued: ISocketMessage = {
      type: SOCKET_MESSAGE_TYPES.NOTIFICATION,
      message: "Your AI response is queued.",
      operation_status: ASYNC_OPERATION_STATUSES.QUEUED,
      data: { type: NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_READY, room_id: "r1" },
    };

    expect(isIntermediateAiChatEvent(queued)).toBe(true);
    expect(getSocketToast(queued)).toBeNull();
  });

  it("suppresses background compression and silent socket toasts while keeping failures visible", () => {
    const compressing: ISocketMessage = {
      type: SOCKET_MESSAGE_TYPES.NOTIFICATION,
      message: "Compressing media...",
      operation_type: ASYNC_OPERATION_TYPES.ASSET_COMPRESSION,
      operation_status: ASYNC_OPERATION_STATUSES.PROCESSING,
      data: { type: NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSING },
    };
    const compressed: ISocketMessage = {
      type: SOCKET_MESSAGE_TYPES.NOTIFICATION,
      message: "Asset optimized.",
      operation_type: ASYNC_OPERATION_TYPES.ASSET_COMPRESSION,
      operation_status: ASYNC_OPERATION_STATUSES.COMPLETED,
      data: { type: NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSED },
    };
    const compressionFailed: ISocketMessage = {
      type: SOCKET_MESSAGE_TYPES.NOTIFICATION,
      message: "Compression failed.",
      operation_type: ASYNC_OPERATION_TYPES.ASSET_COMPRESSION,
      operation_status: ASYNC_OPERATION_STATUSES.FAILED,
      data: { type: NOTIFICATION_SOCKET_TYPES.ASSET_COMPRESSION_FAILED },
    };
    const silentEvent: ISocketMessage = {
      type: SOCKET_MESSAGE_TYPES.NOTIFICATION,
      message: "Processing recording...",
      data: { type: "recording_processing", silent: true },
    };

    expect(getSocketToast(compressing)).toBeNull();
    expect(getSocketToast(compressed)).toBeNull();
    expect(getSocketToast(silentEvent)).toBeNull();
    expect(getSocketToast(compressionFailed)).toEqual({
      kind: ToastTypes.ERROR,
      message: "Compression failed.",
    });
  });

  it("suppresses AI response ready and failed toasts when viewing the active chat room", () => {
    const ready: ISocketMessage = {
      type: SOCKET_MESSAGE_TYPES.NOTIFICATION,
      message: "Your AI response is ready.",
      operation_status: ASYNC_OPERATION_STATUSES.COMPLETED,
      data: { type: NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_READY, room_id: "r1" },
    };
    const failed: ISocketMessage = {
      type: SOCKET_MESSAGE_TYPES.NOTIFICATION,
      message: "AI request failed.",
      operation_status: ASYNC_OPERATION_STATUSES.FAILED,
      data: { type: NOTIFICATION_SOCKET_TYPES.AI_RESPONSE_FAILED, room_id: "r1" },
    };

    expect(
      isViewedInActiveAiRoom(ready, { isViewingAiChat: true, activeRoomId: "r1" }),
    ).toBe(true);
    expect(
      getSocketToast(ready, { isViewingAiChat: true, activeRoomId: "r1" }),
    ).toBeNull();
    expect(
      getSocketToast(failed, { isViewingAiChat: true, activeRoomId: "r1" }),
    ).toBeNull();

    expect(
      getSocketToast(ready, { isViewingAiChat: true, activeRoomId: "r2" }),
    ).toEqual({
      kind: ToastTypes.SUCCESS,
      message: "Your AI response is ready.",
    });
    expect(
      getSocketToast(failed, { isViewingAiChat: false, activeRoomId: "r1" }),
    ).toEqual({
      kind: ToastTypes.ERROR,
      message: "AI request failed.",
    });
  });
});
