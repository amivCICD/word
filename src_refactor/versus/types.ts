import type { Mark } from "../shared/marks";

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
  ranks: Record<string, number>;
};

export type VersusRoomSnapshot = {
  roomId: string;
  hostPlayerId: string;
  playerCount: number;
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
  | { type: "removeSeat"; roundNumber: number; playerCount: number; status: VersusRoomSnapshot["status"]; targetPlayerId?: string }
  | { type: "guess"; roundNumber: number; attempt: number; guess: string };
