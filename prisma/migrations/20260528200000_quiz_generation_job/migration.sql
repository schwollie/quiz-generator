-- CreateEnum
CREATE TYPE "QuizGenerationStatus" AS ENUM ('pending', 'processing', 'completed', 'failed');

-- CreateTable
CREATE TABLE "QuizGenerationJob" (
    "id" TEXT NOT NULL,
    "status" "QuizGenerationStatus" NOT NULL DEFAULT 'pending',
    "input" JSONB NOT NULL,
    "slug" TEXT,
    "error" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuizGenerationJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuizGenerationJob_status_createdAt_idx" ON "QuizGenerationJob"("status", "createdAt");
