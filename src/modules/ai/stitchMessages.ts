import type { IAsset } from "../../models/asset.model";
import type { IMessage } from "./types";

/**
 * Stitches consecutive chat messages sharing the same metadata.split_id
 * into a single visual message bubble sorted by chunk_index.
 */
export function stitchMessages(messages: IMessage[]): IMessage[] {
  if (messages.length <= 1) return messages;

  const result: IMessage[] = [];
  let index = 0;

  while (index < messages.length) {
    const first = messages[index];
    const splitId = first.metadata?.split_id;

    if (!splitId) {
      result.push(first);
      index += 1;
      continue;
    }

    const group: IMessage[] = [first];
    let next = index + 1;
    while (
      next < messages.length &&
      messages[next].metadata?.split_id === splitId &&
      messages[next].role === first.role
    ) {
      group.push(messages[next]);
      next += 1;
    }

    if (group.length === 1) {
      result.push(first);
      index = next;
      continue;
    }

    group.sort(
      (a, b) => (a.metadata?.chunk_index ?? 0) - (b.metadata?.chunk_index ?? 0),
    );

    const seenAssets = new Set<string>();
    const mergedAssets: IAsset[] = [];
    for (const part of group) {
      for (const asset of part.assets ?? []) {
        if (!seenAssets.has(asset.id)) {
          seenAssets.add(asset.id);
          mergedAssets.push(asset);
        }
      }
    }

    const primary = group[0];
    const last = group[group.length - 1];
    result.push({
      ...primary,
      content: group.map((part) => part.content).join("\n"),
      assets: mergedAssets.length > 0 ? mergedAssets : primary.assets,
      metadata: {
        ...primary.metadata,
        status: last.metadata?.status ?? primary.metadata?.status,
        tts_status: primary.metadata?.tts_status ?? last.metadata?.tts_status,
        error: last.metadata?.error ?? primary.metadata?.error,
      },
    });
    index = next;
  }

  return result;
}
