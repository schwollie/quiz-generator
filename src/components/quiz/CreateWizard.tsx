"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  enqueueCreateQuizAction,
  getCreateJobStatusAction,
} from "@/app/create/actions";
import CreateGenerationOverlay from "@/components/quiz/CreateGenerationOverlay";
import { recordLocalQuiz } from "@/lib/quiz/local-library";

const TOTAL_STEPS = 7;
const DRAFT_STORAGE_KEY = "quiz-create-wizard-draft";
const ACTIVE_JOB_KEY = "quiz-create-active-job";
const POLL_MS = 1500;

type WizardDraft = {
  step: number;
  topic: string;
  tone: "earnest" | "funny" | "custom";
  customTone: string;
  questionCount: number;
  quizType: "personality" | "trivia";
  outcomeHint: string;
  visibility: "private" | "public";
};

type JobPhase = "pending" | "processing" | "completed" | "failed";

function readDraft(): WizardDraft | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as WizardDraft;
    if (
      typeof parsed.step !== "number" ||
      typeof parsed.topic !== "string" ||
      typeof parsed.questionCount !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeDraft(draft: WizardDraft) {
  if (typeof window === "undefined") {
    return;
  }
  sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
}

function clearDraft() {
  if (typeof window === "undefined") {
    return;
  }
  sessionStorage.removeItem(DRAFT_STORAGE_KEY);
}

function readActiveJobId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return sessionStorage.getItem(ACTIVE_JOB_KEY);
}

function writeActiveJobId(jobId: string) {
  sessionStorage.setItem(ACTIVE_JOB_KEY, jobId);
}

function clearActiveJobId() {
  sessionStorage.removeItem(ACTIVE_JOB_KEY);
}

