import { describe, expect, it } from "vitest";
import { computeQuizResult } from "@/lib/quiz/scoring";
import type { QuizDefinition } from "@/lib/quiz/types";

const baseQuiz: QuizDefinition = {
  title: "Test Quiz",
  description: "desc",
  topic: "topic",
  quizType: "personality",
  tone: "funny",
  customTone: null,
  visibility: "private",
  questionCount: 5,
  definitionVersion: 1,
  outcomeCategories: [
    {
      key: "cat",
      order: 0,
      label: "Cat",
      emoji: "🐱",
      iconName: "Cat",
      shortDescription: "A",
      longDescription: "You are {label}.",
    },
    {
      key: "dog",
      order: 1,
      label: "Dog",
      emoji: "🐶",
      iconName: "Dog",
      shortDescription: "B",
      longDescription: "You are {label}.",
    },
  ],
  triviaTiers: [],
  questions: [
    {
      key: "q_mcq",
      order: 0,
      type: "mcq",
      prompt: "MCQ?",
      config: {},
      options: [
        { key: "a", label: "A", order: 0, weights: { cat: 1 } },
        { key: "b", label: "B", order: 1, weights: { dog: 1 } },
      ],
    },
    {
      key: "q_yes",
      order: 1,
      type: "yes_no",
      prompt: "Yes?",
      config: {},
      options: [
        { key: "yes", label: "Yes", order: 0, weights: { cat: 1 } },
        { key: "no", label: "No", order: 1, weights: { dog: 1 } },
      ],
    },
    {
      key: "q_slider",
      order: 2,
      type: "slider",
      prompt: "Slider?",
      config: { scaleMin: 1, scaleMax: 5 },
      options: [
        { key: "1", label: "1", order: 0, weights: { dog: 1 } },
        { key: "5", label: "5", order: 1, weights: { cat: 1 } },
      ],
    },
    {
      key: "q_scale",
      order: 3,
      type: "scale",
      prompt: "Scale?",
      config: { scaleMin: 1, scaleMax: 10 },
      options: [
        { key: "1", label: "1", order: 0, weights: { dog: 1 } },
        { key: "10", label: "10", order: 1, weights: { cat: 1 } },
      ],
    },
    {
      key: "q_multi",
      order: 4,
      type: "multi_select",
      prompt: "Multi?",
      config: {},
      options: [
        { key: "m1", label: "M1", order: 0, weights: { cat: 0.5 } },
        { key: "m2", label: "M2", order: 1, weights: { cat: 0.5 } },
        { key: "m3", label: "M3", order: 2, weights: { dog: 1 } },
      ],
    },
  ],
};

describe("computeQuizResult", () => {
  it("scores personality quiz across all five question types", () => {
    const result = computeQuizResult(baseQuiz, [
      { questionKey: "q_mcq", value: "a" },
      { questionKey: "q_yes", value: "yes" },
      { questionKey: "q_slider", value: 5 },
      { questionKey: "q_scale", value: 10 },
      { questionKey: "q_multi", value: ["m1", "m2"] },
    ]);

    expect(result.quizType).toBe("personality");
    if (result.quizType !== "personality") {
      throw new Error("Expected personality result");
    }
    expect(result.primaryCategoryKey).toBe("cat");
    expect(result.normalizedScores.cat).toBe(1);
  });

  it("scores trivia quiz with strict multi-select correctness", () => {
    const trivia: QuizDefinition = {
      ...baseQuiz,
      quizType: "trivia",
      outcomeCategories: [],
      triviaTiers: [
        { order: 0, minScore: 0, maxScore: 2, label: "Warm-up", description: "desc" },
        { order: 1, minScore: 3, maxScore: 5, label: "Legend", description: "desc" },
      ],
      questions: baseQuiz.questions.map((question) => ({
        ...question,
        options: question.options.map((option, index) => ({
          ...option,
          isCorrect: index === 0,
          weights: undefined,
        })),
      })),
    };

    const result = computeQuizResult(trivia, [
      { questionKey: "q_mcq", value: "a" },
      { questionKey: "q_yes", value: "yes" },
      { questionKey: "q_slider", value: 1 },
      { questionKey: "q_scale", value: 1 },
      { questionKey: "q_multi", value: ["m1", "m2"] },
    ]);

    expect(result.quizType).toBe("trivia");
    if (result.quizType !== "trivia") {
      throw new Error("Expected trivia result");
    }
    expect(result.correctCount).toBe(4);
    expect(result.tier.label).toBe("Legend");
  });
});
