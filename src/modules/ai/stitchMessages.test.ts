import { describe, expect, it } from "vitest";
import { AI_CHAT_ROLES, AI_MESSAGE_STATUS } from "./constants";
import { stitchMessages } from "./stitchMessages";
import type { IMessage } from "./types";

const makeMsg = (overrides: Partial<IMessage>): IMessage => ({
  id: "m1",
  role: AI_CHAT_ROLES.ASSISTANT,
  content: "hello",
  created_at: "2026-12-26T00:00:00Z",
  ...overrides,
});

describe("stitchMessages", () => {
  it("keeps messages without split_id untouched", () => {
    const msgs = [
      makeMsg({ id: "u1", role: AI_CHAT_ROLES.USER, content: "Hi" }),
      makeMsg({ id: "a1", content: "Hello" }),
    ];
    expect(stitchMessages(msgs)).toEqual(msgs);
  });

  it("merges consecutive chunks sharing split_id in chunk_index order", () => {
    const msgs = [
      makeMsg({
        id: "m2",
        content: "Second part",
        metadata: {
          split_id: "s1",
          chunk_index: 1,
          status: AI_MESSAGE_STATUS.COMPLETED,
        },
        assets: [
          {
            id: "asset-2",
            name: "doc.pdf",
            url: "https://example.com/doc.pdf",
            type: "document",
            format: "pdf",
          } as IMessage["assets"] extends (infer T)[] | undefined ? T : never,
        ],
      }),
      makeMsg({
        id: "m1",
        content: "First part",
        metadata: {
          split_id: "s1",
          chunk_index: 0,
          status: AI_MESSAGE_STATUS.COMPLETED,
        },
        assets: [
          {
            id: "asset-1",
            name: "img.png",
            url: "https://example.com/img.png",
            type: "image",
            format: "png",
          } as IMessage["assets"] extends (infer T)[] | undefined ? T : never,
        ],
      }),
    ];

    const stitched = stitchMessages(msgs);
    expect(stitched).toHaveLength(1);
    expect(stitched[0].id).toBe("m1");
    expect(stitched[0].content).toBe("First part\nSecond part");
    expect(stitched[0].assets?.map((a) => a.id)).toEqual(["asset-1", "asset-2"]);
  });

  it("does not merge different roles even with the same split_id", () => {
    const msgs = [
      makeMsg({
        id: "u1",
        role: AI_CHAT_ROLES.USER,
        content: "Question",
        metadata: { split_id: "s1", chunk_index: 0 },
      }),
      makeMsg({
        id: "a1",
        role: AI_CHAT_ROLES.ASSISTANT,
        content: "Answer",
        metadata: { split_id: "s1", chunk_index: 1 },
      }),
    ];

    expect(stitchMessages(msgs)).toHaveLength(2);
  });
});
