import { describe, it, expect, vi, beforeEach } from "vitest";
import AppRoutes from "../AppRoutes";
import { api } from "./api.service";
import { directUploadAsset } from "./directUpload.service";

vi.mock("./api.service", () => ({
  api: {
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("directUploadAsset", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns unsupported when server responds with HTTP 501", async () => {
    const file = new File(["hello"], "note.txt", { type: "text/plain" });
    vi.mocked(api.post).mockResolvedValue({
      data: { status: { code: 501, success: false, message: "Unsupported" }, data: null },
      error: "Unsupported",
      status: 501,
    } as never);

    const outcome = await directUploadAsset(file, { type: "general" });
    expect(outcome.unsupported).toBe(true);
    expect(api.post).toHaveBeenCalledWith(
      AppRoutes.server.protected.UPLOAD_ASSET_INIT,
      expect.objectContaining({ filename: "note.txt", size_bytes: 5 }),
    );
  });

  it("uploads multipart chunks to presigned URLs and calls complete", async () => {
    const file = new File([new Uint8Array(25)], "meeting.m4a", {
      type: "audio/mp4",
    });

    vi.mocked(api.post)
      .mockResolvedValueOnce({
        status: 201,
        data: {
          status: { code: 201, success: true, message: "Initialized" },
          data: {
            asset: { id: "asset-web-1" },
            upload: {
              strategy: "multipart",
              upload_id: "mpu-web",
              storage_key: "admin/general_meeting.m4a",
              part_size: 10,
              total_parts: 3,
              parts: [{ part_number: 1, url: "https://s3.example.com/p1" }],
              expires_at: "2026-12-16T12:00:00Z",
            },
          },
        },
      } as never)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: { code: 200, success: true, message: "Signed" },
          data: {
            parts: [
              { part_number: 2, url: "https://s3.example.com/p2" },
              { part_number: 3, url: "https://s3.example.com/p3" },
            ],
          },
        },
      } as never)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: { code: 200, success: true, message: "Completed" },
          data: { id: "asset-web-1", type: "asset", attributes: { size_bytes: 25 } },
        },
      } as never);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = String(input);
        const partNo = url.split("/p").pop();
        return new Response(null, {
          status: 200,
          headers: { etag: `"etag-${partNo}"` },
        });
      });

    const outcome = await directUploadAsset(file, { admin: true });

    expect(outcome.unsupported).toBe(false);
    expect(outcome.response?.data?.status.code).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(api.post).toHaveBeenLastCalledWith(
      AppRoutes.withId(
        AppRoutes.server.protected.admin.ASSET_UPLOAD_COMPLETE,
        "asset-web-1",
      ),
      {
        parts: [
          { part_number: 1, etag: '"etag-1"' },
          { part_number: 2, etag: '"etag-2"' },
          { part_number: 3, etag: '"etag-3"' },
        ],
      },
    );

    fetchSpy.mockRestore();
  });

  it("aborts and falls back transparently on CORS failure for files <= 95 MB", async () => {
    const file = new File(["small"], "avatar.png", { type: "image/png" });

    vi.mocked(api.post).mockResolvedValueOnce({
      status: 201,
      data: {
        status: { code: 201, success: true, message: "Initialized" },
        data: {
          asset: { id: "asset-cors-1" },
          upload: {
            strategy: "single",
            upload_id: null,
            storage_key: "user/1/avatar.png",
            content_type: "image/png",
            part_size: 5,
            total_parts: 1,
            parts: [{ part_number: 1, url: "https://s3.example.com/put-1" }],
            expires_at: "2026-12-16T12:00:00Z",
          },
        },
      },
    } as never);
    vi.mocked(api.delete).mockResolvedValueOnce({ data: { status: { code: 200, success: true } } } as never);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new TypeError("Failed to fetch"));

    const outcome = await directUploadAsset(file, { type: "avatar" });

    expect(outcome.unsupported).toBe(true);
    expect(api.delete).toHaveBeenCalledWith(
      AppRoutes.withId(
        AppRoutes.server.protected.UPLOAD_ASSET_ABORT,
        "asset-cors-1",
      ),
    );
    fetchSpy.mockRestore();
  });
});
