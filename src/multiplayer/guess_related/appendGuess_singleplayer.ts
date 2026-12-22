import { strongestMark, type Mark } from "../../../src_refactor/shared/marks.ts";

function evaluateGuess(guess: string, answer: string[]): Mark[] {
    // Only unmatched copies can produce yellow tiles, one per copy from left to right.
    const remaining = new Map<string, number>();
    answer.forEach((letter, i) => {
        if (letter !== guess[i]) remaining.set(letter, (remaining.get(letter) ?? 0) + 1);
    });

    return Array.from(guess, (letter, i) => {
        if (letter === answer[i]) return "correct";
        const count = remaining.get(letter) ?? 0;
        if (!count) return "miss";
        remaining.set(letter, count - 1);
        return "present";
    });
}

export async function appendGuess(tiles: HTMLElement[], guess: string, answer: string[], signal: AbortSignal) {
    const marks = evaluateGuess(guess, answer);
    const keys = Array.from(document.querySelectorAll<HTMLElement>(".kbd"));

    for (const [i, tile] of tiles.entries()) {
        tile.classList.add("box");
        await new Promise(resolve => setTimeout(resolve, 500));
        if (signal.aborted) return;

        tile.dataset.mark = marks[i];
        tile.classList.remove("box");
        const key = keys.find(key => key.textContent === guess[i]);
        if (key) key.dataset.mark = strongestMark(key.dataset.mark, marks[i]);
    }
}
