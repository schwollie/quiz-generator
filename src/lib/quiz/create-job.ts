import { Prisma, QuizGenerationStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { createQuiz } from "@/lib/quiz/create-quiz";
import type { CreateQuizInput } from "@/lib/quiz/types";

export type CreateJobStatus = {
  jobId: string;
  status: QuizGenerationStatus;
  slug: string | null;
  title: string | null;
  visibility: "private" | "public" | null;
  error: string | null;
  durationMs: number | null;
  elapsedMs: number | null;
};

export async function enqueueCreateQuizJob(input: CreateQuizInput): Promise<{ jobId: string }> {
  const job = await prisma.quizGenerationJob.create({
    data: {
      status: QuizGenerationStatus.pending,
      input: input as unknown as Prisma.InputJsonValue,
    },
  });
  return { jobId: job.id };
}

const STALE_PROCESSING_MS = 3 * 60 * 1000;

export async function runCreateQuizJob(jobId: string): Promise<void> {
  const job = await prisma.quizGenerationJob.findUnique({ where: { id: jobId } });
  if (!job || job.status === QuizGenerationStatus.completed) {
    return;
  }

  if (job.status === QuizGenerationStatus.processing && job.startedAt) {
    const age = Date.now() - job.startedAt.getTime();
    if (age < STALE_PROCESSING_MS) {
      return;
    }
  }

  const startedAt = new Date();
  await prisma.quizGenerationJob.update({
    where: { id: jobId },
    data: {
      status: QuizGenerationStatus.processing,
      startedAt,
      error: null,
    },
  });

  try {
    const input = job.input as unknown as CreateQuizInput;
    const result = await createQuiz(input);
    const completedAt = new Date();
    const durationMs = completedAt.getTime() - startedAt.getTime();

    await prisma.quizGenerationJob.update({
      where: { id: jobId },
      data: {
        status: QuizGenerationStatus.completed,
        slug: result.slug,
        completedAt,
        durationMs,
      },
    });
  } catch (error) {
    const completedAt = new Date();
    const durationMs = completedAt.getTime() - startedAt.getTime();
    const message = error instanceof Error ? error.message : "Failed to create quiz.";

    await prisma.quizGenerationJob.update({
      where: { id: jobId },
      data: {
        status: QuizGenerationStatus.failed,
        error: message,
        completedAt,
        durationMs,
      },
    });
  }
}

export async function getCreateQuizJobStatus(jobId: string): Promise<CreateJobStatus | null> {
  const job = await prisma.quizGenerationJob.findUnique({ where: { id: jobId } });
  if (!job) {
    return null;
  }

  const now = Date.now();
  const elapsedMs = job.completedAt
    ? job.durationMs
    : job.startedAt
      ? now - job.startedAt.getTime()
      : now - job.createdAt.getTime();

  let title: string | null = null;
  let visibility: "private" | "public" | null = null;
  if (job.slug) {
    const quiz = await prisma.quiz.findUnique({
      where: { slug: job.slug },
      select: { title: true, visibility: true },
    });
    title = quiz?.title ?? null;
    visibility = quiz?.visibility ?? null;
  }

  return {
    jobId: job.id,
    status: job.status,
    slug: job.slug,
    title,
    visibility,
    error: job.error,
    durationMs: job.durationMs,
    elapsedMs: elapsedMs ?? null,
  };
}
