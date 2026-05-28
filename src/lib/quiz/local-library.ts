export type LocalQuizEntry = {
  slug: string;
  title: string;
  visibility: "private" | "public";
  quizType?: "personality" | "trivia";
  createdAt: string;
};

const STORAGE_KEY = "quiz-local-library";
const MAX_ENTRIES = 50;

export function listLocalQuizzes(): LocalQuizEntry[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as LocalQuizEntry[];
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (entry) =>
        typeof entry.slug === "string" &&
        typeof entry.title === "string" &&
        (entry.visibility === "private" || entry.visibility === "public"),
    );
  } catch {
    return [];
  }
}

export function recordLocalQuiz(entry: LocalQuizEntry): void {
  if (typeof window === "undefined") {
    return;
  }
  const existing = listLocalQuizzes().filter((item) => item.slug !== entry.slug);
  const next = [entry, ...existing].slice(0, MAX_ENTRIES);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function listLocalPrivateQuizzes(): LocalQuizEntry[] {
  return listLocalQuizzes().filter((entry) => entry.visibility === "private");
}

export function removeLocalQuiz(slug: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const next = listLocalQuizzes().filter((entry) => entry.slug !== slug);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}
