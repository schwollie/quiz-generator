import { notFound } from "next/navigation";
import PlayQuizClient from "@/components/quiz/PlayQuizClient";
import { getQuizDefinitionBySlug } from "@/lib/quiz";

export const dynamic = "force-dynamic";

export default async function QuizPlayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const quiz = await getQuizDefinitionBySlug(slug);

  if (!quiz) {
    notFound();
  }

  const publicDomain = process.env.PUBLIC_DOMAIN ?? "localhost";

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-10">
      <PlayQuizClient quiz={quiz} slug={slug} publicDomain={publicDomain} />
    </div>
  );
}
