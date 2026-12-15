export interface IAiRoomContext {
  isViewingAiChat?: boolean;
  activeRoomId?: string | null;
}

let activeAiRoomContext: IAiRoomContext = {
  isViewingAiChat: false,
  activeRoomId: null,
};

export function setActiveAiRoomContext(next: IAiRoomContext): void {
  activeAiRoomContext = { ...next };
}

export function getActiveAiRoomContext(): IAiRoomContext {
  return activeAiRoomContext;
}
