import type { ComputedQuizResult } from "@/lib/quiz/types";

export function buildQuizPlayUrl(publicDomain: string, slug: string): string {
  return `https://quiz.${publicDomain}/q/${slug}`;
}

export function buildQuizResultShareUrl(
  publicDomain: string,
  slug: string,
  attemptId: string,
): string {
  return `https://quiz.${publicDomain}/q/${slug}/result/${attemptId}`;
}

export function formatResultShareText(args: {
  quizTitle: string;
  nickname: string;
  result: ComputedQuizResult;
  resultUrl: string;
}): string {
  const lines = [`${args.nickname} finished "${args.quizTitle}" on Quiz Generator`, ""];

  if (args.result.quizType === "trivia") {
    lines.push(
      `Score: ${args.result.correctCount}/${args.result.totalQuestions} (${args.result.percentage}%)`,
      args.result.tier.label,
      args.result.tier.description,
    );
  } else {
    lines.push(`Result: ${args.result.primaryLabel}`, args.result.longDescription);
  }

  lines.push("", "See full results:", args.resultUrl);
  return lines.join("\n");
}
