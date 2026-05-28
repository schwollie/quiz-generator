export function formatQuizTypeLabel(quizType: "personality" | "trivia"): string {
  if (quizType === "personality") {
    return "Personality";
  }
  return "Knowledge";
}

export function formatQuizTypeDescription(quizType: "personality" | "trivia"): string {
  if (quizType === "personality") {
    return "No single right answer — your choices add up to an outcome (e.g. which animal you are).";
  }
  return "Knowledge quiz — most questions have one correct answer; you get a score like 7/10.";
}
