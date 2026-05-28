export type GeminiRetryClass = "retryable" | "fatal";

export function classifyGeminiHttpError(status: number): GeminiRetryClass {
  if (status === 401 || status === 403) {
    return "fatal";
  }
  if (status === 429 || status === 404 || status === 400 || status >= 500) {
    return "retryable";
  }
  return "fatal";
}

export function toUserSafeGeminiError(status: number): string {
  if (status === 429) {
    return "Quiz generation is busy right now. Try again in a few minutes.";
  }
  if (status >= 500) {
    return "Quiz generation is temporarily unavailable. Try again soon.";
  }
  if (status === 401 || status === 403) {
    return "Quiz generation is not configured correctly on this server.";
  }
  return "Quiz generation failed. Please adjust your input and retry.";
}
