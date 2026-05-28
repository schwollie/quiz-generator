import type { QuizTone, QuizType } from "@prisma/client";
import type { GeminiQuizResponse } from "@/lib/gemini/schema";
import type { CreateQuizInput, QuizDefinition, StoredQuestion } from "@/lib/quiz/types";

export function parseGeminiQuizResponse(
  payload: unknown,
  input: CreateQuizInput,
): QuizDefinition {
  assertObject(payload, "Gemini response");

  const quizType = readQuizType(payload.quizType, input.quizType);
  const title = readString(payload.title, "title");
  const description = readString(payload.description, "description");
  const questionsRaw = readArray(payload.questions, "questions");
  const questions = questionsRaw.map((entry, index) =>
    normalizeQuestion(entry, index, quizType, input.questionCount),
  );

  if (questions.length !== input.questionCount) {
    throw new Error(
      `Gemini returned ${questions.length} questions, expected ${input.questionCount}.`,
    );
  }

  const outcomeCategories =
    quizType === "personality"
      ? normalizeCategories(payload.outcomeCategories)
      : [];
  const triviaTiers = quizType === "trivia" ? normalizeTriviaTiers(payload.triviaTiers, questions.length) : [];

  if (quizType === "personality" && outcomeCategories.length < 2) {
    throw new Error("Personality quiz requires at least 2 outcome categories.");
  }

  if (quizType === "trivia" && triviaTiers.length === 0) {
    throw new Error("Trivia quiz requires at least one trivia tier.");
  }

  return {
    title,
    description,
    topic: input.topic,
    quizType,
    tone: normalizeTone(payload.tone, input.tone),
    customTone: input.tone === "custom" ? input.customTone : null,
    visibility: input.visibility,
    questionCount: questions.length,
    questions,
    outcomeCategories,
    triviaTiers,
    definitionVersion: 1,
  };
}

function normalizeQuestion(
  value: unknown,
  index: number,
  quizType: QuizType,
  totalQuestions: number,
): StoredQuestion {
  assertObject(value, `question[${index}]`);
  const questionType = readQuestionType(value.type);
  const key = normalizeKey(readString(value.id, `question[${index}].id`), `q${index + 1}`);
  const prompt = readString(value.prompt, `question[${index}].prompt`);

  const optionsRaw = readArray(value.options, `question[${index}].options`);
  const options = optionsRaw.map((entry, optionIndex) => {
    assertObject(entry, `question[${index}].options[${optionIndex}]`);
    const optionKey = normalizeKey(
      readString(entry.id, `question[${index}].options[${optionIndex}].id`),
      `o${optionIndex + 1}`,
    );
    const option = {
      key: optionKey,
      label: readString(entry.label, `question[${index}].options[${optionIndex}].label`),
      order: optionIndex,
      weights: normalizeOptionWeights(entry),
      isCorrect: entry.isCorrect === true,
    };
    return option;
  });

  if (options.length < 2) {
    throw new Error(`question[${index}] must contain at least 2 options.`);
  }

  if (quizType === "personality") {
    const hasWeight = options.some((option) => option.weights && Object.keys(option.weights).length > 0);
    if (!hasWeight) {
      throw new Error(`question[${index}] must include personality weights.`);
    }
  }

  if (quizType === "trivia" && questionType !== "multi_select") {
    const correctCount = options.filter((option) => option.isCorrect).length;
    if (correctCount !== 1) {
      throw new Error(`question[${index}] must have exactly 1 correct option.`);
    }
  }

  const config = {
    scaleMin: readOptionalNumber(value.scaleMin),
    scaleMax: readOptionalNumber(value.scaleMax),
    scaleLabels: normalizeScaleLabels(value.scaleLabels),
  };

  const finalConfig =
    questionType === "scale" || questionType === "slider"
      ? ensureScaleConfig(config, index, totalQuestions)
      : {};

  return {
    key,
    order: index,
    type: questionType,
    prompt,
    config: finalConfig,
    options,
  };
}

function normalizeCategories(value: unknown): QuizDefinition["outcomeCategories"] {
  const categories = readArray(value, "outcomeCategories");
  return categories.map((entry, index) => {
    assertObject(entry, `outcomeCategories[${index}]`);
    return {
      key: normalizeKey(readString(entry.id, `outcomeCategories[${index}].id`), `c${index + 1}`),
      order: index,
      label: readString(entry.label, `outcomeCategories[${index}].label`),
      emoji: readString(entry.emoji, `outcomeCategories[${index}].emoji`),
      iconName: readString(entry.iconName, `outcomeCategories[${index}].iconName`),
      shortDescription: readString(
        entry.shortDescription,
        `outcomeCategories[${index}].shortDescription`,
      ),
      longDescription: readString(
        entry.longDescriptionTemplate,
        `outcomeCategories[${index}].longDescriptionTemplate`,
      ),
    };
  });
}

