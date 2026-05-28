import { buildQuizPrompt } from "@/lib/gemini/prompt";
import { extractGeminiTextPayload, parseGeminiQuizResponse } from "@/lib/gemini/parser";
import { classifyGeminiHttpError, toUserSafeGeminiError } from "@/lib/gemini/limits";
import { getGeminiModelChain } from "@/lib/gemini/models";
import { quizResponseSchema } from "@/lib/gemini/schema";
import type { CreateQuizInput, QuizDefinition } from "@/lib/quiz/types";

let cooldownUntilMs = 0;
const COOLDOWN_MS = 20_000;

type ModelAttemptError = {
  message: string;
  retryable: boolean;
  status?: number;
};

export async function generateQuizWithGemini(input: CreateQuizInput): Promise<QuizDefinition> {
  if (Date.now() < cooldownUntilMs) {
    throw new Error("Quiz creation is temporarily cooling down after Gemini rate limits. Try again shortly.");
  }

  const prompt = buildQuizPrompt(input);
  const models = getGeminiModelChain();

  const failures: string[] = [];
  for (const model of models) {
    const result = await tryModel(model, prompt, input);
    if ("definition" in result) {
      return result.definition;
    }
    failures.push(`${model}${result.error.status ? ` [${result.error.status}]` : ""}: ${result.error.message}`);
    if (!result.error.retryable) {
      break;
    }
    console.warn("[gemini] trying_fallback_model", {
      failedModel: model,
      status: result.error.status,
    });
  }

  console.error("[gemini] generation_failed", {
    models,
    failures,
    input: summarizeInput(input),
  });
  throw new Error(failures.join(" | "));
}

async function tryModel(
  model: string,
  prompt: string,
  input: CreateQuizInput,
): Promise<{ definition: QuizDefinition } | { error: ModelAttemptError }> {
  const endpoint = buildEndpoint(model);
  const body = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: quizResponseSchema,
      temperature: 0.8,
    },
  };

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return {
      error: {
        message: "Network error while reaching Gemini.",
        retryable: true,
      },
    };
  }

  if (!response.ok) {
    const responseText = await response.text();
    const apiError = extractApiErrorMessage(responseText);
    logModelHttpError({
      model,
      status: response.status,
      retryable: classifyGeminiHttpError(response.status) === "retryable",
      apiError,
      input,
      responseSnippet: responseText.slice(0, 500),
    });
    if (response.status === 429) {
      cooldownUntilMs = Date.now() + COOLDOWN_MS;
    }
    return {
      error: {
        message: shortenMessage(`${toUserSafeGeminiError(response.status)} ${apiError ? `(${apiError})` : ""}`),
        retryable: classifyGeminiHttpError(response.status) === "retryable",
        status: response.status,
      },
    };
  }

  const responseJson = (await response.json()) as unknown;
  try {
    const structuredPayload = extractGeminiTextPayload(responseJson);
    const definition = parseGeminiQuizResponse(structuredPayload, input);
    return { definition };
  } catch (error) {
    console.error("[gemini] invalid_response_format", {
      model,
      input: summarizeInput(input),
      reason: error instanceof Error ? error.message : String(error),
    });
    return {
      error: {
        message:
          error instanceof Error
            ? shortenMessage(`Error 422: Invalid Gemini response format (${error.message})`)
            : "Invalid Gemini response format.",
        retryable: true,
        status: 422,
      },
    };
  }
}

function buildEndpoint(model: string): string {
  const baseUrl = process.env.GEMINI_API_BASE_URL;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!baseUrl) {
    throw new Error("GEMINI_API_BASE_URL is required.");
  }
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is required.");
  }
  return `${baseUrl}/models/${model}:generateContent?key=${apiKey}`;
}

function extractApiErrorMessage(responseText: string): string | null {
  try {
    const parsed = JSON.parse(responseText) as {
      error?: { message?: string };
    };
    const message = parsed.error?.message;
    if (typeof message === "string" && message.trim().length > 0) {
      return message.trim();
    }
    return null;
  } catch {
    return null;
  }
}

function summarizeInput(input: CreateQuizInput) {
  return {
    topic: input.topic.slice(0, 120),
    tone: input.tone,
    customTone: input.customTone?.slice(0, 120) ?? null,
    questionCount: input.questionCount,
    quizType: input.quizType,
    visibility: input.visibility,
    hasOutcomeHint: Boolean(input.outcomeHint),
  };
}

function logModelHttpError(args: {
  model: string;
  status: number;
  retryable: boolean;
  apiError: string | null;
  responseSnippet: string;
  input: CreateQuizInput;
}) {
  console.error("[gemini] model_http_error", {
    model: args.model,
    status: args.status,
    retryable: args.retryable,
    apiError: args.apiError,
    input: summarizeInput(args.input),
    responseSnippet: args.responseSnippet,
  });
}

function shortenMessage(message: string): string {
  if (message.length <= 220) {
    return message;
  }
  return `${message.slice(0, 217)}...`;
}
