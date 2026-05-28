import type {
  AnswerValue,
  ComputedQuizResult,
  QuizDefinition,
  StoredOption,
  TriviaResult,
  UserAnswer,
} from "@/lib/quiz/types";

type AnswerMap = Map<string, AnswerValue>;

export function computeQuizResult(
  quiz: QuizDefinition,
  answers: UserAnswer[],
): ComputedQuizResult {
  const answerMap = new Map(answers.map((answer) => [answer.questionKey, answer.value]));

  if (quiz.quizType === "personality") {
    return scorePersonalityQuiz(quiz, answerMap);
  }

  return scoreTriviaQuiz(quiz, answerMap);
}

function scorePersonalityQuiz(quiz: QuizDefinition, answerMap: AnswerMap): ComputedQuizResult {
  const totals: Record<string, number> = {};
  for (const category of quiz.outcomeCategories) {
    totals[category.key] = 0;
  }

  for (const question of quiz.questions) {
    const answerValue = answerMap.get(question.key);
    if (answerValue === undefined) {
      continue;
    }

    const selectedOptions = resolveSelectedOptions(question.type, question.options, answerValue);
    for (const option of selectedOptions) {
      if (!option.weights) {
        continue;
      }
      for (const [categoryKey, score] of Object.entries(option.weights)) {
        totals[categoryKey] = (totals[categoryKey] ?? 0) + clampUnit(score);
      }
    }
  }

  const maxScore = Math.max(...Object.values(totals), 0);
  const normalizedScores: Record<string, number> = {};
  for (const [categoryKey, value] of Object.entries(totals)) {
    normalizedScores[categoryKey] = maxScore <= 0 ? 0 : round3(value / maxScore);
  }

  const primaryCategory =
    quiz.outcomeCategories.reduce(
      (best, category) => {
        const currentScore = totals[category.key] ?? 0;
        if (!best || currentScore > best.score) {
          return { category, score: currentScore };
        }
        return best;
      },
      null as null | { category: QuizDefinition["outcomeCategories"][number]; score: number },
    )?.category ?? quiz.outcomeCategories[0];

  const totalWeight = Object.values(totals).reduce((sum, value) => sum + value, 0);

  return {
    quizType: "personality",
    primaryCategoryKey: primaryCategory.key,
    primaryLabel: primaryCategory.label,
    scores: totals,
    normalizedScores,
    totalWeight: round3(totalWeight),
    longDescription: interpolateDescription(
      primaryCategory.longDescription,
      primaryCategory.label,
    ),
  };
}

function scoreTriviaQuiz(quiz: QuizDefinition, answerMap: AnswerMap): ComputedQuizResult {
  let correctCount = 0;
  const breakdown: TriviaResult["breakdown"] = [];

  for (const question of quiz.questions) {
    const answerValue = answerMap.get(question.key);
    const correctOptions = question.options.filter((option) => option.isCorrect === true);
    const correctAnswer = formatOptionLabels(correctOptions, question.type);

    if (answerValue === undefined) {
      breakdown.push({
        questionKey: question.key,
        prompt: question.prompt,
        isCorrect: false,
        yourAnswer: "No answer",
        correctAnswer,
      });
      continue;
    }

    const selectedOptions = resolveSelectedOptions(question.type, question.options, answerValue);
    const isCorrect = evaluateCorrectness(question.type, question.options, selectedOptions, answerValue);
    const yourAnswer = formatYourAnswer(question, answerValue, selectedOptions);

    if (isCorrect) {
      correctCount += 1;
    }
    breakdown.push({
      questionKey: question.key,
      prompt: question.prompt,
      isCorrect,
      yourAnswer,
      correctAnswer,
    });
  }

  const totalQuestions = quiz.questions.length;
  const percentage = totalQuestions === 0 ? 0 : Math.round((correctCount / totalQuestions) * 100);
  const matchedTier =
    quiz.triviaTiers.find((tier) => correctCount >= tier.minScore && correctCount <= tier.maxScore) ??
    quiz.triviaTiers[quiz.triviaTiers.length - 1] ?? {
      label: "Solid effort",
      description: "No tier configured for this score yet.",
    };

  return {
    quizType: "trivia",
    correctCount,
    totalQuestions,
    percentage,
    tier: {
      label: matchedTier.label,
      description: matchedTier.description,
    },
    breakdown,
  };
}

