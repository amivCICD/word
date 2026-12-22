import { strongestMark, type Mark } from "../shared/marks";
import { createReveals } from "../shared/reveal";
import type { BoardRow } from "./types";

const WORD_LENGTH = 5;
const MAX_ROWS = 6;
const label = { miss: "absent", present: "wrong position", correct: "correct" };

export function makeBoard(container: HTMLElement, rows: BoardRow[] = []) {
  const tiles: HTMLElement[] = [];
  for (let i = 0; i < MAX_ROWS * WORD_LENGTH; i++) {
    const tile = document.createElement("span");
    tile.className = "word-row bg-black text-pink-300";
    const row = Math.floor(i / WORD_LENGTH);
    const column = i % WORD_LENGTH;
    const cell = rows[row]?.cells[column];
    if (cell) setTile(tile, cell.letter, cell.status);
    if (container.id === "versus-board") tile.id = `cell-${row}-${column}`;
    container.append(tile);
    tiles.push(tile);
  }
  return tiles;
}

function setTile(tile: HTMLElement, letter: string, mark?: Mark) {
  if (tile.textContent === letter && tile.dataset.mark === mark) return;
  tile.textContent = letter;
  if (mark) tile.dataset.mark = mark;
  else delete tile.dataset.mark;
  tile.setAttribute("aria-label", mark ? `${letter}, ${label[mark]}` : letter || "empty");
}

function makeKeyboard(onKey: (key: string) => void) {
  const keyboard = document.getElementById("keyboard")!;
  const buttons = new Map<string, HTMLButtonElement>();
  for (const keys of [[..."QWERTYUIOP"], [..."ASDFGHJKL"], ["ENTER", ..."ZXCVBNM", "BACKSPACE"]]) {
    const row = document.createElement("div");
    row.className = "key-row";
    for (const key of keys) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.key = key;
      button.className = "kbd bg-black text-pink-200";
      if (key.length === 1) button.classList.add("kbd-xl");
      else button.id = key.toLowerCase();
      button.textContent = key === "BACKSPACE" ? "⤎" : key === "ENTER" ? "Enter" : key;
      button.setAttribute("aria-label", key === "BACKSPACE" ? "Backspace" : button.textContent);
      button.onclick = (event) => {
        if (event.detail) button.blur();
        onKey(key);
      };
      row.append(button);
      buttons.set(key, button);
    }
    keyboard.append(row);
  }
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || document.querySelector("dialog[open]")) return;
    const target = event.target as HTMLElement;
    if (target.closest("textarea, [contenteditable], input:not(#arrowBar)") || (event.key === "Enter" && target.closest("button, a, summary"))) return;
    const key = event.key.toUpperCase();
    if (!buttons.has(key) || keyboard.hidden || (event.repeat && key !== "BACKSPACE")) return;
    event.preventDefault();
    onKey(key);
  });
  return buttons;
}

export function createBoard(onKey: (key: string) => void) {
  const tiles = makeBoard(document.getElementById("versus-board")!);
  const buttons = makeKeyboard(onKey);
  const reveals = createReveals();

  function reveal(row: BoardRow, index: number) {
    const start = index * WORD_LENGTH;
    reveals.start(tiles.slice(start, start + WORD_LENGTH), (tile, column) => {
      const { letter, status } = row.cells[column];
      setTile(tile, letter, status);
      const key = buttons.get(letter)!;
      key.dataset.mark = strongestMark(key.dataset.mark, status);
    });
  }

  function draw(rows: BoardRow[], draft: string, playable: boolean) {
    const keyboard = new Map<string, Mark>();
    const current = rows.length * WORD_LENGTH + Math.min(draft.length, WORD_LENGTH - 1);
    tiles.forEach((tile, index) => {
      const row = Math.floor(index / WORD_LENGTH);
      const col = index % WORD_LENGTH;
      const cell = rows[row]?.cells[col];
      const mark = reveals.pending(tile) ? undefined : cell?.status;
      tile.classList.toggle("cursor-tile", playable && index === current);
      setTile(tile, cell?.letter ?? (row === rows.length ? draft[col] ?? "" : ""), mark);
      if (cell && mark) {
        keyboard.set(cell.letter, strongestMark(keyboard.get(cell.letter), mark));
      }
    });
    for (const [key, button] of buttons) {
      const mark = keyboard.get(key);
      button.disabled = !playable;
      if (mark) button.dataset.mark = mark;
      else delete button.dataset.mark;
    }
  }

  function reject(row: number) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    tiles.slice(row * WORD_LENGTH, (row + 1) * WORD_LENGTH).forEach(tile => {
      tile.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" },
        { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: 150, iterations: 2 });
    });
  }

  return { draw, reject, reveal, reset: reveals.reset, get finished() { return reveals.finished; } };
}
