// src/modules/ai/pages/AiPage.tsx

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  Button,
  ConfirmDialog,
  DateTime,
  DateTimeFormats,
  Dialog,
  Markdown,
  TextArea,
} from "../../../design/components";
import { useToast, useLoading } from "../../../contexts";
import { AppLocales, t } from "../../../locales";
import { iconsLib } from "../../../assets";
import { IApiPagination, IAsset } from "../../../models";
import { parseRecord } from "../../../services/api.service";
import { directUploadAsset } from "../../../services/directUpload.service";
import SocketService from "../../../services/socket.service";
import AiController from "../ai.controller";
import {
  AI_CHAT_ROLES,
  AI_LIMITS,
  AI_MESSAGE_STATUS,
  AI_SOCKET_EVENTS,
  getMessageAudioUrl,
  getNonTtsAssets,
  IAiSlashPreset,
  IMessage,
  IRoom,
  isImageAsset,
  stitchMessages,
} from "..";
import {
  SPEECH_LISTEN_RESULTS,
  SpeechService,
  useLiveSpeech,
} from "../../speech";
import { ButtonSizes, ButtonVariants } from "../../../design";
import { cn } from "../../../design/helpers";
import { getUtcNowIso } from "../../../helpers";

const ROOMS_PAGE_SIZE = 20;
const WATCHDOG_POLL_MS = 5_000;

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const getSlashQuery = (text: string): string | null => {
  if (!text.startsWith("/")) return null;
  const firstToken = text.split(/\s/, 1)[0];
  if (text.includes(" ") || text.includes("\n")) return null;
  return firstToken.slice(1).toLowerCase();
};

