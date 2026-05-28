import Link from "next/link";
import { notFound } from "next/navigation";
import QuizResultPanel from "@/components/quiz/QuizResultPanel";
import ShareLinkButton from "@/components/quiz/ShareLinkButton";
import ShareResultButton from "@/components/quiz/ShareResultButton";
import { getQuizDefinitionBySlug, getSharedQuizAttempt } from "@/lib/quiz/actions";
import { buildQuizPlayUrl, buildQuizResultShareUrl, formatResultShareText } from "@/lib/quiz/share-result";

export const dynamic = "force-dynamic";

export default async function SharedQuizResultPage({
  params,
}: {
  params: Promise<{ slug: string; attemptId: string }>;
}) {
  const { slug, attemptId } = await params;
  const [quiz, shared] = await Promise.all([
    getQuizDefinitionBySlug(slug),
    getSharedQuizAttempt(slug, attemptId),
  ]);

  if (!quiz || !shared) {
    notFound();
  }

  const publicDomain = process.env.PUBLIC_DOMAIN ?? "localhost";
  const playUrl = buildQuizPlayUrl(publicDomain, slug);
  const resultUrl = buildQuizResultShareUrl(publicDomain, slug, shared.attemptId);
  const shareText = formatResultShareText({
    quizTitle: quiz.title,
    nickname: shared.nickname,
    result: shared.result,
    resultUrl,
  });

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-10">
      <section className="space-y-5 rounded-2xl border border-surface-border bg-surface/95 p-6 animate-fade-slide-up backdrop-blur-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-foreground/60">Shared result</p>
        <h1 className="text-2xl font-bold">{quiz.title}</h1>
        <QuizResultPanel
          quiz={quiz}
          nickname={shared.nickname}
          result={shared.result}
          headline="Their result"
        />
        <div className="space-y-3 pt-2">
          <ShareResultButton shareText={shareText} resultUrl={resultUrl} />
          <div className="flex flex-wrap gap-3">
            <ShareLinkButton url={playUrl} />
            <Link
              href="/browse"
              className="px-4 py-2 rounded-full border border-surface-border bg-black/20 text-sm"
            >
              Browse more
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
