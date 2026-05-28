"use server";

import { Prisma, QuizVisibility } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { computeQuizResult } from "@/lib/quiz/scoring";
import type {
  ComputedQuizResult,
  PublicQuizListItem,
  QuizDefinition,
  UserAnswer,
} from "@/lib/quiz/types";

export async function getQuizDefinitionBySlug(slug: string): Promise<QuizDefinition | null> {
  const quiz = await prisma.quiz.findUnique({
    where: { slug },
    include: {
      questions: {
        include: {
          options: {
            orderBy: { order: "asc" },
          },
        },
        orderBy: { order: "asc" },
      },
      categories: {
        orderBy: { order: "asc" },
      },
      triviaTiers: {
        orderBy: { order: "asc" },
      },
    },
  });

  if (!quiz) {
    return null;
  }

  return {
    title: quiz.title,
    description: quiz.description,
    topic: quiz.topic,
    quizType: quiz.quizType,
    tone: quiz.tone,
    customTone: quiz.customTone,
    visibility: quiz.visibility,
    questionCount: quiz.questionCount,
    definitionVersion: quiz.definitionVersion,
    questions: quiz.questions.map((question) => ({
      key: question.key,
      order: question.order,
      type: question.type,
      prompt: question.prompt,
      config: asQuestionConfig(question.config),
      options: question.options.map((option) => ({
        key: option.key,
        label: option.label,
        order: option.order,
        weights: asWeightMap(option.weights),
        isCorrect: option.isCorrect ?? undefined,
      })),
    })),
    outcomeCategories: quiz.categories.map((category) => ({
      key: category.key,
      order: category.order,
      label: category.label,
      emoji: category.emoji,
      iconName: category.iconName,
      shortDescription: category.shortDescription,
      longDescription: category.longDescription,
    })),
    triviaTiers: quiz.triviaTiers.map((tier) => ({
      order: tier.order,
      minScore: tier.minScore,
      maxScore: tier.maxScore,
      label: tier.label,
      description: tier.description,
    })),
  };
}

export async function listPublicQuizzes(limit = 30): Promise<PublicQuizListItem[]> {
  const quizzes = await prisma.quiz.findMany({
    where: { visibility: QuizVisibility.public },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      slug: true,
      title: true,
      description: true,
      questionCount: true,
      createdAt: true,
      quizType: true,
    },
  });
  return quizzes;
}

export async function submitAttemptAction(
  quizSlug: string,
  nickname: string,
  answers: UserAnswer[],
): Promise<
  { ok: true; result: ComputedQuizResult; attemptId: string } | { ok: false; error: string }
> {
  try {
    const quiz = await getQuizDefinitionBySlug(quizSlug);
    if (!quiz) {
      return { ok: false, error: "Quiz not found." };
    }

    const result = computeQuizResult(quiz, answers);

    const attempt = await prisma.quizAttempt.create({
      data: {
        quiz: { connect: { slug: quizSlug } },
        nickname: nickname.trim(),
        answers: answers as unknown as Prisma.InputJsonValue,
        result: result as unknown as Prisma.InputJsonValue,
      },
      select: { id: true },
    });

    return { ok: true, result, attemptId: attempt.id };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save attempt.",
    };
  }
}

export type SharedQuizAttempt = {
  attemptId: string;
  nickname: string;
  result: ComputedQuizResult;
  createdAt: Date;
};

function parseStoredResult(value: Prisma.JsonValue): ComputedQuizResult | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const candidate = value as Record<string, unknown>;
  if (candidate.quizType === "personality" || candidate.quizType === "trivia") {
    return candidate as ComputedQuizResult;
  }
  return null;
}

export async function getSharedQuizAttempt(
  quizSlug: string,
  attemptId: string,
): Promise<SharedQuizAttempt | null> {
  const attempt = await prisma.quizAttempt.findFirst({
    where: {
      id: attemptId,
      quiz: { slug: quizSlug },
    },
    select: {
      id: true,
      nickname: true,
      result: true,
      createdAt: true,
    },
  });

  if (!attempt) {
    return null;
  }

  const result = parseStoredResult(attempt.result);
  if (!result) {
    return null;
  }

  return {
    attemptId: attempt.id,
    nickname: attempt.nickname,
    result,
    createdAt: attempt.createdAt,
  };
}

function asWeightMap(value: Prisma.JsonValue | null): Record<string, number> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const entries = Object.entries(value).filter(([, candidate]) => typeof candidate === "number");
  if (entries.length === 0) {
    return undefined;
  }
  return Object.fromEntries(entries) as Record<string, number>;
}

function asQuestionConfig(value: Prisma.JsonValue): QuizDefinition["questions"][number]["config"] {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const config = value as Record<string, unknown>;
  const scaleMin = typeof config.scaleMin === "number" ? config.scaleMin : undefined;
  const scaleMax = typeof config.scaleMax === "number" ? config.scaleMax : undefined;
  const scaleLabelsValue = config.scaleLabels;
  const scaleLabels =
    scaleLabelsValue &&
    typeof scaleLabelsValue === "object" &&
    !Array.isArray(scaleLabelsValue) &&
    typeof (scaleLabelsValue as Record<string, unknown>).min === "string" &&
    typeof (scaleLabelsValue as Record<string, unknown>).max === "string"
      ? {
          min: (scaleLabelsValue as Record<string, string>).min,
          max: (scaleLabelsValue as Record<string, string>).max,
        }
      : undefined;

  return { scaleMin, scaleMax, scaleLabels };
}