export const AiPage: React.FC = () => {
  const { success, error, info, warning } = useToast();
  const { isLoading, setLoading } = useLoading();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    liveText,
    voiceLevel,
    isListenSessionActive,
    isPlaying,
    startListening,
    stopListening,
    cancelListening,
    playUrl,
    stopPlayback,
  } = useLiveSpeech();

  const urlRoomId = searchParams.get("room_id");
  const [activeRoomId, setActiveRoomId] = useState<string | null>(urlRoomId);
  const [rooms, setRooms] = useState<IRoom[]>([]);
  const [roomsPagination, setRoomsPagination] =
    useState<IApiPagination | null>(null);
  const [roomSearch, setRoomSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [isLoadingMoreRooms, setIsLoadingMoreRooms] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [messages, setMessages] = useState<IMessage[]>([]);
  const [input, setInput] = useState("");
  const [presets, setPresets] = useState<IAiSlashPreset[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<IAiSlashPreset | null>(
    null,
  );
  const [activeSlashIndex, setActiveSlashIndex] = useState(0);

  const [pendingAssets, setPendingAssets] = useState<IAsset[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxAsset, setLightboxAsset] = useState<IAsset | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [isMicDialogOpen, setIsMicDialogOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<IRoom | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<IRoom | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [activeTtsMessageId, setActiveTtsMessageId] = useState<string | null>(
    null,
  );
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [dictationSeconds, setDictationSeconds] = useState(0);
  const lastHistoryErrorAtRef = useRef(0);

  const textBeforeListenRef = useRef("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeRoomIdRef = useRef<string | null>(urlRoomId);
  const greeting = t(AppLocales.Ai.DefaultGreeting);

  useEffect(() => {
    activeRoomIdRef.current = activeRoomId;
    AiController.setRoomId(activeRoomId);
  }, [activeRoomId]);

  const welcomeMessage = useMemo<IMessage>(
    () => ({
      id: "welcome",
      role: AI_CHAT_ROLES.ASSISTANT,
      content: greeting,
      created_at: getUtcNowIso(),
    }),
    [greeting],
  );

  const displayMessages = useMemo(() => stitchMessages(messages), [messages]);

  const activeRoom = useMemo(
    () => rooms.find((room) => room.id === activeRoomId) ?? null,
    [rooms, activeRoomId],
  );

  const slashQuery = useMemo(
    () => (isListenSessionActive ? null : getSlashQuery(input)),
    [input, isListenSessionActive],
  );

  const filteredPresets = useMemo(() => {
    if (slashQuery === null) return [];
    return presets.filter((preset) => {
      if (!slashQuery) return true;
      return (
        preset.command.toLowerCase().includes(slashQuery) ||
        preset.name.toLowerCase().includes(slashQuery) ||
        preset.description.toLowerCase().includes(slashQuery)
      );
    });
  }, [presets, slashQuery]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, []);

  const syncUrlRoom = useCallback(
    (roomId: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (roomId) {
            next.set("room_id", roomId);
          } else {
            next.delete("room_id");
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const loadRooms = useCallback(
    async (page = 1, search = debouncedSearch) => {
      if (page === 1) {
        setIsLoadingRooms(true);
      } else {
        setIsLoadingMoreRooms(true);
      }

      const result = await AiController.getRooms({
        page,
        limit: ROOMS_PAGE_SIZE,
        search,
      });

      if (result.success) {
        setRooms((prev) =>
          page === 1 ? result.rooms : [...prev, ...result.rooms],
        );
        setRoomsPagination(result.pagination ?? null);
      } else {
        error(result.error || t(AppLocales.Ai.Errors.LoadRooms));
      }

      setIsLoadingRooms(false);
      setIsLoadingMoreRooms(false);
    },
    [debouncedSearch, error],
  );

  const loadHistory = useCallback(
    async (
      targetRoomId?: string | null,
      options?: { silent?: boolean },
    ) => {
      const roomToLoad =
        targetRoomId === undefined ? activeRoomIdRef.current : targetRoomId;

      if (!roomToLoad) {
        setMessages([welcomeMessage]);
        setIsProcessing(false);
        return;
      }

      const result = await AiController.loadHistory(roomToLoad);

      if (result.success) {
        setMessages(
          result.messages.length === 0 ? [welcomeMessage] : result.messages,
        );
        setIsProcessing(result.processing);
        if (result.roomId && result.roomId !== activeRoomIdRef.current) {
          setActiveRoomId(result.roomId);
          syncUrlRoom(result.roomId);
        }
      } else {
        console.error("Failed to load history:", result.error);
        if (!options?.silent) {
          setMessages((prev) => (prev.length > 0 ? prev : [welcomeMessage]));
          setIsProcessing(false);
        }
        const now = Date.now();
        if (now - lastHistoryErrorAtRef.current > 15_000) {
          lastHistoryErrorAtRef.current = now;
          error(result.error || t(AppLocales.Common.Network.ConnectionError));
        }
      }
    },
    [error, syncUrlRoom, welcomeMessage],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(roomSearch.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [roomSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRooms(1, debouncedSearch);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [debouncedSearch, loadRooms]);

  useEffect(() => {
    void AiController.getPresets().then(setPresets);
  }, []);

  useEffect(() => {
    if (urlRoomId !== activeRoomIdRef.current) {
      setActiveRoomId(urlRoomId);
    }
    const timer = window.setTimeout(() => {
      void loadHistory(urlRoomId);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [urlRoomId, loadHistory]);

  useEffect(() => {
    scrollToBottom();
  }, [displayMessages.length, isProcessing, scrollToBottom]);

  useEffect(() => {
    AiController.setActive(true);
    return () => {
      AiController.setActive(false);
    };
  }, []);

  useEffect(() => {
    const unsubMessages = AiController.subscribeToAiMessages((eventType) => {
      void loadHistory();
      void loadRooms(1, debouncedSearch);
      if (
        eventType === AI_SOCKET_EVENTS.TTS_READY ||
        eventType === AI_SOCKET_EVENTS.TTS_FAILED
      ) {
        setActiveTtsMessageId(null);
      }
    });

    const unsubRoomStatus = AiController.subscribeToRoomStatus(
      ({ roomId, processing }) => {
        setRooms((prev) =>
          prev.map((room) =>
            room.id === roomId ? { ...room, processing } : room,
          ),
        );
        if (roomId === activeRoomIdRef.current) {
          setIsProcessing(processing);
          if (!processing) {
            void loadHistory(roomId);
          }
        }
      },
    );

    const unsubReconnect = SocketService.addReconnectListener(() => {
      void loadRooms(1, debouncedSearch);
      if (activeRoomIdRef.current) {
        void loadHistory(activeRoomIdRef.current);
      }
    });

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadRooms(1, debouncedSearch);
        if (activeRoomIdRef.current) {
          void loadHistory(activeRoomIdRef.current);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      unsubMessages();
      unsubRoomStatus();
      unsubReconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [debouncedSearch, loadHistory, loadRooms]);

  // 5-second watchdog polling while active room is processing
  useEffect(() => {
    if (!isProcessing || !activeRoomId) return;
    const interval = window.setInterval(() => {
      void loadHistory(activeRoomId, { silent: true });
    }, WATCHDOG_POLL_MS);
    return () => window.clearInterval(interval);
  }, [isProcessing, activeRoomId, loadHistory]);

  useEffect(() => {
    return SpeechService.addErrorListener((message) => {
      warning(message);
    });
  }, [warning]);

  useEffect(() => {
    if (!activeTtsMessageId) return;
    const timeoutId = window.setTimeout(() => {
      setActiveTtsMessageId(null);
      warning(t(AppLocales.Common.Network.ConnectionError));
    }, 30_000);
    return () => window.clearTimeout(timeoutId);
  }, [activeTtsMessageId, warning]);

  useEffect(() => {
    if (!isPlaying) {
      setPlayingMessageId(null);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (isListenSessionActive) {
      setInput(liveText);
    }
  }, [isListenSessionActive, liveText]);

  useEffect(() => {
    if (!isListenSessionActive) {
      setDictationSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setDictationSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isListenSessionActive]);

  useEffect(() => {
    setActiveSlashIndex(0);
  }, [slashQuery]);

  const handleSelectRoom = (room: IRoom) => {
    if (isListenSessionActive) {
      void stopListening();
    }
    setActiveRoomId(room.id);
    syncUrlRoom(room.id);
    setIsSidebarOpen(false);
    setPendingAssets([]);
    setSelectedPreset(null);
    void loadHistory(room.id);
  };

  const handleNewChat = () => {
    if (isListenSessionActive) {
      void stopListening();
    }
    setActiveRoomId(null);
    syncUrlRoom(null);
    setMessages([welcomeMessage]);
    setIsProcessing(false);
    setPendingAssets([]);
    setSelectedPreset(null);
    setInput("");
    setIsSidebarOpen(false);
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remaining = AI_LIMITS.MAX_ATTACHMENTS - pendingAssets.length;
    if (remaining <= 0) {
      warning(
        t(AppLocales.Ai.MaxAttachments, { count: AI_LIMITS.MAX_ATTACHMENTS }),
      );
      return;
    }

    const toUpload = files.slice(0, remaining);
    if (files.length > remaining) {
      warning(
        t(AppLocales.Ai.MaxAttachments, { count: AI_LIMITS.MAX_ATTACHMENTS }),
      );
    }

    setIsUploading(true);
    try {
      for (const file of toUpload) {
        const assetType = file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("audio/")
            ? "audio"
            : "attachment";
        const outcome = await directUploadAsset(file, {
          type: assetType,
          title: file.name,
        });
        const resource = outcome.response?.data?.data;
        if (outcome.response?.data?.status?.success && resource) {
          const parsed = parseRecord<IAsset>(resource);
          setPendingAssets((prev) =>
            prev.some((item) => item.id === parsed.id) ? prev : [...prev, parsed],
          );
        } else {
          error(
            outcome.response?.error ||
              outcome.response?.data?.status?.error ||
              t(AppLocales.Ai.UploadFailed),
          );
        }
      }
    } catch {
      error(t(AppLocales.Ai.UploadFailed));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === "file") {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      void handleUploadFiles(files);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      void handleUploadFiles(e.dataTransfer.files);
    }
  };

  const handleSelectPreset = (preset: IAiSlashPreset) => {
    setSelectedPreset(preset);
    setInput("");
  };

  const handleListenResult = (result: string) => {
    if (
      result === SPEECH_LISTEN_RESULTS.STARTED ||
      result === SPEECH_LISTEN_RESULTS.ALREADY_LISTENING
    ) {
      return;
    }

    if (result === SPEECH_LISTEN_RESULTS.PERMISSION_DENIED) {
      setIsMicDialogOpen(true);
      return;
    }

    if (result === SPEECH_LISTEN_RESULTS.DISCONNECTED) {
      warning(t(AppLocales.Common.Network.DictationDisconnected));
      return;
    }

    error(t(AppLocales.Ai.StartRecordingFailed));
  };

  const handleStartListening = async () => {
    if (isLoading || isProcessing || isListenSessionActive) return;
    textBeforeListenRef.current = input;
    const result = await startListening({ seed: input });
    handleListenResult(result);
  };

  const handleStopListening = async () => {
    await stopListening();
  };

  const handleCancelListening = async () => {
    await cancelListening();
    setInput(textBeforeListenRef.current);
  };

  const handleMicPermissionConfirm = async () => {
    setIsMicDialogOpen(false);
    const result = await startListening({ seed: textBeforeListenRef.current });
    handleListenResult(result);
  };

  const isTtsDisabledForMessage = (messageId: string) => {
    if (isListenSessionActive) return true;
    return Boolean(activeTtsMessageId && activeTtsMessageId !== messageId);
  };

  const handleTtsTap = async (message: IMessage) => {
    if (isTtsDisabledForMessage(message.id)) return;

    if (playingMessageId === message.id && isPlaying) {
      stopPlayback();
      setPlayingMessageId(null);
      return;
    }

    stopPlayback();
    setPlayingMessageId(null);

    const audioUrl = getMessageAudioUrl(message);
    if (audioUrl) {
      try {
        await playUrl(audioUrl);
        setPlayingMessageId(message.id);
      } catch {
        error(t(AppLocales.Ai.TtsFailed));
      }
      return;
    }

    if (!message.content.trim()) {
      warning(t(AppLocales.Ai.TtsEmpty));
      return;
    }

    setActiveTtsMessageId(message.id);
    const result = await AiController.queueTextToSpeech(message.id);

    if (result.success) {
      if (result.message) info(result.message);
      return;
    }

    setActiveTtsMessageId(null);
    error(result.error || t(AppLocales.Ai.TtsFailed));
  };

  const handleCopy = async (message: IMessage) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      info(t(AppLocales.Ai.Copied));
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === message.id ? null : prev));
      }, 1500);
    } catch {
      error(t(AppLocales.Ai.Errors.Unexpected));
    }
  };

  const renderTtsControl = (message: IMessage) => {
    if (message.role !== AI_CHAT_ROLES.ASSISTANT || !message.content.trim()) {
      return null;
    }

    const isQueued = activeTtsMessageId === message.id;
    const isThisPlaying = playingMessageId === message.id && isPlaying;
    const hasAudio = Boolean(getMessageAudioUrl(message));
    const disabled = isTtsDisabledForMessage(message.id);

    if (isQueued) {
      return (
        <span
          className="loading loading-spinner loading-xs text-base-content/50"
          aria-hidden
        />
      );
    }

    let Icon = iconsLib.speaker;
    if (isThisPlaying) {
      Icon = iconsLib.stop;
    } else if (hasAudio) {
      Icon = iconsLib.play;
    }

    return (
      <Button
        variant={ButtonVariants.FLAT}
        size={ButtonSizes.SM}
        className="min-h-0 h-7 w-7 p-0 rounded-full text-base-content/50 hover:text-base-content hover:bg-base-300/40"
        onClick={() => void handleTtsTap(message)}
        disabled={disabled}
        aria-label={t(AppLocales.Ai.Listen)}
        title={t(AppLocales.Ai.Listen)}
      >
        <Icon className="h-3.5 w-3.5" />
      </Button>
    );
  };

  const submitChat = async (
    content: string,
    options?: { profileKey?: string; assetIds?: string[]; clearDraft?: boolean },
  ) => {
    if (
      (!content && !(options?.assetIds && options.assetIds.length > 0)) ||
      isLoading ||
      isProcessing ||
      isListenSessionActive ||
      isUploading
    ) {
      return;
    }

    const prevPreset = selectedPreset;
    const prevAssets = pendingAssets;
    if (options?.clearDraft) {
      setInput("");
      setSelectedPreset(null);
      setPendingAssets([]);
    }

    setLoading(true);
    const result = await AiController.chat(content, activeRoomId, {
      profileKey: options?.profileKey,
      assetIds: options?.assetIds,
    });

    if (result.success && result.messages.length > 0) {
      setMessages((prev) => [
        ...prev.filter((message) => message.id !== "welcome"),
        ...result.messages,
      ]);
      setIsProcessing(true);

      if (result.roomId) {
        setActiveRoomId(result.roomId);
        syncUrlRoom(result.roomId);
      }

      if (result.room) {
        const updatedRoom = result.room;
        setRooms((prev) => {
          const exists = prev.some((room) => room.id === updatedRoom.id);
          if (exists) {
            return prev.map((room) =>
              room.id === updatedRoom.id ? updatedRoom : room,
            );
          }
          return [updatedRoom, ...prev];
        });
      } else {
        void loadRooms(1, debouncedSearch);
      }
    } else {
      if (options?.clearDraft) {
        setInput(content);
        setSelectedPreset(prevPreset);
        setPendingAssets(prevAssets);
      }
      error(result.error || t(AppLocales.Ai.SendMessageFailed));
    }

    setLoading(false);
  };

  const handleSend = () => {
    void submitChat(input.trim(), {
      profileKey: selectedPreset?.key,
      assetIds: pendingAssets.map((asset) => asset.id),
      clearDraft: true,
    });
  };

  const handleRetry = (message: IMessage) => {
    void submitChat(message.content, {
      assetIds: getNonTtsAssets(message).map((asset) => asset.id),
    });
  };

  const handleCancelProcessing = async () => {
    if (!activeRoomId || isCancelling) return;
    setIsCancelling(true);
    const result = await AiController.cancelRoom(activeRoomId);
    if (result.success) {
      setIsProcessing(false);
      if (result.room) {
        const updated = result.room;
        setRooms((prev) =>
          prev.map((room) => (room.id === updated.id ? updated : room)),
        );
      }
      await loadHistory(activeRoomId);
    } else {
      error(result.error || t(AppLocales.Ai.Errors.Unexpected));
    }
    setIsCancelling(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isListenSessionActive) {
      e.preventDefault();
      return;
    }

    if (filteredPresets.length > 0 && slashQuery !== null) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveSlashIndex((prev) => (prev + 1) % filteredPresets.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveSlashIndex(
          (prev) => (prev - 1 + filteredPresets.length) % filteredPresets.length,
        );
        return;
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        const preset = filteredPresets[activeSlashIndex];
        if (preset) handleSelectPreset(preset);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setInput("");
        return;
      }
    }

    if (
      (e.key === "Enter" && !e.shiftKey) ||
      ((e.ctrlKey || e.metaKey) && e.key === "Enter")
    ) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearHistory = async () => {
    setIsClearDialogOpen(false);
    const result = await AiController.clearHistory(activeRoomId);
    if (result.success) {
      success(t(AppLocales.Ai.ClearHistory));
      setMessages([welcomeMessage]);
      void loadRooms(1, debouncedSearch);
    } else {
      error(result.error || t(AppLocales.Ai.Errors.ClearHistory));
    }
  };

  const handleConfirmRename = async () => {
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    const targetId = renameTarget.id;
    setRenameTarget(null);
    const result = await AiController.renameRoom(targetId, trimmed);
    if (result.success) {
      setRooms((prev) =>
        prev.map((room) =>
          room.id === targetId
            ? { ...room, title: result.title || trimmed }
            : room,
        ),
      );
    } else {
      error(result.error || t(AppLocales.Ai.Errors.RenameRoom));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    const result = await AiController.deleteRoom(targetId);
    if (result.success) {
      setRooms((prev) => prev.filter((room) => room.id !== targetId));
      if (activeRoomId === targetId) {
        handleNewChat();
      }
    } else {
      error(result.error || t(AppLocales.Ai.Errors.DeleteRoom));
    }
  };

  const canListen = !isLoading && !isProcessing && !isListenSessionActive;
  const isOnlyWelcome =
    displayMessages.length === 1 && displayMessages[0].id === "welcome";

  const renderRoomsList = () => (
    <div className="flex h-full flex-col bg-base-200/95 border-r border-glass-border">
      <div className="flex items-center justify-between gap-2 px-3 py-3 border-b border-glass-border/60">
        <h2 className="text-sm font-semibold text-base-content truncate min-w-0">
          {t(AppLocales.Ai.Rooms)}
        </h2>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant={ButtonVariants.FLAT}
            size={ButtonSizes.SM}
            onClick={handleNewChat}
            className="h-8 w-8 min-h-0 p-0 rounded-lg text-primary hover:bg-primary/10"
            aria-label={t(AppLocales.Ai.NewChat)}
            title={t(AppLocales.Ai.NewChat)}
          >
            <iconsLib.plus className="h-4 w-4" />
          </Button>
          <Button
            variant={ButtonVariants.FLAT}
            size={ButtonSizes.SM}
            onClick={() => setIsSidebarOpen(false)}
            className="h-8 w-8 min-h-0 p-0 rounded-lg lg:hidden"
            aria-label={t(AppLocales.Common.Cancel)}
          >
            <iconsLib.close className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="px-3 py-2 border-b border-glass-border/40">
        <div className="relative">
          <iconsLib.search className="w-3.5 h-3.5 text-base-content/45 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={roomSearch}
            onChange={(e) => setRoomSearch(e.target.value)}
            placeholder={t(AppLocales.Ai.SearchRooms)}
            className="w-full h-8 rounded-lg border border-glass-border bg-base-300/50 pl-8 pr-2.5 text-caption text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary/50"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {isLoadingRooms && rooms.length === 0 ? (
          <div className="space-y-2 p-1">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-base-300/60 animate-pulse"
              />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <p className="text-caption text-base-content/50 text-center py-8 px-3">
            {t(AppLocales.Ai.NoRooms)}
          </p>
        ) : (
          rooms.map((room) => {
            const isSelected = room.id === activeRoomId;
            return (
              <div
                key={room.id}
                onClick={() => handleSelectRoom(room)}
                className={cn(
                  "group flex items-start gap-2 rounded-xl px-2.5 py-2 cursor-pointer transition-colors",
                  isSelected
                    ? "bg-primary/12 text-base-content"
                    : "hover:bg-base-300/60 text-base-content/85",
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-medium truncate min-w-0 flex-1">
                      {room.title}
                    </span>
                    {room.processing && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-1.5 py-0.5 text-caption font-medium text-primary shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        {t(AppLocales.Ai.ThinkingShort)}
                      </span>
                    )}
                  </div>
                  <p className="text-caption text-base-content/55 truncate mt-0.5">
                    {room.last_message?.trim() ||
                      t(AppLocales.Ai.ChunkMessages, {
                        count: room.message_count,
                      })}
                  </p>
                </div>
                <div
                  className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setRenameTarget(room);
                      setRenameValue(room.title);
                    }}
                    className="p-1 rounded-md text-base-content/50 hover:text-base-content hover:bg-base-300"
                    aria-label={t(AppLocales.Ai.RenameRoom)}
                    title={t(AppLocales.Ai.RenameRoom)}
                  >
                    <iconsLib.pencilSquare className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(room)}
                    className="p-1 rounded-md text-base-content/50 hover:text-error hover:bg-base-300"
                    aria-label={t(AppLocales.Ai.DeleteRoom)}
                    title={t(AppLocales.Ai.DeleteRoom)}
                  >
                    <iconsLib.trash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}

        {roomsPagination?.next_page && (
          <div className="pt-1 pb-2 text-center">
            <Button
              variant={ButtonVariants.FLAT}
              size={ButtonSizes.SM}
              disabled={isLoadingMoreRooms}
              onClick={() =>
                void loadRooms((roomsPagination.current_page || 1) + 1)
              }
              className="text-caption text-primary h-7 min-h-0 px-3"
            >
              {isLoadingMoreRooms
                ? t(AppLocales.Notifications.Loading)
                : t(AppLocales.Ai.LoadMoreRooms)}
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="fixed inset-x-0 top-16 bottom-0 z-10 flex bg-base-200">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 h-full">
          {renderRoomsList()}
        </aside>

        {/* Mobile Drawer */}
        {isSidebarOpen && (
          <div className="fixed inset-0 top-16 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 top-16 bg-black/40 backdrop-blur-xs"
              onClick={() => setIsSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
              {renderRoomsList()}
            </aside>
          </div>
        )}

        {/* Main Chat Area */}
        <div
          className="relative flex-1 flex flex-col min-w-0 h-full overflow-hidden"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (e.currentTarget === e.target) setIsDragging(false);
          }}
          onDrop={handleDrop}
        >
          {isDragging && (
            <div className="pointer-events-none absolute inset-3 z-30 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary bg-base-200/85 backdrop-blur-xs">
              <iconsLib.upload className="w-8 h-8 text-primary mb-2" />
              <p className="text-sm font-medium text-base-content">
                {t(AppLocales.Ai.DropFilesHere)}
              </p>
            </div>
          )}

          <div className="flex-1 flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-5 min-h-0 min-w-0">
            {/* Top Header */}
            <div className="flex items-center justify-between gap-2 py-3 border-b border-glass-border/60 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Button
                  variant={ButtonVariants.FLAT}
                  size={ButtonSizes.SM}
                  onClick={() => setIsSidebarOpen(true)}
                  className="lg:hidden h-8 w-8 min-h-0 p-0 rounded-lg shrink-0"
                  aria-label={t(AppLocales.Ai.Rooms)}
                >
                  <iconsLib.menu className="w-4 h-4" />
                </Button>
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <iconsLib.sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-semibold tracking-tight text-base-content leading-tight truncate">
                    {activeRoom?.title || t(AppLocales.Ai.Title)}
                  </h1>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {activeRoomId && displayMessages.length > 0 && !isOnlyWelcome && (
                  <Button
                    variant={ButtonVariants.FLAT}
                    size={ButtonSizes.SM}
                    onClick={() => setIsClearDialogOpen(true)}
                    className="text-xs text-base-content/60 hover:text-error h-8 min-h-0 px-2.5"
                  >
                    <iconsLib.trash className="h-3.5 w-3.5 sm:mr-1.5" />
                    <span className="hidden sm:inline">
                      {t(AppLocales.Ai.ClearHistory)}
                    </span>
                  </Button>
                )}
              </div>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 min-h-0 overflow-y-auto py-4 space-y-5">
              {isOnlyWelcome ? (
                <div className="h-full min-h-60 flex flex-col items-center justify-center text-center px-4">
                  <div className="w-12 h-12 rounded-2xl bg-linear-to-tr from-primary/20 via-primary/10 to-transparent flex items-center justify-center text-primary mb-3 shadow-xs">
                    <iconsLib.sparkles className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold text-base-content tracking-tight mb-2">
                    {greeting}
                  </h2>
                  <p className="text-sm text-base-content/60 max-w-md leading-relaxed">
                    {t(AppLocales.Ai.WelcomeSubtitle)}
                  </p>
                </div>
              ) : (
                displayMessages.map((message) => {
                  const isUser = message.role === AI_CHAT_ROLES.USER;
                  const attachments = getNonTtsAssets(message);
                  const isFailed =
                    message.metadata?.status === AI_MESSAGE_STATUS.FAILED;
                  const isCancelled =
                    message.metadata?.status === AI_MESSAGE_STATUS.CANCELLED;

                  return (
                    <div
                      key={message.id}
                      className={`flex ${
                        isUser ? "justify-end" : "justify-start gap-3"
                      }`}
                    >
                      {!isUser && (
                        <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-1">
                          <iconsLib.sparkles className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div
                        className={cn(
                          "min-w-0",
                          isUser
                            ? "max-w-[82%] rounded-2xl rounded-tr-sm px-4 py-3 bg-primary text-primary-content shadow-xs"
                            : "max-w-[86%] space-y-1.5",
                        )}
                      >
                        {attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-2">
                            {attachments.map((asset) =>
                              isImageAsset(asset) ? (
                                <button
                                  key={asset.id}
                                  type="button"
                                  onClick={() => setLightboxAsset(asset)}
                                  className="rounded-xl overflow-hidden border border-glass-border cursor-pointer"
                                >
                                  <img
                                    src={asset.url}
                                    alt={asset.title || asset.name}
                                    className="w-36 h-24 object-cover"
                                  />
                                </button>
                              ) : (
                                <a
                                  key={asset.id}
                                  href={asset.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={cn(
                                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-caption max-w-52",
                                    isUser
                                      ? "bg-black/15 text-primary-content hover:bg-black/25"
                                      : "bg-base-300/70 text-base-content hover:bg-base-300",
                                  )}
                                >
                                  <iconsLib.document className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">
                                    {asset.title || asset.name}
                                  </span>
                                </a>
                              ),
                            )}
                          </div>
                        )}

                        {isUser ? (
                          <>
                            <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap wrap-break-word">
                              {message.content}
                            </p>
                            <div className="flex items-center justify-end gap-2 mt-1.5">
                              {isFailed && (
                                <button
                                  type="button"
                                  onClick={() => handleRetry(message)}
                                  className="text-caption font-semibold underline hover:opacity-80 cursor-pointer"
                                >
                                  {t(AppLocales.Ai.Retry)}
                                </button>
                              )}
                              {isCancelled && (
                                <span className="text-caption opacity-80">
                                  {t(AppLocales.Ai.Stopped)}
                                </span>
                              )}
                              <span className="text-caption tabular-nums opacity-70">
                                <DateTime
                                  value={message.created_at}
                                  format={DateTimeFormats.TIME}
                                />
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="rounded-2xl rounded-tl-sm px-4 py-3.5 border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md text-base-content">
                              <Markdown>{message.content}</Markdown>
                              {isFailed && (
                                <div className="flex items-center gap-2 mt-2">
                                  <span className="text-caption text-error font-medium">
                                    {t(AppLocales.Ai.Errors.GetResponse)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRetry(message)}
                                    className="text-caption font-semibold text-primary underline cursor-pointer"
                                  >
                                    {t(AppLocales.Ai.Retry)}
                                  </button>
                                </div>
                              )}
                              {isCancelled && (
                                <span className="text-caption text-base-content/55 mt-2 block">
                                  {t(AppLocales.Ai.Stopped)}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 px-1">
                              <span className="text-caption tabular-nums text-base-content/50 mr-1">
                                <DateTime
                                  value={message.created_at}
                                  format={DateTimeFormats.TIME}
                                />
                              </span>
                              {message.content.trim() && (
                                <Button
                                  variant={ButtonVariants.FLAT}
                                  size={ButtonSizes.SM}
                                  className="min-h-0 h-7 w-7 p-0 rounded-full text-base-content/50 hover:text-base-content hover:bg-base-300/40"
                                  onClick={() => void handleCopy(message)}
                                  aria-label={t(AppLocales.Ai.Copy)}
                                  title={t(AppLocales.Ai.Copy)}
                                >
                                  {copiedId === message.id ? (
                                    <iconsLib.checkr className="h-3.5 w-3.5 text-success" />
                                  ) : (
                                    <iconsLib.copy className="h-3.5 w-3.5" />
                                  )}
                                </Button>
                              )}
                              {renderTtsControl(message)}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {isProcessing && (
                <div className="flex justify-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-1">
                    <iconsLib.sparkles className="w-3.5 h-3.5 animate-pulse" />
                  </div>
                  <div className="rounded-2xl rounded-tl-sm px-4 py-3 border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md flex items-center gap-3 text-sm text-base-content/75">
                    <span className="flex items-center gap-2">
                      <span>{t(AppLocales.Ai.ThinkingShort)}</span>
                      <span className="loading loading-dots loading-xs" />
                    </span>
                    <button
                      type="button"
                      disabled={isCancelling}
                      onClick={() => void handleCancelProcessing()}
                      className="text-caption font-semibold text-error hover:opacity-80 cursor-pointer disabled:opacity-50"
                    >
                      {t(AppLocales.Ai.Stop)}
                    </button>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Docked Bottom Composer */}
            <div className="pt-2 pb-4 bg-transparent shrink-0 relative">
              {/* Slash command popover */}
              {slashQuery !== null && filteredPresets.length > 0 && (
                <div className="absolute inset-x-0 bottom-full mb-2 z-20 max-h-56 overflow-y-auto rounded-2xl border border-glass-border bg-base-200 shadow-2xl divide-y divide-glass-border/50">
                  {filteredPresets.map((preset, index) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                        index === activeSlashIndex
                          ? "bg-primary/12"
                          : "hover:bg-base-300/60",
                      )}
                    >
                      <span className="rounded-md bg-primary/15 px-2 py-0.5 text-caption font-semibold text-primary shrink-0">
                        {preset.command}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-base-content truncate">
                          {preset.name}
                        </div>
                        {preset.description && (
                          <div className="text-caption text-base-content/55 truncate">
                            {preset.description}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div className="relative rounded-2xl border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md focus-within:border-glass-border-hover transition-all p-3">
                {/* Active preset & pending attachment chips */}
                {(selectedPreset || pendingAssets.length > 0 || isUploading) && (
                  <div className="flex flex-wrap items-center gap-1.5 pb-2">
                    {selectedPreset && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-caption font-semibold text-primary">
                        {selectedPreset.command}
                        <button
                          type="button"
                          onClick={() => setSelectedPreset(null)}
                          className="hover:opacity-70 cursor-pointer"
                          aria-label={t(AppLocales.Common.Cancel)}
                        >
                          <iconsLib.close className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {pendingAssets.map((asset) => (
                      <span
                        key={asset.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-base-300/80 px-2.5 py-1 text-caption text-base-content max-w-48"
                      >
                        {isImageAsset(asset) ? (
                          <iconsLib.photo className="w-3.5 h-3.5 shrink-0 text-base-content/60" />
                        ) : (
                          <iconsLib.document className="w-3.5 h-3.5 shrink-0 text-base-content/60" />
                        )}
                        <span className="truncate">
                          {asset.title || asset.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAssets((prev) =>
                              prev.filter((item) => item.id !== asset.id),
                            )
                          }
                          className="hover:text-error cursor-pointer shrink-0"
                          aria-label={t(AppLocales.Common.Cancel)}
                        >
                          <iconsLib.close className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {isUploading && (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 text-caption text-base-content/60">
                        <span className="loading loading-spinner loading-xs" />
                        {t(AppLocales.Ai.Uploading)}
                      </span>
                    )}
                  </div>
                )}

                <TextArea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onPaste={handlePaste}
                  placeholder={
                    isProcessing
                      ? t(AppLocales.Ai.Processing)
                      : `${t(AppLocales.Ai.TypeMessage)} (${t(AppLocales.Ai.SlashHint)})`
                  }
                  rows={Math.min(5, Math.max(2, input.split("\n").length))}
                  className="w-full resize-none border-0 bg-transparent text-sm sm:text-base text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-0 px-1 py-1"
                  disabled={isLoading || isProcessing}
                  readOnly={isListenSessionActive}
                  maxLength={AI_LIMITS.MAX_INPUT_CHARS}
                />

                {isListenSessionActive && (
                  <div className="my-2 flex items-center justify-center gap-3">
                    <div className="flex h-5 items-end gap-1" aria-hidden>
                      {[0.3, 0.55, 1, 0.55, 0.3].map((weight, index) => (
                        <span
                          key={index}
                          className="w-1 rounded-sm bg-primary transition-[height] duration-100 ease-out"
                          style={{
                            height: `${2 + Math.round(voiceLevel * weight * 18)}px`,
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-caption font-semibold tabular-nums text-error">
                      {formatDuration(dictationSeconds)}
                    </span>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) void handleUploadFiles(e.target.files);
                  }}
                />

                <div className="flex items-center justify-between pt-2 border-t border-glass-border/40 mt-1 gap-2">
                  <div className="flex items-center gap-1 min-w-0">
                    {isListenSessionActive ? (
                      <>
                        <Button
                          variant={ButtonVariants.SECONDARY}
                          size={ButtonSizes.SM}
                          onClick={() => void handleStopListening()}
                          aria-label={t(AppLocales.Ai.Stop)}
                          title={t(AppLocales.Ai.Stop)}
                          className="h-8 w-8 min-h-0 p-0 rounded-full"
                        >
                          <iconsLib.stop className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={ButtonVariants.FLAT}
                          size={ButtonSizes.SM}
                          onClick={() => void handleCancelListening()}
                          aria-label={t(AppLocales.Ai.CancelListening)}
                          title={t(AppLocales.Ai.CancelListening)}
                          className="h-8 w-8 min-h-0 p-0 rounded-full"
                        >
                          <iconsLib.close className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant={ButtonVariants.FLAT}
                          size={ButtonSizes.SM}
                          onClick={() => fileInputRef.current?.click()}
                          disabled={
                            isLoading ||
                            isProcessing ||
                            isUploading ||
                            pendingAssets.length >= AI_LIMITS.MAX_ATTACHMENTS
                          }
                          aria-label={t(AppLocales.Ai.AttachFile)}
                          title={t(AppLocales.Ai.AttachFile)}
                          className="h-8 w-8 min-h-0 p-0 rounded-full text-base-content/60 hover:text-base-content"
                        >
                          <iconsLib.plus className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={ButtonVariants.FLAT}
                          size={ButtonSizes.SM}
                          onClick={() => void handleStartListening()}
                          disabled={!canListen}
                          aria-label={t(AppLocales.Ai.Listen)}
                          title={t(AppLocales.Ai.Listen)}
                          className="h-8 w-8 min-h-0 p-0 rounded-full text-base-content/60 hover:text-base-content"
                        >
                          <iconsLib.microphone className="h-4 w-4" />
                        </Button>
                      </>
                    )}

                    {input.length > AI_LIMITS.CHUNK_SIZE_CHARS && (
                      <span className="text-caption font-medium text-primary ml-1 truncate">
                        {t(AppLocales.Ai.ChunkMessages, {
                          count: Math.ceil(
                            input.length / AI_LIMITS.CHUNK_SIZE_CHARS,
                          ),
                        })}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-caption tabular-nums text-base-content/45 hidden sm:inline">
                      {input.length.toLocaleString()} /{" "}
                      {AI_LIMITS.MAX_INPUT_CHARS.toLocaleString()}
                    </span>

                    {isProcessing ? (
                      <Button
                        variant={ButtonVariants.SECONDARY}
                        size={ButtonSizes.SM}
                        disabled={isCancelling}
                        onClick={() => void handleCancelProcessing()}
                        className="h-8 px-4 min-h-0 rounded-xl text-error"
                      >
                        <iconsLib.stop className="h-3.5 w-3.5 mr-1" />
                        {t(AppLocales.Ai.Stop)}
                      </Button>
                    ) : (
                      <Button
                        variant={ButtonVariants.PRIMARY}
                        size={ButtonSizes.SM}
                        onClick={handleSend}
                        isLoading={isLoading}
                        disabled={
                          isLoading ||
                          isUploading ||
                          isListenSessionActive ||
                          (!input.trim() && pendingAssets.length === 0)
                        }
                        className="h-8 px-4 min-h-0 rounded-xl"
                      >
                        {t(AppLocales.Ai.Send)}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Image Lightbox */}
      <Dialog
        isOpen={Boolean(lightboxAsset)}
        onClose={() => setLightboxAsset(null)}
        title={lightboxAsset?.title || lightboxAsset?.name || ""}
      >
        {lightboxAsset && (
          <img
            src={lightboxAsset.url}
            alt={lightboxAsset.title || lightboxAsset.name}
            className="w-full max-h-[70vh] object-contain rounded-xl"
          />
        )}
      </Dialog>

      {/* Rename Chat Room Dialog */}
      <Dialog
        isOpen={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title={t(AppLocales.Ai.RenameRoom)}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant={ButtonVariants.FLAT}
              size={ButtonSizes.SM}
              onClick={() => setRenameTarget(null)}
            >
              {t(AppLocales.Common.Cancel)}
            </Button>
            <Button
              variant={ButtonVariants.PRIMARY}
              size={ButtonSizes.SM}
              disabled={!renameValue.trim()}
              onClick={() => void handleConfirmRename()}
            >
              {t(AppLocales.Common.Save)}
            </Button>
          </div>
        }
      >
        <input
          type="text"
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void handleConfirmRename();
          }}
          placeholder={t(AppLocales.Ai.RoomTitlePlaceholder)}
          className="w-full rounded-xl border border-glass-border bg-base-300/60 px-3 py-2 text-sm text-base-content focus:outline-none focus:border-primary"
          autoFocus
        />
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title={t(AppLocales.Ai.DeleteRoom)}
        message={t(AppLocales.Ai.DeleteRoomConfirm)}
        confirmLabel={t(AppLocales.Ai.DeleteRoom)}
        cancelLabel={t(AppLocales.Common.Cancel)}
        isDestructive={true}
      />

      <ConfirmDialog
        isOpen={isClearDialogOpen}
        onClose={() => setIsClearDialogOpen(false)}
        onConfirm={() => void handleClearHistory()}
        title={t(AppLocales.Ai.ClearHistory)}
        message={t(AppLocales.Ai.ClearHistoryConfirm)}
        confirmLabel={t(AppLocales.Ai.ClearHistory)}
        cancelLabel={t(AppLocales.Common.Cancel)}
        isDestructive={true}
      />

      <ConfirmDialog
        isOpen={isMicDialogOpen}
        onClose={() => setIsMicDialogOpen(false)}
        onConfirm={() => void handleMicPermissionConfirm()}
        title={t(AppLocales.Ai.MicPermissionTitle)}
        message={t(AppLocales.Ai.MicPermissionMessage)}
        confirmLabel={t(AppLocales.Ai.Retry)}
        cancelLabel={t(AppLocales.Common.Cancel)}
        isDestructive={false}
      />
    </>
  );
};

export default AiPage;
