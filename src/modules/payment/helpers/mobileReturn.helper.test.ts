import { describe, expect, it } from "vitest";
import {
  buildMobileReturnDeepLink,
  parseMobileReturnParams,
} from "./mobileReturn.helper";

describe("mobileReturn.helper", () => {
  describe("parseMobileReturnParams", () => {
    it("parses success status and valid session_id", () => {
      const params = new URLSearchParams(
        "status=success&session_id=cs_test_a1B2_c3-D4",
      );

      expect(parseMobileReturnParams(params)).toEqual({
        status: "success",
        sessionId: "cs_test_a1B2_c3-D4",
      });
    });

    it("defaults unknown or missing status to cancel and drops session_id", () => {
      const params = new URLSearchParams("status=unknown&session_id=cs_123");

      expect(parseMobileReturnParams(params)).toEqual({
        status: "cancel",
        sessionId: null,
      });
    });

    it("rejects malformed or oversized session_id values", () => {
      const invalidChars = new URLSearchParams(
        "status=success&session_id=cs_123%3Cscript%3E",
      );
      const tooLong = new URLSearchParams(
        `status=success&session_id=${"a".repeat(201)}`,
      );

      expect(parseMobileReturnParams(invalidChars)).toEqual({
        status: "success",
        sessionId: null,
      });
      expect(parseMobileReturnParams(tooLong)).toEqual({
        status: "success",
        sessionId: null,
      });
    });
  });

  describe("buildMobileReturnDeepLink", () => {
    it("builds deep link with status and session_id on success", () => {
      expect(
        buildMobileReturnDeepLink({
          scheme: "rexone",
          status: "success",
          sessionId: "cs_test_123",
        }),
      ).toBe("rexone://payment?status=success&session_id=cs_test_123");
    });

    it("builds deep link without session_id on cancel", () => {
      expect(
        buildMobileReturnDeepLink({
          scheme: "rexone",
          status: "cancel",
          sessionId: "cs_ignored",
        }),
      ).toBe("rexone://payment?status=cancel");
    });

    it("throws on invalid scheme", () => {
      expect(() =>
        buildMobileReturnDeepLink({
          scheme: "javascript:",
          status: "cancel",
          sessionId: null,
        }),
      ).toThrow();
    });
  });
});
