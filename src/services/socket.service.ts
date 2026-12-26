import AppConfig from "../AppConfig";
import {
  parseCableChannel,
  SOCKET_CHANNELS,
  SOCKET_CONNECT_WAIT_MS,
  SOCKET_SUBSCRIBE_TIMEOUT_MS,
  type ISocketMessage,
} from "../helpers/socket.helpers";
import LogController from "../modules/log/log.controller";
import {
  LOG_ACTIONS,
  LOG_COMPONENTS,
  LOG_ENDPOINTS,
  LOG_SEVERITIES,
  LOG_TYPES,
} from "../modules/log/constants";
import type { Severity } from "../modules/log/types";

export type { ISocketMessage } from "../helpers/socket.helpers";

type TSubscriptionWaiter = {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

class SocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private listeners: ((data: ISocketMessage) => void)[] = [];
  private reconnectListeners: (() => void)[] = [];
  private connectionListeners: ((connected: boolean) => void)[] = [];
  private hasConnectedOnce = false;
  private isConnected = false;
  private token: string | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isConnecting = false;
  private isUnloading = false;
  private welcomed = false;
  private subscriptionWaiters = new Map<string, TSubscriptionWaiter>();
  private subscribedChannels = new Set<string>();
  private browserListenersBound = false;
  private unauthorizedHandlers: ((reason: string) => void)[] = [];

  constructor() {
    this.bindBrowserListeners();
  }

  private bindBrowserListeners(): void {
    if (this.browserListenersBound || typeof window === "undefined") {
      return;
    }
    this.browserListenersBound = true;
    window.addEventListener("online", this.handleOnline);
    window.addEventListener("beforeunload", this.handleBeforeUnload);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
  }

  private handleOnline = (): void => {
    if (!this.token || this.isConnectedToSocket() || this.isConnecting) {
      return;
    }
    this.reconnectAttempts = 0;
    this.connect(this.token);
  };

  private handleVisibilityChange = (): void => {
    if (
      typeof document === "undefined" ||
      document.visibilityState !== "visible"
    ) {
      return;
    }
    if (!this.token || this.isConnectedToSocket() || this.isConnecting) {
      return;
    }
    this.reconnectAttempts = 0;
    this.connect(this.token);
  };

  private handleBeforeUnload = (): void => {
    this.isUnloading = true;
  };

  private logDev(...args: unknown[]): void {
    if (AppConfig.IS_DEV) {
      console.log(...args);
    }
  }

  private reportWsError(params: {
    message: string;
    action: string;
    errorType: string;
    severity?: Severity;
    statusCode?: number;
    error?: unknown;
  }): void {
    if (this.isUnloading) {
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return;
    }
    const err =
      params.error instanceof Error
        ? params.error
        : new Error(params.message);
    if (params.error instanceof Error) {
      err.message = params.message;
    }
    void LogController.logError(
      err,
      {
        component: LOG_COMPONENTS.SOCKET_SERVICE,
        action: params.action,
        endpoint: LOG_ENDPOINTS.CABLE,
        attempt: this.reconnectAttempts > 0 ? this.reconnectAttempts : undefined,
        status_code: params.statusCode,
        error_type: params.errorType,
      },
      {
        severity: params.severity ?? LOG_SEVERITIES.ERROR,
      },
    );
  }

  onUnauthorizedDisconnect(handler: (reason: string) => void): () => void {
    this.unauthorizedHandlers.push(handler);
    return () => {
      this.unauthorizedHandlers = this.unauthorizedHandlers.filter(
        (cb) => cb !== handler,
      );
    };
  }

  addReconnectListener(handler: () => void): () => void {
    if (!this.reconnectListeners.includes(handler)) {
      this.reconnectListeners.push(handler);
    }
    return () => {
      this.reconnectListeners = this.reconnectListeners.filter(
        (cb) => cb !== handler,
      );
    };
  }

  addConnectionListener(handler: (connected: boolean) => void): () => void {
    if (!this.connectionListeners.includes(handler)) {
      this.connectionListeners.push(handler);
    }
    return () => {
      this.connectionListeners = this.connectionListeners.filter(
        (cb) => cb !== handler,
      );
    };
  }

  private notifyConnection(connected: boolean): void {
    if (this.isConnected === connected) return;
    this.isConnected = connected;
    [...this.connectionListeners].forEach((cb) => {
      try {
        cb(connected);
      } catch (error) {
        this.reportWsError({
          message: "WebSocket connection listener threw an error",
          action: LOG_ACTIONS.WS_LISTENER,
          errorType: LOG_TYPES.WS_LISTENER_ERROR,
          error,
        });
      }
    });
  }

  connect(token: string | null): void {
    if (this.isConnecting) {
      this.logDev("Connection already in progress");
      return;
    }

    if (!token || token.trim() === "") {
      this.logDev("No token, skipping WebSocket");
      this.disconnect();
      return;
    }

    const cleanToken = token.replace(/^"|"$/g, "").trim();
    if (this.ws?.readyState === WebSocket.OPEN && this.token === cleanToken) {
      if (
        this.welcomed &&
        !this.subscribedChannels.has(SOCKET_CHANNELS.NOTIFICATION)
      ) {
        void this.subscribeNotificationChannel();
      }
      return;
    }

    this.cleanup();

    this.token = cleanToken;
    this.isConnecting = true;
    this.isUnloading = false;

    const wsUrl = `${AppConfig.SERVER_WS_BASE_URL}/cable?token=${cleanToken}`;
    this.logDev("Connecting to WebSocket...");

    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => this.handleOpen(socket);
      socket.onmessage = (event) => this.handleMessage(socket, event);
      socket.onclose = (event) => this.handleClose(socket, event);
      socket.onerror = (error) => this.handleError(socket, error);
    } catch (error) {
      this.isConnecting = false;
      this.notifyConnection(false);
      this.reportWsError({
        message: "WebSocket construction failed",
        action: LOG_ACTIONS.WS_CONNECT,
        errorType: LOG_TYPES.WS_CONNECT_FAILED,
        error,
      });
      this.reconnect();
    }
  }

  disconnect(): void {
    this.token = null;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.hasConnectedOnce = false;
    this.cleanup();
  }

  private recycleSocket(): void {
    const token = this.token;
    if (!token) {
      return;
    }
    this.isConnecting = false;
    this.cleanup();
    this.connect(token);
  }

  private identifierFor(
    channel: string,
    params?: Record<string, unknown>,
  ): string {
    return JSON.stringify({ channel, ...(params ?? {}) });
  }

  private rejectSubscriptionWaiters(reason: string): void {
    this.subscriptionWaiters.forEach((waiter) => {
      clearTimeout(waiter.timer);
      waiter.reject(new Error(reason));
    });
    this.subscriptionWaiters.clear();
  }

  private settleSubscription(channel: string, confirmed: boolean): void {
    if (!channel) {
      return;
    }

    const waiter = this.subscriptionWaiters.get(channel);
    if (confirmed) {
      this.subscribedChannels.add(channel);
    }

    if (!waiter) {
      return;
    }

    clearTimeout(waiter.timer);
    this.subscriptionWaiters.delete(channel);

    if (confirmed) {
      waiter.resolve();
      return;
    }

    waiter.reject(new Error(`Subscription rejected: ${channel}`));
  }

  private cleanup(): void {
    this.welcomed = false;
    this.rejectSubscriptionWaiters("WebSocket disconnected");
    this.subscribedChannels.clear();

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const existing = this.ws;
    this.ws = null;
    if (existing) {
      existing.onopen = null;
      existing.onmessage = null;
      existing.onclose = null;
      existing.onerror = null;

      if (
        existing.readyState === WebSocket.OPEN ||
        existing.readyState === WebSocket.CONNECTING
      ) {
        existing.close(1000);
      }
    }

    this.notifyConnection(false);
  }

  private handleOpen(socket: WebSocket): void {
    if (this.ws !== socket) {
      return;
    }
    this.logDev("WebSocket connected");
    this.notifyConnection(true);
    this.isConnecting = false;
    this.reconnectAttempts = 0;
  }

  private async subscribeNotificationChannel(): Promise<void> {
    const socket = this.ws;
    try {
      await this.subscribeChannel(SOCKET_CHANNELS.NOTIFICATION);
      if (this.hasConnectedOnce) {
        [...this.reconnectListeners].forEach((cb) => {
          try {
            cb();
          } catch (error) {
            this.reportWsError({
              message: "WebSocket reconnect listener threw an error",
              action: LOG_ACTIONS.WS_LISTENER,
              errorType: LOG_TYPES.WS_LISTENER_ERROR,
              error,
            });
          }
        });
      }
      this.hasConnectedOnce = true;
    } catch (error) {
      if (this.ws !== socket || !this.token) {
        return;
      }
      console.warn("NotificationChannel subscribe failed:", error);
      this.recycleSocket();
    }
  }

  private handleMessage(socket: WebSocket, event: MessageEvent): void {
    if (this.ws !== socket) {
      return;
    }
    try {
      const data = JSON.parse(event.data) as {
        type?: string;
        reason?: string;
        reconnect?: boolean;
        identifier?: unknown;
        message?: unknown;
      };

      if (data.type === "welcome") {
        this.logDev("WebSocket welcome");
        this.welcomed = true;
        void this.subscribeNotificationChannel();
        return;
      }

      if (data.type === "ping") {
        return;
      }

      if (data.type === "confirm_subscription") {
        this.settleSubscription(parseCableChannel(data.identifier), true);
        return;
      }

      if (data.type === "reject_subscription") {
        const channel = parseCableChannel(data.identifier);
        this.reportWsError({
          message: `WebSocket subscription rejected: ${channel || "unknown"}`,
          action: LOG_ACTIONS.WS_SUBSCRIBE,
          errorType: LOG_TYPES.WS_SUBSCRIBE_REJECTED,
        });
        this.settleSubscription(channel, false);
        return;
      }

      if (data.type === "disconnect") {
        const reason = data.reason || "unknown";
        const shouldReconnect = data.reconnect !== false;
        this.reportWsError({
          message: `WebSocket server disconnect: ${reason}`,
          action: LOG_ACTIONS.WS_DISCONNECT,
          errorType: LOG_TYPES.WS_SERVER_DISCONNECT,
          severity:
            reason === "unauthorized"
              ? LOG_SEVERITIES.ERROR
              : LOG_SEVERITIES.WARNING,
        });
        if (reason === "unauthorized") {
          this.unauthorizedHandlers.forEach((cb) => cb(reason));
          this.disconnect();
          return;
        }
        this.cleanup();
        if (shouldReconnect && this.token) {
          this.reconnect();
        }
        return;
      }

      if (data.message && typeof data.message === "object") {
        this.notifyListeners({
          ...(data.message as ISocketMessage),
          channel: parseCableChannel(data.identifier),
        });
        return;
      }

      if (data.type) {
        this.logDev("Unhandled ActionCable frame type:", data.type);
      }
    } catch (error) {
      console.error("WebSocket parse error:", error);
      this.reportWsError({
        message: "WebSocket inbound frame parse error",
        action: LOG_ACTIONS.WS_PARSE_MESSAGE,
        errorType: LOG_TYPES.WS_PARSE_ERROR,
        error,
      });
    }
  }

  private handleClose(socket: WebSocket, event: CloseEvent): void {
    if (this.ws !== socket) {
      return;
    }
    this.logDev("WebSocket disconnected", event.code);
    this.ws = null;
    this.welcomed = false;
    this.notifyConnection(false);
    this.isConnecting = false;
    this.rejectSubscriptionWaiters("WebSocket disconnected");
    this.subscribedChannels.clear();

    if (event.code !== 1000 && event.code !== 1001) {
      this.reportWsError({
        message: "WebSocket closed unexpectedly",
        action: LOG_ACTIONS.WS_DISCONNECT,
        errorType: LOG_TYPES.WS_RUNTIME_ERROR,
        severity: LOG_SEVERITIES.WARNING,
        statusCode: event.code,
      });
    }

    if (this.token && event.code !== 1000) {
      this.reconnect();
    }
  }

  private handleError(socket: WebSocket, error: Event): void {
    if (this.ws !== socket) {
      return;
    }
    console.error("WebSocket error:", error);
  }

  private send(data: object): void {
    const socket = this.ws;
    if (socket?.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify(data));
      } catch (error) {
        this.reportWsError({
          message: "WebSocket send failed",
          action: LOG_ACTIONS.WS_SEND,
          errorType: LOG_TYPES.WS_SEND_FAILED,
          error,
        });
        this.handleClose(socket, { code: 1006 } as CloseEvent);
      }
      return;
    }

    console.warn("SocketService: WebSocket not open, message not sent");
  }

  private reconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts && this.token) {
      this.reconnectAttempts++;
      const delay = Math.min(2000 * this.reconnectAttempts, 10_000);
      this.logDev(
        `Reconnecting in ${delay}ms... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`,
      );

      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
      }

      this.reconnectTimer = setTimeout(() => {
        if (this.token) {
          this.connect(this.token);
        }
      }, delay);
      return;
    }

    this.logDev("Max reconnect attempts reached");
    this.isConnecting = false;
    this.reportWsError({
      message: "WebSocket max reconnect attempts reached",
      action: LOG_ACTIONS.WS_RECONNECT_EXHAUSTED,
      errorType: LOG_TYPES.WS_RECONNECT_EXHAUSTED,
    });
  }

  addListener(callback: (data: ISocketMessage) => void): void {
    if (!this.listeners.includes(callback)) {
      this.listeners.push(callback);
    }
  }

  removeListener(callback: (data: ISocketMessage) => void): void {
    this.listeners = this.listeners.filter((cb) => cb !== callback);
  }

  clearListeners(): void {
    this.listeners = [];
  }

  private notifyListeners(data: ISocketMessage): void {
    const listeners = [...this.listeners];
    listeners.forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error("Listener error:", error);
        this.reportWsError({
          message: "WebSocket listener callback threw an error",
          action: LOG_ACTIONS.WS_LISTENER,
          errorType: LOG_TYPES.WS_LISTENER_ERROR,
          error,
        });
      }
    });
  }

  isConnectedToSocket(): boolean {
    return this.isConnected && this.ws?.readyState === WebSocket.OPEN;
  }

  waitUntilConnected(timeoutMs = SOCKET_CONNECT_WAIT_MS): Promise<void> {
    if (this.isConnectedToSocket()) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const timer = setInterval(() => {
        if (this.isConnectedToSocket()) {
          clearInterval(timer);
          resolve();
          return;
        }

        if (Date.now() - startedAt >= timeoutMs) {
          clearInterval(timer);
          reject(new Error("WebSocket not connected"));
        }
      }, 100);
    });
  }

  private channelIdentifiers = new Map<string, string>();

  subscribeChannel(
    channel: string,
    params?: Record<string, unknown>,
  ): Promise<void> {
    if (!this.isConnectedToSocket()) {
      return Promise.reject(new Error("WebSocket not connected"));
    }

    const inFlight = this.subscriptionWaiters.get(channel);
    if (inFlight) {
      return inFlight.promise;
    }

    if (this.subscribedChannels.has(channel)) {
      return Promise.resolve();
    }

    let resolve!: () => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    });

    const timer = setTimeout(() => {
      this.subscriptionWaiters.delete(channel);
      this.reportWsError({
        message: `WebSocket subscribe timeout: ${channel}`,
        action: LOG_ACTIONS.WS_SUBSCRIBE,
        errorType: LOG_TYPES.WS_SUBSCRIBE_TIMEOUT,
        severity: LOG_SEVERITIES.WARNING,
      });
      reject(new Error(`Subscription timeout: ${channel}`));
    }, SOCKET_SUBSCRIBE_TIMEOUT_MS);

    const identifier = this.identifierFor(channel, params);
    this.channelIdentifiers.set(channel, identifier);
    this.subscriptionWaiters.set(channel, { promise, resolve, reject, timer });
    this.send({
      command: "subscribe",
      identifier,
    });

    return promise;
  }

  unsubscribeChannel(channel: string): void {
    const waiter = this.subscriptionWaiters.get(channel);
    if (waiter) {
      clearTimeout(waiter.timer);
      this.subscriptionWaiters.delete(channel);
      waiter.reject(new Error(`Subscription cancelled: ${channel}`));
    }

    const identifier =
      this.channelIdentifiers.get(channel) ?? this.identifierFor(channel);
    this.channelIdentifiers.delete(channel);
    this.subscribedChannels.delete(channel);
    this.send({
      command: "unsubscribe",
      identifier,
    });
  }

  perform(
    channel: string,
    action: string,
    payload: Record<string, unknown> = {},
  ): void {
    if (!this.isConnectedToSocket()) {
      console.warn("WebSocket not connected");
      return;
    }

    const identifier =
      this.channelIdentifiers.get(channel) ?? this.identifierFor(channel);
    this.send({
      command: "message",
      identifier,
      data: JSON.stringify({ action, ...payload }),
    });
  }

  sendMessage(
    channel: string,
    message: string,
    data: Record<string, unknown> = {},
  ): void {
    this.perform(channel, "receive", { message, ...data });
  }
}

export default new SocketService();
