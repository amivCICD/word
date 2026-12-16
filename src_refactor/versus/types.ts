export type Mark = "correct" | "present" | "miss";
export type BoardRow = { cells: { letter: string; status: Mark }[] };

export type Player = {
  playerId: string;
  username: string;
  connected: boolean;
  ready: boolean;
  guesses: number;
  finished: boolean;
  elapsedMillis: number | null;
  totalWins: number;
};

export type Score = {
  playerId: string;
  username: string;
  outcome: "SOLVED" | "OUT_OF_GUESSES" | "FORFEIT" | "WON_BY_FORFEIT";
  elapsedMillis: number;
  guesses: number;
  correctLetters: number;
  letterPoints: number;
  solvePoints: number;
  guessPoints: number;
  timePoints: number;
  points: number;
  rows: BoardRow[];
};

export type Results = {
  word: string;
  winnerPlayerId: string | null;
  scores: Score[];
};

export type VersusRoomSnapshot = {
  roomId: string;
  status: "LOBBY" | "COUNTDOWN" | "ROUND_ACTIVE" | "ROUND_COMPLETE";
  roundNumber: number;
  serverNow: number;
  startsAt: number;
  players: Player[];
  rows: BoardRow[];
  results: Results | null;
};

export type GameEvent =
  | { type: "roomState"; snapshot: VersusRoomSnapshot }
  | { type: "error"; message: string };

export type GameAction =
  | { type: "ready"; roundNumber: number; ready: boolean }
  | { type: "rename"; username: string }
  | { type: "guess"; roundNumber: number; attempt: number; guess: string };
