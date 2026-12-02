import type { IAsset } from "../../models/asset.model";
import type { TAiChatRole, TAiMessageStatus } from "./constants";
import type { IJsonApiResource } from "../../models";

export interface IChatRequest {
  message: string;
  room_id?: string;
  profile_key?: string;
}

export interface IChatMeta {
  room_id?: string;
  status?: TAiMessageStatus;
  operation_id?: string;
  operation_type?: string;
  link?: string;
  job_id?: string;
  messages?: IJsonApiResource<IMessage>[];
}

export interface IChatResult {
  success: boolean;
  messages: IMessage[];
  roomId?: string;
  notice?: string;
  error?: string;
}

export interface IChatMessageMetadata {
  status?: TAiMessageStatus;
  tts_status?: string;
  tts_error?: string;
  system_prompt?: string;
  temperature?: number;
  max_tokens?: number;
  error?: string | null;
  assistant_message_id?: string;
  usage?: Record<string, unknown>;
  model?: string;
  split_id?: string;
  chunk_index?: number;
  total_chunks?: number;
}

export interface IMessage {
  id: string;
  role: TAiChatRole;
  content: string;
  room_id?: string;
  assets?: IAsset[];
  metadata?: IChatMessageMetadata;
  created_at: string;
}

export interface IChatRoomMetadata {
  topic?: string;
  context_summary?: string;
}

export interface IRoom {
  id: string;
  title: string;
  metadata?: IChatRoomMetadata | null;
  message_count: number;
  last_message: string | null;
  created_at: string;
  updated_at: string;
  processing: boolean;
}

const AUDIO_ASSET_TYPE = "audio";

function findMessageAudioAsset(message: IMessage): IAsset | undefined {
  return message.assets?.find(
    (item) => item.format === AUDIO_ASSET_TYPE && item.url.trim() !== "",
  );
}

export function getMessageAudioUrl(message: IMessage): string | null {
  return findMessageAudioAsset(message)?.url ?? null;
}

export function messageHasAudio(message: IMessage): boolean {
  return Boolean(findMessageAudioAsset(message));
}
