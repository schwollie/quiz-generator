import { createId } from "@paralleldrive/cuid2";

const MAX_ATTEMPTS = 5;
const SLUG_LENGTH = 8;

export function generateQuizSlug(): string {
  return createId().replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, SLUG_LENGTH);
}

export async function generateUniqueQuizSlug(
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const slug = generateQuizSlug();
    // Rare collision handling keeps slug URLs short and human-shareable.
    if (!(await exists(slug))) {
      return slug;
    }
  }

  throw new Error("Unable to generate a unique quiz slug.");
}
