export type Mark = "correct" | "present" | "miss";

// A tile describes one guess. A key remembers the best clue across all guesses.
export function strongestMark(previous: string | undefined, next: Mark): Mark {
  if (previous === "correct" || next === "correct") return "correct";
  if (previous === "present" || next === "present") return "present";
  return "miss";
}