export default function CreateWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState<"earnest" | "funny" | "custom">("funny");
  const [customTone, setCustomTone] = useState("");
  const [questionCount, setQuestionCount] = useState(8);
  const [quizType, setQuizType] = useState<"personality" | "trivia">("personality");
  const [outcomeHint, setOutcomeHint] = useState("");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [hydrated, setHydrated] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, startSubmit] = useTransition();

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<JobPhase | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [durationMs, setDurationMs] = useState<number | null>(null);

  const isGenerating =
    activeJobId !== null &&
    (jobStatus === "pending" || jobStatus === "processing" || jobStatus === "completed");

  useEffect(() => {
    const draft = readDraft();
    if (draft) {
      /* eslint-disable react-hooks/set-state-in-effect -- draft restore on mount */
      setStep(Math.min(TOTAL_STEPS - 1, Math.max(0, draft.step)));
      setTopic(draft.topic);
      setTone(draft.tone);
      setCustomTone(draft.customTone);
      setQuestionCount(draft.questionCount);
      setQuizType(draft.quizType);
      setOutcomeHint(draft.outcomeHint);
      setVisibility(draft.visibility);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    const savedJob = readActiveJobId();
    if (savedJob) {
      setActiveJobId(savedJob);
      setJobStatus("processing");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    writeDraft({
      step,
      topic,
      tone,
      customTone,
      questionCount,
      quizType,
      outcomeHint,
      visibility,
    });
  }, [
    hydrated,
    step,
    topic,
    tone,
    customTone,
    questionCount,
    quizType,
    outcomeHint,
    visibility,
  ]);

  const handleJobUpdate = useCallback(
    (result: Awaited<ReturnType<typeof getCreateJobStatusAction>>) => {
      if (!result.ok) {
        setSubmitError(result.error);
        setActiveJobId(null);
        setJobStatus("failed");
        clearActiveJobId();
        return;
      }

      setElapsedMs(result.elapsedMs ?? 0);
      setDurationMs(result.durationMs);
      setJobStatus(result.status as JobPhase);

      if (result.status === "completed" && result.slug) {
        recordLocalQuiz({
          slug: result.slug,
          title: result.title ?? result.slug,
          visibility: result.visibility ?? visibility,
          quizType,
          createdAt: new Date().toISOString(),
        });
        clearDraft();
        clearActiveJobId();
        router.replace(`/q/${result.slug}`);
        return;
      }

      if (result.status === "failed") {
        setSubmitError(result.error ?? "Quiz generation failed.");
        setActiveJobId(null);
        clearActiveJobId();
      }
    },
    [router, visibility, quizType],
  );

  useEffect(() => {
    if (!activeJobId) {
      return;
    }

    let cancelled = false;

    const poll = async () => {
      const result = await getCreateJobStatusAction(activeJobId);
      if (!cancelled) {
        handleJobUpdate(result);
      }
    };

    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeJobId, handleJobUpdate]);

  const canContinue = useMemo(() => {
    if (step === 0) {
      return topic.trim().length >= 3;
    }
    if (step === 1) {
      return tone !== "custom" || customTone.trim().length >= 3;
    }
    return true;
  }, [customTone, step, tone, topic]);

  const startGeneration = () => {
    setSubmitError("");
    const formData = new FormData();
    formData.set("topic", topic);
    formData.set("tone", tone);
    formData.set("customTone", customTone);
    formData.set("questionCount", String(questionCount));
    formData.set("quizType", quizType);
    formData.set("outcomeHint", outcomeHint);
    formData.set("visibility", visibility);

    startSubmit(async () => {
      const result = await enqueueCreateQuizAction(formData);
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      writeActiveJobId(result.jobId);
      setActiveJobId(result.jobId);
      setJobStatus("pending");
      setElapsedMs(0);
      setDurationMs(null);
    });
  };

  return (
    <>
      {isGenerating && jobStatus ? (
        <CreateGenerationOverlay
          elapsedMs={elapsedMs}
          status={jobStatus}
          durationMs={durationMs}
        />
      ) : null}

      <div className="rounded-2xl border border-surface-border bg-surface p-6 space-y-6 animate-fade-slide-up">
        <div>
          <p className="text-sm uppercase tracking-wide text-foreground/60">
            Step {step + 1} / {TOTAL_STEPS}
          </p>
          <h2 className="text-2xl font-bold">Create your quiz</h2>
        </div>

        {step === 0 ? (
          <label className="block space-y-2">
            <span className="text-sm text-foreground/80">Topic</span>
            <input
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              disabled={isGenerating || isSubmitting}
              className="w-full rounded-xl border border-surface-border bg-black/20 px-3 py-2"
              placeholder="e.g. Which city matches your chaos energy?"
            />
          </label>
        ) : null}

        {step === 1 ? (
          <div className="space-y-3">
            <p className="text-sm text-foreground/80">Tone</p>
            <div className="grid sm:grid-cols-3 gap-2">
              {[
                ["earnest", "Earnest"],
                ["funny", "Funny"],
                ["custom", "Custom"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  disabled={isGenerating || isSubmitting}
                  onClick={() => setTone(value as "earnest" | "funny" | "custom")}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    tone === value
                      ? "border-accent-cyan bg-accent-cyan/20"
                      : "border-surface-border bg-black/20"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {tone === "custom" ? (
              <input
                value={customTone}
                onChange={(event) => setCustomTone(event.target.value)}
                disabled={isGenerating || isSubmitting}
                className="w-full rounded-xl border border-surface-border bg-black/20 px-3 py-2"
                placeholder='e.g. chaotic meme energy with dramatic flair'
              />
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <label className="block space-y-2">
            <span className="text-sm text-foreground/80">Question count (1-20)</span>
            <input
              type="number"
              min={1}
              max={20}
              value={questionCount}
              disabled={isGenerating || isSubmitting}
              onChange={(event) => setQuestionCount(Number(event.target.value))}
              className="w-full rounded-xl border border-surface-border bg-black/20 px-3 py-2"
            />
          </label>
        ) : null}

      {step === 3 ? (
        <div className="space-y-3">
          <p className="text-sm text-foreground/80">Quiz type</p>
          <div className="grid sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isGenerating || isSubmitting}
              onClick={() => setQuizType("personality")}
              className={`rounded-xl border px-3 py-2 text-sm text-left ${
                quizType === "personality"
                  ? "border-accent-pink bg-accent-pink/20"
                  : "border-surface-border bg-black/20"
              }`}
            >
              <span className="font-semibold block">Personality</span>
              <span className="text-xs text-foreground/65">
                Many outcomes — answers steer you toward a type
              </span>
            </button>
            <button
              type="button"
              disabled={isGenerating || isSubmitting}
              onClick={() => setQuizType("trivia")}
              className={`rounded-xl border px-3 py-2 text-sm text-left ${
                quizType === "trivia"
                  ? "border-accent-pink bg-accent-pink/20"
                  : "border-surface-border bg-black/20"
              }`}
            >
              <span className="font-semibold block">Knowledge</span>
              <span className="text-xs text-foreground/65">
                Right/wrong scoring — you get a score out of total
              </span>
            </button>
          </div>
        </div>
      ) : null}

        {step === 4 ? (
          <label className="block space-y-2">
            <span className="text-sm text-foreground/80">Outcome hint (optional)</span>
            <textarea
              value={outcomeHint}
              onChange={(event) => setOutcomeHint(event.target.value)}
              disabled={isGenerating || isSubmitting}
              rows={3}
              className="w-full rounded-xl border border-surface-border bg-black/20 px-3 py-2"
              placeholder="Describe how result labels should feel."
            />
          </label>
        ) : null}

        {step === 5 ? (
          <div className="space-y-3">
            <p className="text-sm text-foreground/80">Visibility</p>
            <div className="grid sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isGenerating || isSubmitting}
                onClick={() => setVisibility("private")}
                className={`rounded-xl border px-3 py-2 text-sm ${
                  visibility === "private"
                    ? "border-accent-yellow bg-accent-yellow/20 text-black"
                    : "border-surface-border bg-black/20"
                }`}
              >
                Private (link only)
              </button>
              <button
                type="button"
                disabled={isGenerating || isSubmitting}
                onClick={() => setVisibility("public")}
                className={`rounded-xl border px-3 py-2 text-sm ${
                  visibility === "public"
                    ? "border-accent-yellow bg-accent-yellow/20 text-black"
                    : "border-surface-border bg-black/20"
                }`}
              >
                Public (browse page)
              </button>
            </div>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-surface-border bg-black/20 p-4 text-sm">
              <p>
                <strong>Topic:</strong> {topic}
              </p>
              <p>
                <strong>Tone:</strong> {tone === "custom" ? customTone : tone}
              </p>
              <p>
                <strong>Questions:</strong> {questionCount}
              </p>
              <p>
                <strong>Type:</strong> {quizType}
              </p>
              <p>
                <strong>Visibility:</strong> {visibility}
              </p>
            </div>
            {submitError ? (
              <p className="text-sm text-red-300">
                {submitError}
                <span className="block mt-1 text-foreground/60">
                  Your answers are saved — use Back to edit, then generate again.
                </span>
              </p>
            ) : null}
            <button
              type="button"
              disabled={isGenerating || isSubmitting}
              onClick={startGeneration}
              className="w-full rounded-full bg-accent-purple px-4 py-2.5 font-semibold text-white disabled:opacity-60"
            >
              {isGenerating || isSubmitting ? "Generating quiz..." : "Generate quiz"}
            </button>
          </div>
        ) : null}

        <div className="flex justify-between gap-3">
          <button
            type="button"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0 || isGenerating || isSubmitting}
            className="rounded-full border border-surface-border px-4 py-2 disabled:opacity-50"
          >
            Back
          </button>
          {step < TOTAL_STEPS - 1 ? (
            <button
              type="button"
              onClick={() => setStep((current) => Math.min(TOTAL_STEPS - 1, current + 1))}
              disabled={!canContinue || isGenerating || isSubmitting}
              className="rounded-full bg-accent-cyan px-4 py-2 font-semibold text-black disabled:opacity-50"
            >
              Next
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
