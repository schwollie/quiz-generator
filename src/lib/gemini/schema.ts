export const quizResponseSchema = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "Quiz title, about 6–14 words.",
    },
    description: {
      type: "string",
      description: "Intro copy: 2–4 full sentences.",
    },
    quizType: { type: "string", enum: ["personality", "trivia"] },
    tone: { type: "string" },
    questions: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          type: { type: "string", enum: ["mcq", "yes_no", "scale", "slider", "multi_select"] },
          prompt: {
            type: "string",
            description:
              "Question text: 1–3 sentences for mcq/multi_select; 1–2 for yes_no/scale/slider. Scene-setting, not a one-liner.",
          },
          options: {
            type: "array",
            minItems: 2,
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                label: {
                  type: "string",
                  description:
                    "Answer label: full phrase or short paragraph (about 10–35 words). For yes_no, never use bare Yes/No.",
                },
                weightEntries: {
                  type: "array",
                  description:
                    "Personality mode: category weights for this option. Use outcome category ids.",
                  items: {
                    type: "object",
                    properties: {
                      categoryId: { type: "string" },
                      value: { type: "number" },
                    },
                    required: ["categoryId", "value"],
                  },
                },
                isCorrect: { type: "boolean" },
              },
              required: ["id", "label"],
            },
          },
          scaleMin: { type: "number" },
          scaleMax: { type: "number" },
          scaleLabels: {
            type: "object",
            properties: {
              min: {
                type: "string",
                description: "Low-end label: 1–2 vivid sentences describing the minimum pole.",
              },
              max: {
                type: "string",
                description: "High-end label: 1–2 vivid sentences describing the maximum pole.",
              },
            },
            required: ["min", "max"],
          },
        },
        required: ["id", "type", "prompt", "options"],
      },
    },
    outcomeCategories: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          label: { type: "string" },
          emoji: { type: "string" },
          iconName: { type: "string" },
          shortDescription: {
            type: "string",
            description: "Outcome teaser: 1–2 sentences.",
          },
          longDescriptionTemplate: {
            type: "string",
            description: "Outcome reveal: 3–6 sentences; may include {label}.",
          },
        },
        required: ["id", "label", "emoji", "iconName", "shortDescription", "longDescriptionTemplate"],
      },
    },
    triviaTiers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          minScore: { type: "number" },
          maxScore: { type: "number" },
          label: { type: "string" },
          description: {
            type: "string",
            description: "Tier feedback: 2–4 full sentences.",
          },
        },
        required: ["minScore", "maxScore", "label", "description"],
      },
    },
  },
  required: ["title", "description", "quizType", "tone", "questions"],
} as const;

export type GeminiQuizResponse = {
  title: string;
  description: string;
  quizType: "personality" | "trivia";
  tone: string;
  questions: Array<{
    id: string;
    type: "mcq" | "yes_no" | "scale" | "slider" | "multi_select";
    prompt: string;
    options: Array<{
      id: string;
      label: string;
      weightEntries?: Array<{ categoryId: string; value: number }>;
      weights?: Record<string, number>;
      isCorrect?: boolean;
    }>;
    scaleMin?: number;
    scaleMax?: number;
    scaleLabels?: {
      min: string;
      max: string;
    };
  }>;
  outcomeCategories?: Array<{
    id: string;
    label: string;
    emoji: string;
    iconName: string;
    shortDescription: string;
    longDescriptionTemplate: string;
  }>;
  triviaTiers?: Array<{
    minScore: number;
    maxScore: number;
    label: string;
    description: string;
  }>;
};
