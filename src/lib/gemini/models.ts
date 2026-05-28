/** Text models with non-zero free-tier quota, best quality first then high RPD fallbacks. */
export const DEFAULT_GEMINI_MODEL_CHAIN = [
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
] as const;

export function getGeminiModelChain(): string[] {
  const models = [
    process.env.GEMINI_MODEL,
    process.env.GEMINI_MODEL_FALLBACK,
    process.env.GEMINI_MODEL_FALLBACK_2,
    process.env.GEMINI_MODEL_FALLBACK_3,
    process.env.GEMINI_MODEL_FALLBACK_4,
  ].filter((value): value is string => Boolean(value && value.trim()));

  if (models.length < 5) {
    throw new Error(
      "GEMINI_MODEL and GEMINI_MODEL_FALLBACK through GEMINI_MODEL_FALLBACK_4 are required.",
    );
  }

  return models;
}