function evaluateCorrectness(
  questionType: QuizDefinition["questions"][number]["type"],
  options: StoredOption[],
  selectedOptions: StoredOption[],
  rawValue: AnswerValue,
): boolean {
  if (questionType === "multi_select") {
    const value = Array.isArray(rawValue) ? rawValue : [];
    const selectedSet = new Set(value);
    const correctSet = new Set(options.filter((option) => option.isCorrect).map((option) => option.key));
    if (selectedSet.size !== correctSet.size) {
      return false;
    }
    for (const key of selectedSet) {
      if (!correctSet.has(key)) {
        return false;
      }
    }
    return correctSet.size > 0;
  }

  return selectedOptions.some((option) => option.isCorrect === true);
}

function resolveSelectedOptions(
  questionType: QuizDefinition["questions"][number]["type"],
  options: StoredOption[],
  answerValue: AnswerValue,
): StoredOption[] {
  if (questionType === "multi_select") {
    const selectedKeys = new Set(Array.isArray(answerValue) ? answerValue : []);
    return options.filter((option) => selectedKeys.has(option.key));
  }

  if (questionType === "scale" || questionType === "slider") {
    const numeric = typeof answerValue === "number" ? answerValue : Number(answerValue);
    if (Number.isNaN(numeric)) {
      return [];
    }
    const candidate = findNearestNumericOption(options, numeric);
    return candidate ? [candidate] : [];
  }

  const selectedKey = String(answerValue);
  const selected = options.find((option) => option.key === selectedKey);
  return selected ? [selected] : [];
}

function findNearestNumericOption(options: StoredOption[], value: number): StoredOption | null {
  let best: StoredOption | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const option of options) {
    const numericValue = parseOptionNumericValue(option);
    if (numericValue === null) {
      continue;
    }
    const distance = Math.abs(numericValue - value);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = option;
    }
  }

  return best;
}

function parseOptionNumericValue(option: StoredOption): number | null {
  const fromKey = Number(option.key);
  if (!Number.isNaN(fromKey)) {
    return fromKey;
  }
  const fromLabel = Number(option.label);
  if (!Number.isNaN(fromLabel)) {
    return fromLabel;
  }
  return null;
}

function clampUnit(value: number): number {
  if (value < 0) {
    return 0;
  }
  if (value > 1) {
    return 1;
  }
  return value;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function interpolateDescription(template: string, label: string): string {
  return template.replaceAll("{label}", label);
}

function formatOptionLabels(
  options: StoredOption[],
  questionType: QuizDefinition["questions"][number]["type"],
): string {
  if (options.length === 0) {
    return questionType === "multi_select" ? "None marked correct" : "—";
  }
  return options.map((option) => option.label).join(", ");
}

function formatYourAnswer(
  question: QuizDefinition["questions"][number],
  answerValue: AnswerValue,
  selectedOptions: StoredOption[],
): string {
  if (question.type === "multi_select") {
    return formatOptionLabels(selectedOptions, question.type) || "Nothing selected";
  }
  if (question.type === "slider" || question.type === "scale") {
    const numeric = typeof answerValue === "number" ? answerValue : Number(answerValue);
    const nearest = selectedOptions[0]?.label;
    if (!Number.isNaN(numeric) && nearest) {
      return `${numeric} (${nearest})`;
    }
    if (!Number.isNaN(numeric)) {
      return String(numeric);
    }
    return "—";
  }
  return selectedOptions[0]?.label ?? String(answerValue);
}
