import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { generateQuizWithGemini } from "@/lib/gemini/client";
import { generateUniqueQuizSlug } from "@/lib/quiz/slug";
import type { CreateQuizInput } from "@/lib/quiz/types";

export async function createQuiz(input: CreateQuizInput): Promise<{ slug: string }> {
  const generated = await generateQuizWithGemini(input);
  const slug = await generateUniqueQuizSlug(async (candidate) => {
    const found = await prisma.quiz.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    return Boolean(found);
  });

  await prisma.$transaction(async (tx) => {
    const createdQuiz = await tx.quiz.create({
      data: {
        slug,
        title: generated.title,
        description: generated.description,
        topic: generated.topic,
        quizType: generated.quizType,
        tone: generated.tone,
        customTone: generated.customTone,
        visibility: generated.visibility,
        questionCount: generated.questionCount,
        definitionVersion: generated.definitionVersion,
      },
    });

    await tx.question.createMany({
      data: generated.questions.map((question) => ({
        quizId: createdQuiz.id,
        key: question.key,
        order: question.order,
        type: question.type,
        prompt: question.prompt,
        config: question.config as Prisma.InputJsonValue,
      })),
    });

    const createdQuestions = await tx.question.findMany({
      where: { quizId: createdQuiz.id },
      select: { id: true, key: true },
    });
    const questionIdByKey = new Map(createdQuestions.map((question) => [question.key, question.id]));

    await tx.questionOption.createMany({
      data: generated.questions.flatMap((question) => {
        const questionId = questionIdByKey.get(question.key);
        if (!questionId) {
          throw new Error(`Question mapping failed for ${question.key}.`);
        }
        return question.options.map((option) => ({
          questionId,
          key: option.key,
          label: option.label,
          order: option.order,
          weights: option.weights
            ? (option.weights as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          isCorrect: option.isCorrect ?? null,
        }));
      }),
    });

    if (generated.outcomeCategories.length > 0) {
      await tx.outcomeCategory.createMany({
        data: generated.outcomeCategories.map((category) => ({
          quizId: createdQuiz.id,
          key: category.key,
          order: category.order,
          label: category.label,
          emoji: category.emoji,
          iconName: category.iconName,
          shortDescription: category.shortDescription,
          longDescription: category.longDescription,
        })),
      });
    }

    if (generated.triviaTiers.length > 0) {
      await tx.triviaTier.createMany({
        data: generated.triviaTiers.map((tier) => ({
          quizId: createdQuiz.id,
          order: tier.order,
          minScore: tier.minScore,
          maxScore: tier.maxScore,
          label: tier.label,
          description: tier.description,
        })),
      });
    }
  });

  return { slug };
}
