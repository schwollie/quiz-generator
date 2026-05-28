import { QuizTone, QuizType, QuizVisibility } from "@prisma/client";
import type { CreateQuizInput } from "@/lib/quiz/types";

export function parseCreateQuizForm(formData: FormData): CreateQuizInput {
  const topic = readString(formData.get("topic"), "Topic");
  const toneRaw = readString(formData.get("tone"), "Tone");
  const customToneRaw = formData.get("customTone");
  const questionCountRaw = Number(readString(formData.get("questionCount"), "Question count"));
  const quizTypeRaw = readString(formData.get("quizType"), "Quiz type");
  const visibilityRaw = readString(formData.get("visibility"), "Visibility");
  const outcomeHintRaw = formData.get("outcomeHint");

  const tone = parseTone(toneRaw);
  const quizType = parseQuizType(quizTypeRaw);
  const visibility = parseVisibility(visibilityRaw);
  const customTone =
    tone === QuizTone.custom ? readString(customToneRaw, "Custom tone description") : null;

  if (!Number.isInteger(questionCountRaw) || questionCountRaw < 1 || questionCountRaw > 20) {
    throw new Error("Question count must be between 1 and 20.");
  }

  const outcomeHint =
    typeof outcomeHintRaw === "string" && outcomeHintRaw.trim().length > 0
      ? outcomeHintRaw.trim()
      : null;

  return {
    topic,
    tone,
    customTone,
    questionCount: questionCountRaw,
    quizType,
    outcomeHint,
    visibility,
  };
}

function readString(value: FormDataEntryValue | null, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is required.`);
  }
  return value.trim();
}

function parseTone(value: string): QuizTone {
  if (value === QuizTone.earnest || value === QuizTone.funny || value === QuizTone.custom) {
    return value;
  }
  throw new Error(`Invalid tone: ${value}`);
}

function parseQuizType(value: string): QuizType {
  if (value === QuizType.personality || value === QuizType.trivia) {
    return value;
  }
  throw new Error(`Invalid quiz type: ${value}`);
}

function parseVisibility(value: string): QuizVisibility {
  if (value === QuizVisibility.private || value === QuizVisibility.public) {
    return value;
  }
  throw new Error(`Invalid visibility: ${value}`);
}
