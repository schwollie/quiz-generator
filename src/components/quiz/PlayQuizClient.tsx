"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import QuizResultPanel from "@/components/quiz/QuizResultPanel";
import ShareLinkButton from "@/components/quiz/ShareLinkButton";
import ShareResultButton from "@/components/quiz/ShareResultButton";
import { submitAttemptAction } from "@/lib/quiz/actions";
import { computeQuizResult } from "@/lib/quiz/scoring";
import {
  buildQuizPlayUrl,
  buildQuizResultShareUrl,
  formatResultShareText,
} from "@/lib/quiz/share-result";
import type { ComputedQuizResult, QuizDefinition, UserAnswer } from "@/lib/quiz/types";

type PlayQuizClientProps = {
  quiz: QuizDefinition;
  slug: string;
  publicDomain: string;
};

export default function PlayQuizClient({ quiz, slug, publicDomain }: PlayQuizClientProps) {
  const [nickname, setNickname] = useState("");
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[] | number>>({});
  const [result, setResult] = useState<ComputedQuizResult | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [isPending, startTransition] = useTransition();

  const currentQuestion = quiz.questions[currentIndex];
  const progress = Math.round(((currentIndex + 1) / quiz.questions.length) * 100);
  const playUrl = buildQuizPlayUrl(publicDomain, slug);

  const answerList = useMemo<UserAnswer[]>(
    () => Object.entries(answers).map(([questionKey, value]) => ({ questionKey, value })),
    [answers],
  );

  if (!started) {
    return (
      <section className="space-y-5 rounded-2xl border border-surface-border bg-surface/95 p-6 animate-fade-slide-up backdrop-blur-sm">
        <h2 className="text-2xl font-bold">{quiz.title}</h2>
        <p className="text-foreground/75">{quiz.description}</p>
        <label className="block text-left space-y-2">
          <span className="text-sm text-foreground/80">Pick a nickname</span>
          <input
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            className="w-full rounded-xl border border-surface-border bg-black/20 px-3 py-2"
            placeholder="Captain Quizbeard"
          />
        </label>
        <button
          type="button"
          disabled={nickname.trim().length < 2}
          onClick={() => setStarted(true)}
          className="rounded-full bg-accent-purple px-5 py-2.5 font-semibold text-white disabled:opacity-50"
        >
          Start quiz
        </button>
      </section>
    );
  }

  if (result) {
    const resultUrl =
      attemptId !== null ? buildQuizResultShareUrl(publicDomain, slug, attemptId) : null;
    const shareText =
      resultUrl !== null
        ? formatResultShareText({
            quizTitle: quiz.title,
            nickname: nickname.trim(),
            result,
            resultUrl,
          })
        : null;

    return (
      <section className="space-y-5 rounded-2xl border border-surface-border bg-surface/95 p-6 animate-fade-slide-up backdrop-blur-sm">
        <QuizResultPanel quiz={quiz} nickname={nickname.trim()} result={result} />
        {submitError ? <p className="text-sm text-red-300">{submitError}</p> : null}
        {resultUrl && shareText ? (
          <ShareResultButton shareText={shareText} resultUrl={resultUrl} />
        ) : isPending ? (
          <p className="text-sm text-foreground/60">Saving your result for sharing…</p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <ShareLinkButton url={playUrl} label="Copy quiz link" />
          <Link href="/browse" className="px-4 py-2 rounded-full border border-surface-border bg-black/20">
            Browse more
          </Link>
        </div>
      </section>
    );
  }

  const selectedValue = answers[currentQuestion.key];
  const canContinue = hasAnswer(currentQuestion.type, selectedValue);

  return (
    <section className="space-y-5 rounded-2xl border border-surface-border bg-surface/95 p-6 animate-fade-slide-up backdrop-blur-sm">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs uppercase tracking-wide text-foreground/60">
          <span>
            Question {currentIndex + 1} / {quiz.questions.length}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-black/20">
          <div className="h-2 rounded-full bg-accent-cyan" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-semibold">{currentQuestion.prompt}</h3>
        <QuestionInput
          question={currentQuestion}
          value={selectedValue}
          onChange={(value) =>
            setAnswers((prev) => ({
              ...prev,
              [currentQuestion.key]: value,
            }))
          }
        />
      </div>

      <div className="flex justify-between gap-3">
        <button
          type="button"
          disabled={currentIndex === 0 || isPending}
          onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
          className="rounded-full border border-surface-border px-4 py-2 disabled:opacity-50"
        >
          Back
        </button>
        {currentIndex < quiz.questions.length - 1 ? (
          <button
            type="button"
            disabled={!canContinue || isPending}
            onClick={() => setCurrentIndex((idx) => Math.min(quiz.questions.length - 1, idx + 1))}
            className="rounded-full bg-accent-cyan px-4 py-2 font-semibold text-black disabled:opacity-50"
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            disabled={!canContinue || isPending}
            onClick={() => {
              const localResult = computeQuizResult(quiz, answerList);
              setResult(localResult);
              startTransition(async () => {
                const response = await submitAttemptAction(slug, nickname.trim(), answerList);
                if (!response.ok) {
                  setSubmitError(response.error);
                  return;
                }
                setResult(response.result);
                setAttemptId(response.attemptId);
              });
            }}
            className="rounded-full bg-accent-pink px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            {isPending ? "Saving attempt..." : "Finish quiz"}
          </button>
        )}
      </div>
    </section>
  );
}

function QuestionInput({
  question,
  value,
  onChange,
}: {
  question: QuizDefinition["questions"][number];
  value: string | string[] | number | undefined;
  onChange: (value: string | string[] | number) => void;
}) {
  if (question.type === "multi_select") {
    const selected = new Set(Array.isArray(value) ? value : []);
    return (
      <div className="space-y-2">
        {question.options.map((option) => (
          <label
            key={option.key}
            className="flex items-start gap-3 rounded-xl border border-surface-border p-3 cursor-pointer hover:bg-white/5"
          >
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0"
              checked={selected.has(option.key)}
              onChange={(event) => {
                const next = new Set(selected);
                if (event.target.checked) {
                  next.add(option.key);
                } else {
                  next.delete(option.key);
                }
                onChange(Array.from(next));
              }}
            />
            <span className="text-sm leading-relaxed">{option.label}</span>
          </label>
        ))}
      </div>
    );
  }

  if (question.type === "slider" || question.type === "scale") {
    const min = question.config.scaleMin ?? 1;
    const max = question.config.scaleMax ?? 10;
    const currentValue = typeof value === "number" ? value : min;
    return (
      <div className="space-y-3">
        <input
          type="range"
          min={min}
          max={max}
          value={currentValue}
          onChange={(event) => onChange(Number(event.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-sm text-foreground/70">
          <span>{question.config.scaleLabels?.min ?? min}</span>
          <span className="font-semibold text-foreground">{currentValue}</span>
          <span>{question.config.scaleLabels?.max ?? max}</span>
        </div>
      </div>
    );
  }

  const selected = typeof value === "string" ? value : "";
  return (
    <div className="space-y-2">
      {question.options.map((option) => (
        <button
          key={option.key}
          type="button"
          onClick={() => onChange(option.key)}
          className={`w-full text-left rounded-xl border px-4 py-3 text-sm leading-relaxed transition ${
            selected === option.key
              ? "border-accent-cyan bg-accent-cyan/20"
              : "border-surface-border bg-black/20 hover:bg-white/10"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function hasAnswer(
  questionType: QuizDefinition["questions"][number]["type"],
  value: string | string[] | number | undefined,
) {
  if (questionType === "multi_select") {
    return Array.isArray(value) && value.length > 0;
  }
  if (questionType === "slider" || questionType === "scale") {
    return typeof value === "number";
  }
  return typeof value === "string" && value.length > 0;
}
