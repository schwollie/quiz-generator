import { describe, expect, it } from "vitest";
import { classifyGeminiHttpError, toUserSafeGeminiError } from "@/lib/gemini/limits";

describe("gemini limits", () => {
  it("classifies retryable statuses", () => {
    expect(classifyGeminiHttpError(429)).toBe("retryable");
    expect(classifyGeminiHttpError(503)).toBe("retryable");
    expect(classifyGeminiHttpError(400)).toBe("retryable");
    expect(classifyGeminiHttpError(404)).toBe("retryable");
    expect(classifyGeminiHttpError(401)).toBe("fatal");
    expect(classifyGeminiHttpError(403)).toBe("fatal");
  });

  it("maps quota errors to readable message", () => {
    expect(toUserSafeGeminiError(429)).toContain("busy");
  });
});
