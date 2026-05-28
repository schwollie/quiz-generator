import type { QuestionType, QuizTone, QuizType, QuizVisibility } from "@prisma/client";

export type QuizQuestionConfig = {
  scaleMin?: number;
  scaleMax?: number;
  scaleLabels?: {
    min: string;
    max: string;
  };
};

export type StoredOption = {
  key: string;
  label: string;
  order: number;
  weights?: Record<string, number>;
  isCorrect?: boolean;
};

export type StoredQuestion = {
  key: string;
  order: number;
  type: QuestionType;
  prompt: string;
  config: QuizQuestionConfig;
  options: StoredOption[];
};

export type StoredCategory = {
  key: string;
  order: number;
  label: string;
  emoji: string;
  iconName: string;
  shortDescription: string;
  longDescription: string;
};

export type StoredTriviaTier = {
  order: number;
  minScore: number;
  maxScore: number;
  label: string;
  description: string;
};

export type QuizDefinition = {
  title: string;
  description: string;
  topic: string;
  quizType: QuizType;
  tone: QuizTone;
  customTone: string | null;
  visibility: QuizVisibility;
  questionCount: number;
  questions: StoredQuestion[];
  outcomeCategories: StoredCategory[];
  triviaTiers: StoredTriviaTier[];
  definitionVersion: number;
};

export type CreateQuizInput = {
  topic: string;
  tone: QuizTone;
  customTone: string | null;
  questionCount: number;
  quizType: QuizType;
  outcomeHint: string | null;
  visibility: QuizVisibility;
};

export type AnswerValue = string | string[] | number | boolean;

export type UserAnswer = {
  questionKey: string;
  value: AnswerValue;
};

export type PersonalityResult = {
  quizType: "personality";
  primaryCategoryKey: string;
  primaryLabel: string;
  scores: Record<string, number>;
  normalizedScores: Record<string, number>;
  totalWeight: number;
  longDescription: string;
};

export type TriviaResult = {
  quizType: "trivia";
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  tier: {
    label: string;
    description: string;
  };
  breakdown: Array<{
    questionKey: string;
    prompt: string;
    isCorrect: boolean;
    yourAnswer: string;
    correctAnswer: string;
  }>;
};

export type ComputedQuizResult = PersonalityResult | TriviaResult;

export type PublicQuizListItem = {
  slug: string;
  title: string;
  description: string;
  questionCount: number;
  createdAt: Date;
  quizType: QuizType;
};
