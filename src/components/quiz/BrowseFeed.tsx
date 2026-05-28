"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatQuizTypeLabel } from "@/lib/quiz/labels";
import { listLocalPrivateQuizzes, type LocalQuizEntry } from "@/lib/quiz/local-library";
import type { PublicQuizListItem } from "@/lib/quiz/types";

type BrowseFeedProps = {
  publicQuizzes: PublicQuizListItem[];
};

function QuizCard({
  slug,
  title,
  description,
  questionCount,
  quizType,
  visibility,
  createdLabel,
}: {
  slug: string;
  title: string;
  description: string;
  questionCount?: number;
  quizType: "personality" | "trivia";
  visibility: "private" | "public";
  createdLabel: string;
}) {
  return (
    <article className="rounded-2xl border border-surface-border bg-surface p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs text-foreground/60 uppercase tracking-wide gap-2">
        <span>
          {formatQuizTypeLabel(quizType)} · {visibility}
        </span>
        <span>{createdLabel}</span>
      </div>
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-sm text-foreground/70">{description}</p>
      {questionCount !== undefined ? (
        <p className="text-xs text-foreground/50">{questionCount} questions</p>
      ) : null}
      <div>
        <Link
          href={`/q/${slug}`}
          className="inline-block rounded-full bg-accent-cyan px-4 py-2 text-sm font-semibold text-black"
        >
          Play quiz
        </Link>
      </div>
    </article>
  );
}

export default function BrowseFeed({ publicQuizzes }: BrowseFeedProps) {
  const [privateQuizzes] = useState<LocalQuizEntry[]>(() => listLocalPrivateQuizzes());

  const publicWithoutDuplicates = useMemo(() => {
    const privateSlugs = new Set(privateQuizzes.map((entry) => entry.slug));
    return publicQuizzes.filter((quiz) => !privateSlugs.has(quiz.slug));
  }, [privateQuizzes, publicQuizzes]);

  const hasAny = privateQuizzes.length > 0 || publicWithoutDuplicates.length > 0;

  if (!hasAny) {
    return (
      <div className="max-w-lg mx-auto text-center rounded-2xl border border-surface-border bg-surface p-6">
        <p className="text-foreground/75">
          No quizzes here yet. Create one — private quizzes appear in this browser after you
          make them; public ones are visible to everyone.
        </p>
        <Link
          href="/create"
          className="inline-block mt-4 px-5 py-2 rounded-full bg-accent-purple text-white font-semibold"
        >
          Create quiz
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {privateQuizzes.length > 0 ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">Your private quizzes</h2>
            <p className="text-sm text-foreground/65">
              Saved on this device only — link-only, not listed for other visitors.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {privateQuizzes.map((quiz) => (
              <QuizCard
                key={quiz.slug}
                slug={quiz.slug}
                title={quiz.title}
                description="Private quiz — open to play or share the link."
                quizType={quiz.quizType ?? "personality"}
                visibility="private"
                createdLabel={new Date(quiz.createdAt).toLocaleDateString()}
              />
            ))}
          </div>
        </section>
      ) : null}

      {publicWithoutDuplicates.length > 0 ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">Public quizzes</h2>
            <p className="text-sm text-foreground/65">Visible to anyone browsing this site.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {publicWithoutDuplicates.map((quiz) => (
              <QuizCard
                key={quiz.slug}
                slug={quiz.slug}
                title={quiz.title}
                description={quiz.description}
                questionCount={quiz.questionCount}
                quizType={quiz.quizType}
                visibility="public"
                createdLabel={quiz.createdAt.toLocaleDateString()}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
