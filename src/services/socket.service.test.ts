import { beforeEach, describe, expect, it, vi } from "vitest";

const logErrorMock = vi.fn().mockResolvedValue(undefined);

vi.mock("../modules/log/log.controller", () => ({
  default: {
    logError: (...args: unknown[]) => logErrorMock(...args),
  },
}));

import SocketService from "./socket.service";
import {
  LOG_COMPONENTS,
  LOG_ENDPOINTS,
  LOG_TYPES,
} from "../modules/log/constants";

class FakeWebSocket {
  static OPEN = 1;
  static CONNECTING = 0;
  readyState = FakeWebSocket.OPEN;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  send = vi.fn();
  close = vi.fn();
}

describe("SocketService observability & resilience", () => {
  beforeEach(() => {
    logErrorMock.mockClear();
    SocketService.disconnect();
    SocketService.clearListeners();
    vi.stubGlobal("WebSocket", FakeWebSocket as unknown as typeof WebSocket);
    Object.defineProperty(globalThis, "navigator", {
      value: { onLine: true, userAgent: "Vitest" },
      configurable: true,
    });
  });

  it("reports parse errors, rejected subscriptions, and listener exceptions to LogController", () => {
    SocketService.connect("jwt-token");
    const ws = (SocketService as unknown as { ws: FakeWebSocket }).ws;
    ws.onopen?.();

    ws.onmessage?.({ data: "{invalid-json" } as MessageEvent);
    ws.onmessage?.({
      data: JSON.stringify({
        type: "reject_subscription",
        identifier: JSON.stringify({ channel: "NotificationChannel" }),
      }),
    } as MessageEvent);

    SocketService.addListener(() => {
      throw new Error("boom in listener");
    });
    ws.onmessage?.({
      data: JSON.stringify({
        identifier: JSON.stringify({ channel: "NotificationChannel" }),
        message: { type: "notification", message: "hello" },
      }),
    } as MessageEvent);

    const errorTypes = logErrorMock.mock.calls.map(
      (call) => (call[1] as { error_type?: string })?.error_type,
    );
    expect(errorTypes).toContain(LOG_TYPES.WS_PARSE_ERROR);
    expect(errorTypes).toContain(LOG_TYPES.WS_SUBSCRIBE_REJECTED);
    expect(errorTypes).toContain(LOG_TYPES.WS_LISTENER_ERROR);
    for (const call of logErrorMock.mock.calls) {
      const meta = call[1] as { component?: string; endpoint?: string };
      expect(meta.component).toBe(LOG_COMPONENTS.SOCKET_SERVICE);
      expect(meta.endpoint).toBe(LOG_ENDPOINTS.CABLE);
    }
  });

  it("subscribes to NotificationChannel on welcome and handles unauthorized disconnect", () => {
    const onUnauthorized = vi.fn();
    SocketService.onUnauthorizedDisconnect(onUnauthorized);
    SocketService.connect("jwt-token");
    const ws = (SocketService as unknown as { ws: FakeWebSocket }).ws;
    ws.onopen?.();

    ws.onmessage?.({
      data: JSON.stringify({ type: "welcome" }),
    } as MessageEvent);
    expect(ws.send).toHaveBeenCalledWith(
      JSON.stringify({
        command: "subscribe",
        identifier: JSON.stringify({ channel: "NotificationChannel" }),
      }),
    );

    ws.onmessage?.({
      data: JSON.stringify({
        type: "disconnect",
        reason: "unauthorized",
        reconnect: false,
      }),
    } as MessageEvent);
    expect(onUnauthorized).toHaveBeenCalledWith("unauthorized");
    expect(SocketService.isConnectedToSocket()).toBe(false);
  });
});
