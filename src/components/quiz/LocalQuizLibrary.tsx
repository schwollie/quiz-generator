"use client";

import { useState } from "react";
import Link from "next/link";
import { formatQuizTypeLabel } from "@/lib/quiz/labels";
import { listLocalQuizzes, removeLocalQuiz, type LocalQuizEntry } from "@/lib/quiz/local-library";

export default function LocalQuizLibrary() {
  const [entries, setEntries] = useState<LocalQuizEntry[]>(() => listLocalQuizzes());

  if (entries.length === 0) {
    return null;
  }

  return (
    <section className="w-full text-left rounded-2xl border border-surface-border bg-surface p-5 space-y-3">
      <div>
        <h2 className="text-lg font-bold">Your quizzes on this device</h2>
        <p className="text-sm text-foreground/65">
          Private and public quizzes you created are saved in this browser. Reloading the page
          will not remove them.
        </p>
      </div>
      <ul className="space-y-2">
        {entries.map((entry) => (
          <li
            key={entry.slug}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-border bg-black/20 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="font-medium truncate">{entry.title}</p>
              <p className="text-xs text-foreground/55">
                {entry.quizType ? formatQuizTypeLabel(entry.quizType) : "Quiz"} · {entry.visibility}{" "}
                · {new Date(entry.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link
                href={`/q/${entry.slug}`}
                className="px-3 py-1.5 rounded-full bg-accent-cyan text-black text-sm font-semibold"
              >
                Open
              </Link>
              <button
                type="button"
                onClick={() => {
                  removeLocalQuiz(entry.slug);
                  setEntries(listLocalQuizzes());
                }}
                className="px-3 py-1.5 rounded-full border border-surface-border text-sm hover:bg-white/10"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
