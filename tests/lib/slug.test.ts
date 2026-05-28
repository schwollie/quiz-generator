import { describe, expect, it, vi } from "vitest";
import { generateQuizSlug, generateUniqueQuizSlug } from "@/lib/quiz/slug";

describe("slug helpers", () => {
  it("generates short lowercase slugs", () => {
    const slug = generateQuizSlug();
    expect(slug).toMatch(/^[a-z0-9]{8}$/);
  });

  it("retries collisions and eventually succeeds", async () => {
    const exists = vi
      .fn<(_: string) => Promise<boolean>>()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const slug = await generateUniqueQuizSlug(exists);
    expect(slug).toHaveLength(8);
    expect(exists).toHaveBeenCalledTimes(2);
  });
});
