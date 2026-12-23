type RevealTile = (tile: HTMLElement, column: number) => void;

// Use the original single-player .box rotation and reveal one clue every half second.
export async function revealRow(tiles: HTMLElement[], signal: AbortSignal, reveal: RevealTile) {
  const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const [column, tile] of tiles.entries()) {
    if (signal.aborted) return;
    if (animate) {
      tile.classList.add("box");
      await new Promise(resolve => window.setTimeout(resolve, 500));
      if (signal.aborted) return;
      tile.classList.remove("box");
    }
    reveal(tile, column);
  }
}

// A new draft, vote or opponent update can arrive while a submitted row is turning.
// Keep those tiles unmarked until their own reveal, without blocking the next guess.
export function createReveals() {
  const pending = new Set<HTMLElement>();
  let round = new AbortController();
  let finished = Promise.resolve();

  function start(tiles: HTMLElement[], reveal: RevealTile) {
    tiles.forEach(tile => pending.add(tile));
    const row = revealRow(tiles, round.signal, (tile, column) => {
      pending.delete(tile);
      reveal(tile, column);
    });
    finished = Promise.all([finished, row]).then(() => {});
  }

  function reset() {
    round.abort();
    round = new AbortController();
    pending.forEach(tile => tile.classList.remove("box"));
    pending.clear();
    finished = Promise.resolve();
  }

  return {
    start, reset,
    pending: (tile: HTMLElement) => pending.has(tile),
    get active() { return pending.size > 0; },
    get finished() { return finished; },
  };
}
