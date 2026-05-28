import type { CreateQuizInput } from "@/lib/quiz/types";

function toneGuidance(input: CreateQuizInput): string {
  if (input.tone === "earnest") {
    return "Tone: earnest — clear, informative, respectful wording in questions and results.";
  }
  if (input.tone === "funny") {
    return "Tone: funny — playful humor, witty options, entertaining result copy (not mean-spirited).";
  }
  return `Tone: custom — follow this style closely: ${input.customTone ?? "creative and engaging"}. Custom can be romantic/suggestive but never explicit or unsafe.`;
}

export function buildQuizPrompt(input: CreateQuizInput): string {
  const outcomeHintLine = input.outcomeHint
    ? `Outcome hint from user: ${input.outcomeHint}`
    : "Outcome hint: infer a fitting result structure from topic and quiz type.";

  const modeBlock =
    input.quizType === "personality"
      ? [
          "Personality mode requirements:",
          "- Include 3-6 outcomeCategories with distinct ids, label, emoji, iconName (PascalCase Lucide name, e.g. PawPrint), shortDescription, longDescriptionTemplate.",
          "- longDescriptionTemplate may use {label} placeholder for the winning category.",
          "- Every option must include weightEntries: [{ categoryId, value }] where categoryId matches an outcome category id and value is 0-1.",
          "- Distribute weights so multiple categories can win depending on answers.",
        ]
      : [
          "Trivia mode requirements:",
          "- Include triviaTiers covering scores 0 through question count with non-overlapping minScore/maxScore ranges.",
          "- Each tier needs a fun label and description.",
          "- Mark exactly one correct option for mcq/yes_no/scale/slider; for multi_select mark all correct options.",
          "- Do not include outcomeCategories or weightEntries.",
        ];

  const copyBlock = [
    "Copy length (important — write richly, not telegraphic):",
    "- title: punchy but complete (roughly 6–14 words).",
    "- description: 2–4 full sentences that set mood and explain what players will discover.",
    "- mcq: prompt is 1–3 sentences with context; each option label is a full phrase or short paragraph (about 12–35 words), not one-word answers.",
    "- yes_no: prompt is 1–2 sentences; option labels must be expressive full sentences (about 10–30 words each), never bare \"Yes\" / \"No\".",
    "- multi_select: prompt explains what to pick; 4–6 options when possible; each label 12–35 words with distinct flavor.",
    "- scale / slider: prompt 1–2 sentences; scaleLabels.min and scaleLabels.max are each 1–2 vivid sentences for the extremes; option labels along the range are descriptive (not only numbers).",
    "- Personality: shortDescription 1–2 sentences; longDescriptionTemplate 3–6 sentences (may use {label}).",
    "- Trivia: each triviaTiers.description is 2–4 sentences with personality, not a single line.",
    "- Avoid explicit unsafe content; humor and detail are encouraged.",
  ];

  return [
    "You are generating a complete quiz. Output JSON only matching the response schema.",
    "Hard requirements:",
    "- Output valid JSON matching schema exactly.",
    `- quizType must be "${input.quizType}".`,
    `- Return exactly ${input.questionCount} questions.`,
    "- Mix question types (mcq, yes_no, scale, slider, multi_select) when it fits the topic; prefer variety over forcing every type.",
    "- Every question option id must be stable and unique within its question.",
    "- For scale/slider questions: set scaleMin, scaleMax, scaleLabels {min,max}, and options whose ids/labels represent points along that range with appropriate weights or correctness.",
    ...copyBlock,
    toneGuidance(input),
    ...modeBlock,
    "",
    `Topic: ${input.topic}`,
    outcomeHintLine,
  ].join("\n");
}
