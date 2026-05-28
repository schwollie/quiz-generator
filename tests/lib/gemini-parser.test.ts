import { describe, expect, it } from "vitest";
import { parseGeminiQuizResponse } from "@/lib/gemini/parser";
import type { CreateQuizInput } from "@/lib/quiz/types";

const baseInput: CreateQuizInput = {
  topic: "Cities",
  tone: "funny",
  customTone: null,
  questionCount: 2,
  quizType: "personality",
  outcomeHint: null,
  visibility: "private",
};

describe("parseGeminiQuizResponse", () => {
  it("normalizes a personality response", () => {
    const parsed = parseGeminiQuizResponse(
      {
        title: "City Soul Quiz",
        description: "desc",
        quizType: "personality",
        tone: "funny",
        questions: [
          {
            id: "Q1",
            type: "mcq",
            prompt: "Pick one",
            options: [
              { id: "A", label: "A", weights: { Cat: 1 } },
              { id: "B", label: "B", weights: { Dog: 1 } },
            ],
          },
          {
            id: "Q2",
            type: "yes_no",
            prompt: "Yes?",
            options: [
              { id: "YES", label: "Yes", weights: { Cat: 1 } },
              { id: "NO", label: "No", weights: { Dog: 1 } },
            ],
          },
        ],
        outcomeCategories: [
          {
            id: "Cat",
            label: "Cat",
            emoji: "🐱",
            iconName: "Cat",
            shortDescription: "x",
            longDescriptionTemplate: "You are {label}",
          },
          {
            id: "Dog",
            label: "Dog",
            emoji: "🐶",
            iconName: "Dog",
            shortDescription: "y",
            longDescriptionTemplate: "You are {label}",
          },
        ],
      },
      baseInput,
    );

    expect(parsed.questions).toHaveLength(2);
    expect(parsed.outcomeCategories).toHaveLength(2);
    expect(parsed.questions[0].key).toBe("q1");
  });

  it("normalizes weightEntries arrays from Gemini schema output", () => {
    const parsed = parseGeminiQuizResponse(
      {
        title: "City Soul Quiz",
        description: "desc",
        quizType: "personality",
        tone: "funny",
        questions: [
          {
            id: "Q1",
            type: "mcq",
            prompt: "Pick one",
            options: [
              {
                id: "A",
                label: "A",
                weightEntries: [{ categoryId: "Cat", value: 1 }],
              },
              {
                id: "B",
                label: "B",
                weightEntries: [{ categoryId: "Dog", value: 0.8 }],
              },
            ],
          },
          {
            id: "Q2",
            type: "yes_no",
            prompt: "Yes?",
            options: [
              {
                id: "YES",
                label: "Yes",
                weightEntries: [{ categoryId: "Cat", value: 1 }],
              },
              {
                id: "NO",
                label: "No",
                weightEntries: [{ categoryId: "Dog", value: 1 }],
              },
            ],
          },
        ],
        outcomeCategories: [
          {
            id: "Cat",
            label: "Cat",
            emoji: "🐱",
            iconName: "Cat",
            shortDescription: "x",
            longDescriptionTemplate: "You are {label}",
          },
          {
            id: "Dog",
            label: "Dog",
            emoji: "🐶",
            iconName: "Dog",
            shortDescription: "y",
            longDescriptionTemplate: "You are {label}",
          },
        ],
      },
      baseInput,
    );

    expect(parsed.questions[0].options[0].weights?.cat).toBe(1);
  });

  it("throws when wrong question count is returned", () => {
    expect(() =>
      parseGeminiQuizResponse(
        {
          title: "City Soul Quiz",
          description: "desc",
          quizType: "personality",
          tone: "funny",
          questions: [
            {
              id: "Q1",
              type: "mcq",
              prompt: "Pick one",
              options: [
                { id: "A", label: "A", weights: { Cat: 1 } },
                { id: "B", label: "B", weights: { Dog: 1 } },
              ],
            },
          ],
          outcomeCategories: [
            {
              id: "Cat",
              label: "Cat",
              emoji: "🐱",
              iconName: "Cat",
              shortDescription: "x",
              longDescriptionTemplate: "You are {label}",
            },
            {
              id: "Dog",
              label: "Dog",
              emoji: "🐶",
              iconName: "Dog",
              shortDescription: "y",
              longDescriptionTemplate: "You are {label}",
            },
          ],
        },
        baseInput,
      ),
    ).toThrow("expected 2");
  });
});
