import ResultWheel from "@/components/quiz/ResultWheel";
import type { ComputedQuizResult, QuizDefinition } from "@/lib/quiz/types";

type QuizResultPanelProps = {
  quiz: QuizDefinition;
  nickname: string;
  result: ComputedQuizResult;
  headline?: string;
};

export default function QuizResultPanel({
  quiz,
  nickname,
  result,
  headline = "Result",
}: QuizResultPanelProps) {
  return (
    <>
      <header className="space-y-3">
        <p className="text-xs uppercase tracking-[0.2em] text-foreground/60">{headline}</p>
        <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">Nice run, {nickname}.</h2>
        <p className="text-base sm:text-lg text-foreground/75 leading-relaxed">{quiz.description}</p>
      </header>
      {result.quizType === "personality" ? (
        <PersonalityResultView quiz={quiz} result={result} />
      ) : (
        <TriviaResultView result={result} />
      )}
    </>
  );
}

function PersonalityResultView({
  quiz,
  result,
}: {
  quiz: QuizDefinition;
  result: Extract<ComputedQuizResult, { quizType: "personality" }>;
}) {
  const primaryCategory = quiz.outcomeCategories.find(
    (category) => category.key === result.primaryCategoryKey,
  );
  const points = quiz.outcomeCategories.map((category) => ({
    label: category.label,
    score: result.normalizedScores[category.key] ?? 0,
  }));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-surface-border bg-black/20 p-4">
        <p className="text-xs uppercase tracking-wide text-foreground/60">Primary outcome</p>
        <h3 className="text-3xl font-bold">
          {primaryCategory?.emoji ?? "✨"} {result.primaryLabel}
        </h3>
        <p className="mt-4 text-base sm:text-lg text-foreground/80 leading-relaxed">
          {result.longDescription}
        </p>
      </div>
      <ResultWheel points={points} />
    </div>
  );
}

function TriviaResultView({
  result,
}: {
  result: Extract<ComputedQuizResult, { quizType: "trivia" }>;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-surface-border bg-black/20 p-5 sm:p-6 space-y-4">
        <p className="text-sm uppercase tracking-wide text-foreground/60">Your score</p>
        <p className="text-2xl sm:text-3xl font-bold tabular-nums">
          {result.correctCount}/{result.totalQuestions}{" "}
          <span className="text-lg font-semibold text-foreground/70">({result.percentage}%)</span>
        </p>
        <h3 className="text-2xl sm:text-3xl font-bold text-accent-yellow">{result.tier.label}</h3>
        <p className="text-base sm:text-lg text-foreground/80 leading-relaxed max-w-2xl">
          {result.tier.description}
        </p>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm uppercase tracking-wide text-foreground/60">Question breakdown</h4>
        <ul className="space-y-3">
          {result.breakdown.map((entry, index) => (
            <li
              key={entry.questionKey}
              className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                entry.isCorrect
                  ? "border-emerald-400/35 bg-emerald-500/10"
                  : "border-red-400/35 bg-red-500/10"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-foreground/55">
                  Question {index + 1}
                </span>
                <span
                  className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full ${
                    entry.isCorrect
                      ? "bg-emerald-400/20 text-emerald-200"
                      : "bg-red-400/20 text-red-200"
                  }`}
                >
                  {entry.isCorrect ? "Correct" : "Wrong"}
                </span>
              </div>
              <p className="text-base sm:text-lg font-medium leading-snug">{entry.prompt}</p>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-black/25 px-3 py-2.5">
                  <p className="text-xs uppercase tracking-wide text-foreground/50 mb-1">Your answer</p>
                  <p className="font-medium">{entry.yourAnswer}</p>
                </div>
                {!entry.isCorrect ? (
                  <div className="rounded-xl bg-black/25 px-3 py-2.5 border border-emerald-400/20">
                    <p className="text-xs uppercase tracking-wide text-emerald-200/70 mb-1">
                      Correct answer
                    </p>
                    <p className="font-medium text-emerald-100">{entry.correctAnswer}</p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-black/25 px-3 py-2.5 flex items-center">
                    <p className="text-foreground/60">You nailed this one.</p>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
