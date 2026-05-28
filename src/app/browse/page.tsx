import Link from "next/link";
import { Compass } from "lucide-react";
import BrowseFeed from "@/components/quiz/BrowseFeed";
import { listPublicQuizzes } from "@/lib/quiz";

export const dynamic = "force-dynamic";

export default async function BrowsePage() {
  const publicQuizzes = await listPublicQuizzes();

  return (
    <div className="max-w-5xl mx-auto w-full px-4 py-10 space-y-6">
      <header className="text-center space-y-3 animate-fade-slide-up">
        <Compass className="size-12 mx-auto text-accent-yellow" />
        <h1 className="text-3xl font-bold">Browse quizzes</h1>
        <p className="text-foreground/70 max-w-xl mx-auto">
          Public quizzes for everyone, plus your private quizzes saved in this browser.
        </p>
      </header>

      <BrowseFeed publicQuizzes={publicQuizzes} />

      <div className="text-center">
        <Link
          href="/"
          className="inline-block px-6 py-2.5 rounded-full border border-surface-border bg-surface hover:bg-white/10 font-medium transition"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
