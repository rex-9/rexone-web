// src/design/pages/AiPage.tsx

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Button,
  ConfirmDialog,
  DateTime,
  DateTimeFormats,
  TextArea,
} from "../../../design/components";
import { useToast, useLoading } from "../../../contexts";
import { AppLocales, t } from "../../../locales";
import { iconsLib } from "../../../assets";
import AiController from "../ai.controller";
import {
  AI_CHAT_ROLES,
  AI_LIMITS,
  AI_MESSAGE_STATUS,
  AI_SOCKET_EVENTS,
  getMessageAudioUrl,
  IMessage,
} from "..";
import { SPEECH_LISTEN_RESULTS, useLiveSpeech } from "../../speech";
import { ButtonSizes, ButtonVariants } from "../../../design";
import { getUtcNowIso } from "../../../helpers";

export const AiPage: React.FC = () => {
  const { success, error, info, warning } = useToast();
  const { isLoading, setLoading } = useLoading();
  const {
    liveText,
    voiceLevel,
    isListenSessionActive,
    isPlaying,
    startListening,
    stopListening,
    playUrl,
    stopPlayback,
  } = useLiveSpeech();
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [isMicDialogOpen, setIsMicDialogOpen] = useState(false);
  const [activeTtsMessageId, setActiveTtsMessageId] = useState<string | null>(
    null,
  );
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const textBeforeListenRef = useRef("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const greeting = t(AppLocales.Ai.DefaultGreeting);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  };

  const loadHistory = useCallback(async () => {
    const result = await AiController.loadHistory(null);

    if (result.success) {
      if (result.messages.length === 0) {
        setMessages([
          {
            id: "welcome",
            role: AI_CHAT_ROLES.ASSISTANT,
            content: greeting,
            created_at: getUtcNowIso(),
          },
        ]);
      } else {
        setMessages(result.messages);
      }
      setIsProcessing(result.processing);
    } else {
      console.error("Failed to load history:", result.error);
      setMessages([
        {
          id: "welcome",
          role: AI_CHAT_ROLES.ASSISTANT,
          content: greeting,
          created_at: getUtcNowIso(),
        },
      ]);
      setIsProcessing(false);
    }
  }, [greeting]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadHistory();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadHistory]);

  useEffect(() => {
    AiController.setActive(true);
    return () => {
      AiController.setActive(false);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = AiController.subscribeToAiMessages((eventType) => {
      void loadHistory();
      if (
        eventType === AI_SOCKET_EVENTS.TTS_READY ||
        eventType === AI_SOCKET_EVENTS.TTS_FAILED
      ) {
        setActiveTtsMessageId(null);
      }
    });
    return unsubscribe;
  }, [loadHistory]);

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
      error(t(AppLocales.Ai.TranscriptionFailed));
      return;
    }

    error(t(AppLocales.Ai.StartRecordingFailed));
  };

  const handleStartListening = async () => {
    if (isLoading || isProcessing || isListenSessionActive) {
      return;
    }

    textBeforeListenRef.current = input;
    const result = await startListening({ seed: input });
    handleListenResult(result);
  };

  const handleStopListening = async () => {
    await stopListening();
  };

  const handleCancelListening = async () => {
    await stopListening();
    setInput(textBeforeListenRef.current);
  };

  const handleMicPermissionConfirm = async () => {
    setIsMicDialogOpen(false);
    const result = await startListening({ seed: textBeforeListenRef.current });
    handleListenResult(result);
  };

  const isTtsDisabledForMessage = (messageId: string) => {
    if (isListenSessionActive) {
      return true;
    }

    return Boolean(activeTtsMessageId && activeTtsMessageId !== messageId);
  };

  const handleTtsTap = async (message: IMessage) => {
    if (isTtsDisabledForMessage(message.id)) {
      return;
    }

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
      if (result.message) {
        info(result.message);
      }
      return;
    }

    setActiveTtsMessageId(null);
    error(result.error || t(AppLocales.Ai.TtsFailed));
  };

  const renderTtsControl = (message: IMessage) => {
    if (
      message.role !== AI_CHAT_ROLES.ASSISTANT ||
      !message.content.trim()
    ) {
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
        className="min-h-0 h-6 w-6 p-0 rounded-full text-base-content/50 hover:text-base-content hover:bg-base-300/40"
        onClick={() => void handleTtsTap(message)}
        disabled={disabled}
        aria-label={t(AppLocales.Ai.Listen)}
        title={t(AppLocales.Ai.Listen)}
      >
        <Icon className="h-3.5 w-3.5" />
      </Button>
    );
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading || isProcessing || isListenSessionActive) {
      return;
    }

    const content = input.trim();
    setInput("");
    setLoading(true);

    const result = await AiController.chat(content, null);

    if (result.success && result.messages.length > 0) {
      setMessages((prev) => [
        ...prev.filter((message) => message.id !== "welcome"),
        ...result.messages,
      ]);
      setIsProcessing(true);
    } else {
      setInput(content);
      error(result.error || t(AppLocales.Ai.SendMessageFailed));
    }

    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isListenSessionActive) {
      e.preventDefault();
      return;
    }

    if (
      (e.key === "Enter" && !e.shiftKey) ||
      ((e.ctrlKey || e.metaKey) && e.key === "Enter")
    ) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleClearHistory = async () => {
    setIsClearDialogOpen(false);
    const result = await AiController.clearHistory(null);

    if (result.success) {
      success(t(AppLocales.Ai.ClearHistory));
      setMessages([
        {
          id: "welcome",
          role: AI_CHAT_ROLES.ASSISTANT,
          content: greeting,
          created_at: getUtcNowIso(),
        },
      ]);
    } else {
      error(result.error || t(AppLocales.Ai.Errors.ClearHistory));
    }
  };

  const canListen = !isLoading && !isProcessing && !isListenSessionActive;

  const isOnlyWelcome = messages.length === 1 && messages[0].id === "welcome";

  return (
    <>
      <div className="fixed inset-x-0 top-16 bottom-0 z-10 flex flex-col bg-base-200">
        <div className="flex-1 flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 min-h-0 overflow-hidden">
          {/* Sleek Minimalist Top Header */}
          <div className="flex items-center justify-between py-3 border-b border-base-200/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <iconsLib.sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-base-content leading-tight">
                {t(AppLocales.Ai.Title)}
              </h1>
            </div>
          </div>
          <div>
            {messages.length > 1 && (
              <Button
                variant={ButtonVariants.FLAT}
                size={ButtonSizes.SM}
                onClick={() => setIsClearDialogOpen(true)}
                className="text-xs text-base-content/60 hover:text-error h-8 min-h-0 px-2.5"
              >
                <iconsLib.trash className="h-3.5 w-3.5 mr-1.5" />
                {t(AppLocales.Ai.ClearHistory)}
              </Button>
            )}
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 min-h-0 overflow-y-auto py-4 space-y-5">
          {isOnlyWelcome ? (
            <div className="h-full min-h-70 flex flex-col items-center justify-center text-center px-4">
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
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === AI_CHAT_ROLES.USER
                    ? "justify-end"
                    : "justify-start gap-3"
                }`}
              >
                {message.role !== AI_CHAT_ROLES.USER && (
                  <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-1">
                    <iconsLib.sparkles className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={
                    message.role === AI_CHAT_ROLES.USER
                      ? "max-w-[82%] rounded-2xl rounded-tr-sm px-4 py-3 bg-primary text-primary-content shadow-xs"
                      : "max-w-[85%] space-y-1.5"
                  }
                >
                  {message.role === AI_CHAT_ROLES.USER ? (
                    <>
                      <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap selection:bg-primary-focus">
                        {message.content}
                      </p>
                      <span className="text-[11px] opacity-70 mt-1.5 block text-right">
                        <DateTime
                          value={message.created_at}
                          format={DateTimeFormats.TIME}
                        />
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="rounded-2xl rounded-tl-sm px-4 py-3.5 border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md text-base-content">
                        <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                          {message.content}
                        </p>
                        {message.metadata?.status ===
                          AI_MESSAGE_STATUS.FAILED && (
                          <span className="text-xs text-error mt-2 block font-medium">
                            {t(AppLocales.Ai.Errors.GetResponse)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 px-1">
                        <span className="text-[11px] text-base-content/50">
                          <DateTime
                            value={message.created_at}
                            format={DateTimeFormats.TIME}
                          />
                        </span>
                        {renderTtsControl(message)}
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))
          )}

          {isProcessing && (
            <div className="flex justify-start gap-3">
              <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-1">
                <iconsLib.sparkles className="w-3.5 h-3.5 animate-pulse" />
              </div>
              <div className="rounded-2xl rounded-tl-sm px-4 py-3 border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md flex items-center gap-2 text-sm text-base-content/70">
                <span>{t(AppLocales.Ai.Thinking)}</span>
                <span className="loading loading-dots loading-xs" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Docked Bottom Input Box */}
        <div className="pt-2 pb-4 bg-transparent shrink-0">
          <div className="relative rounded-2xl border border-glass-border bg-glass-card shadow-glass-card backdrop-blur-md focus-within:border-glass-border-hover focus-within:shadow-glass-card transition-all p-3">
            <TextArea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isProcessing
                  ? t(AppLocales.Ai.Processing)
                  : t(AppLocales.Ai.TypeMessage)
              }
              rows={Math.min(5, Math.max(2, input.split("\n").length))}
              className="w-full resize-none border-0 bg-transparent text-sm sm:text-base text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-0 px-1 py-1"
              disabled={isLoading || isProcessing}
              readOnly={isListenSessionActive}
              maxLength={AI_LIMITS.MAX_INPUT_CHARS}
            />

            {isListenSessionActive && (
              <div
                className="my-2 flex h-5 items-end justify-center gap-1"
                aria-hidden
              >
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
            )}

            <div className="flex items-center justify-between pt-2 border-t border-glass-border/40 mt-1">
              <div className="flex items-center gap-1.5">
                {isListenSessionActive ? (
                  <>
                    <Button
                      variant={ButtonVariants.SECONDARY}
                      size={ButtonSizes.SM}
                      onClick={() => void handleStopListening()}
                      aria-label={t(AppLocales.Ai.Listen)}
                      title={t(AppLocales.Ai.Listen)}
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
                )}

                {input.length > AI_LIMITS.CHUNK_SIZE_CHARS && (
                  <span className="text-xs font-medium text-primary ml-2">
                    {t(AppLocales.Ai.ChunkMessages, {
                      count: Math.ceil(
                        input.length / AI_LIMITS.CHUNK_SIZE_CHARS,
                      ),
                    })}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-[11px] text-base-content/40">
                  {input.length.toLocaleString()} /{" "}
                  {AI_LIMITS.MAX_INPUT_CHARS.toLocaleString()}
                </span>

                <Button
                  variant={ButtonVariants.PRIMARY}
                  size={ButtonSizes.SM}
                  onClick={() => void handleSend()}
                  isLoading={isLoading}
                  disabled={
                    isLoading ||
                    isProcessing ||
                    isListenSessionActive ||
                    !input.trim()
                  }
                  className="h-8 px-4 min-h-0 rounded-xl"
                >
                  {t(AppLocales.Ai.Send)}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

      <ConfirmDialog
        isOpen={isClearDialogOpen}
        onClose={() => setIsClearDialogOpen(false)}
        onConfirm={handleClearHistory}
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