function normalizeTriviaTiers(
  value: unknown,
  questionCount: number,
): QuizDefinition["triviaTiers"] {
  const tiers = Array.isArray(value)
    ? value.map((entry, index) => {
        assertObject(entry, `triviaTiers[${index}]`);
        return {
          order: index,
          minScore: Math.max(0, Math.floor(readNumber(entry.minScore, `triviaTiers[${index}].minScore`))),
          maxScore: Math.max(0, Math.floor(readNumber(entry.maxScore, `triviaTiers[${index}].maxScore`))),
          label: readString(entry.label, `triviaTiers[${index}].label`),
          description: readString(entry.description, `triviaTiers[${index}].description`),
        };
      })
    : [];

  const normalized = tiers
    .filter((tier) => tier.maxScore >= tier.minScore)
    .sort((a, b) => a.minScore - b.minScore)
    .map((tier, index) => ({ ...tier, order: index }));

  if (normalized.length > 0) {
    return normalized;
  }

  // Safe default if model omits tiers.
  const midpoint = Math.max(1, Math.floor(questionCount / 2));
  return [
    {
      order: 0,
      minScore: 0,
      maxScore: midpoint - 1,
      label: "Warm-up mode",
      description: "You are getting started. A rematch will be glorious.",
    },
    {
      order: 1,
      minScore: midpoint,
      maxScore: questionCount,
      label: "Certified quiz menace",
      description: "You crushed it and left no trivia crumbs behind.",
    },
  ];
}

function normalizeOptionWeights(entry: Record<string, unknown>): Record<string, number> | undefined {
  if (Array.isArray(entry.weightEntries)) {
    const fromEntries = entry.weightEntries
      .filter((item) => item && typeof item === "object" && !Array.isArray(item))
      .map((item) => {
        const record = item as Record<string, unknown>;
        const categoryId = record.categoryId;
        const value = record.value;
        if (typeof categoryId !== "string" || typeof value !== "number") {
          return null;
        }
        return [normalizeKey(categoryId, categoryId), clampUnit(value)] as const;
      })
      .filter((pair): pair is readonly [string, number] => pair !== null);

    if (fromEntries.length > 0) {
      return Object.fromEntries(fromEntries);
    }
  }

  return normalizeWeightsMap(entry.weights);
}

function normalizeWeightsMap(value: unknown): Record<string, number> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, candidate]) => typeof candidate === "number")
    .map(([key, numberValue]) => [normalizeKey(key, key), clampUnit(numberValue as number)] as const);

  if (entries.length === 0) {
    return undefined;
  }
  return Object.fromEntries(entries);
}

function normalizeScaleLabels(value: unknown): { min: string; max: string } | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.min !== "string" || typeof record.max !== "string") {
    return undefined;
  }
  return { min: record.min, max: record.max };
}

function ensureScaleConfig(
  config: { scaleMin?: number; scaleMax?: number; scaleLabels?: { min: string; max: string } },
  questionIndex: number,
  totalQuestions: number,
) {
  const scaleMin = config.scaleMin ?? 1;
  const scaleMax = config.scaleMax ?? 10;
  if (scaleMax <= scaleMin) {
    throw new Error(`question[${questionIndex}] has invalid scale bounds.`);
  }
  return {
    scaleMin,
    scaleMax,
    scaleLabels: config.scaleLabels ?? {
      min: "Not at all",
      max: "Absolutely",
    },
    // Exposed for predictable serialization shape.
    totalQuestionsHint: totalQuestions,
  };
}

function normalizeTone(rawTone: unknown, fallback: QuizTone): QuizTone {
  if (rawTone === "earnest" || rawTone === "funny" || rawTone === "custom") {
    return rawTone;
  }
  return fallback;
}

function normalizeKey(raw: string, fallback: string): string {
  const compact = raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return compact || fallback;
}

function readQuizType(raw: unknown, fallback: QuizType): QuizType {
  if (raw === "personality" || raw === "trivia") {
    return raw;
  }
  return fallback;
}

function readQuestionType(raw: unknown): StoredQuestion["type"] {
  if (
    raw === "mcq" ||
    raw === "yes_no" ||
    raw === "scale" ||
    raw === "slider" ||
    raw === "multi_select"
  ) {
    return raw;
  }
  throw new Error(`Unsupported question type: ${String(raw)}`);
}

function readString(raw: unknown, path: string): string {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    throw new Error(`${path} must be a non-empty string.`);
  }
  return raw.trim();
}

function readNumber(raw: unknown, path: string): number {
  if (typeof raw !== "number" || Number.isNaN(raw)) {
    throw new Error(`${path} must be a number.`);
  }
  return raw;
}

function readOptionalNumber(raw: unknown): number | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  if (typeof raw === "number" && !Number.isNaN(raw)) {
    return raw;
  }
  return undefined;
}

function readArray(raw: unknown, path: string): unknown[] {
  if (!Array.isArray(raw)) {
    throw new Error(`${path} must be an array.`);
  }
  return raw;
}

function assertObject(value: unknown, path: string): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${path} must be an object.`);
  }
}

function clampUnit(value: number): number {
  if (value < 0) {
    return 0;
  }
  if (value > 1) {
    return 1;
  }
  return value;
}

export function extractGeminiTextPayload(responseBody: unknown): unknown {
  assertObject(responseBody, "Gemini API response");
  const candidates = readArray(responseBody.candidates, "candidates");
  const firstCandidate = candidates[0];
  assertObject(firstCandidate, "candidates[0]");
  assertObject(firstCandidate.content, "candidates[0].content");
  const parts = readArray(firstCandidate.content.parts, "candidates[0].content.parts");
  const textPart = parts.find(
    (part) => part && typeof part === "object" && !Array.isArray(part) && "text" in part,
  );

  if (!textPart || typeof (textPart as { text?: unknown }).text !== "string") {
    throw new Error("Gemini response did not include text JSON.");
  }

  return JSON.parse((textPart as { text: string }).text) as GeminiQuizResponse;
}
