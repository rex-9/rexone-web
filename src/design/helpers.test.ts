import { describe, expect, it } from "vitest";
import { cn } from "./helpers";

describe("cn", () => {
  it("preserves text color classes alongside custom typography tokens", () => {
    expect(cn("text-primary font-bold", "px-3 py-1 text-body-s")).toBe(
      "text-primary font-bold px-3 py-1 text-body-s",
    );
    expect(cn("text-base-content/80", "text-caption")).toBe(
      "text-base-content/80 text-caption",
    );
  });

  it("resolves conflicting custom and built-in typography size tokens", () => {
    expect(cn("text-body-m", "text-body-s")).toBe("text-body-s");
    expect(cn("text-sm", "text-body-l")).toBe("text-body-l");
    expect(cn("text-primary", "text-error", "text-body-s")).toBe(
      "text-error text-body-s",
    );
  });

  it("resolves conflicting custom and built-in shadow tokens", () => {
    expect(cn("shadow-glass-card", "shadow-none")).toBe("shadow-none");
    expect(cn("shadow-glass-card", "shadow-neon-lg")).toBe("shadow-neon-lg");
  });
});
