import { makeBoard } from "./board";
import type { Player, Results, Score, VersusRoomSnapshot } from "./types";

export function el<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

function element(tag: string, className: string, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function formatTime(millis: number, precise = false) {
  const seconds = Math.floor(millis / 1000);
  const minutes = Math.floor(seconds / 60);
  const fraction = precise ? `.${String(millis % 1000).padStart(3, "0")}` : "";
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}${fraction}`;
}

function playerCard(player: Player | undefined, mine: boolean, active: boolean) {
  const card = element("div", `player${mine ? " me" : ""}`);
  if (!player) {
    card.classList.add("empty-seat");
    card.append(element("b", "avatar", "?"), element("strong", "name", "Opponent"), element("span", "seat-state", "Waiting to join"));
    return card;
  }
  const name = element("strong", "name", player.username);
  name.title = player.username;
  const line = element("div", "player-name");
  line.append(name);
  if (mine) line.append(element("span", "you", "You"));

  if (!active) {
    const avatar = element("b", "avatar", Array.from(player.username)[0].toUpperCase());
    avatar.setAttribute("aria-hidden", "true");
    card.append(avatar);
  }
  card.append(line);
  const progress = player.finished ? "Finished" : `${player.guesses}/6 guesses`;
  const status = !player.connected ? "Away" : active ? progress : player.ready ? "✓ Ready" : "Not ready";
  const done = player.connected && (active ? player.finished : player.ready);
  card.append(element("span", `seat-state${done ? " ready" : ""}`, status));
  if (player.totalWins && !active) {
    card.append(element("span", "wins", `${player.totalWins} ${player.totalWins === 1 ? "win" : "wins"}`));
  }
  card.dataset.playerId = player.playerId;
  return card;
}

const outcomes = {
  SOLVED: "Solved",
  OUT_OF_GUESSES: "Out of guesses",
  FORFEIT: "Forfeited",
  WON_BY_FORFEIT: "Won by forfeit",
};

function showResults(results: Results) {
  const { scores, winnerPlayerId, word } = results;
  const winner = scores.find(score => score.playerId === winnerPlayerId);
  const heading = element("h2", "winner", winner ? `${winner.username} wins!` : "It’s a draw!");
  const answer = element("div", "answer");
  answer.append(element("span", "", "The word was "), element("strong", "", word));
  const table = document.createElement("table");
  table.setAttribute("aria-label", "Round results");
  const head = table.createTHead().insertRow();
  head.append(element("th", "", "Results"));
  for (const score of scores) {
    const column = element("th", score === winner ? "top-score" : "", score.username);
    column.append(element("small", "", outcomes[score.outcome]));
    head.append(column);
  }
  const body = table.createTBody();
  function row(title: string, value: (score: Score) => string, bonus?: (score: Score) => number) {
    const tr = body.insertRow();
    tr.append(element("th", "", title));
    for (const score of scores) {
      const cell = tr.insertCell();
      cell.textContent = value(score);
      if (bonus) cell.append(element("small", "", `+${bonus(score)} pts`));
    }
  }
  row("Time", score => formatTime(score.elapsedMillis, true), score => score.timePoints);
  row("Letters correct", score => `${score.correctLetters}/5`, score => score.letterPoints);
  row("Guesses", score => `${score.guesses}/6`, score => score.guessPoints);
  row("Solve bonus", score => `+${score.solvePoints} pts`);
  row("Total", score => `${score.points} pts`);

  const compare = element("details", "comparison");
  const boards = element("div", "boards");
  for (const score of scores) {
    const preview = element("div", "mini-board");
    const column = element("div", "");
    makeBoard(preview, score.rows);
    column.append(element("strong", "name", score.username), preview);
    boards.append(column);
  }
  compare.append(element("summary", "", "Compare boards"), boards);
  el("results").replaceChildren(heading, answer, table, compare);
}

export function renderRoom(snapshot: VersusRoomSnapshot, me: Player, opponent: Player | undefined) {
  const active = snapshot.status === "ROUND_ACTIVE";
  const countdown = snapshot.status === "COUNTDOWN";
  const results = snapshot.results;
  const roundNumber = snapshot.roundNumber + (countdown && results ? 1 : 0);
  el("room").dataset.phase = snapshot.status;
  el("roomContent").hidden = false;
  el("roundLabel").textContent = `Round ${roundNumber}${active ? " · " + snapshot.roomId : ""}`;
  el("roomCode").textContent = snapshot.roomId;
  el("share").hidden = active || (results !== null && Boolean(opponent));
  el("race").hidden = !active;
  el("readyArea").hidden = active;
  el("keyboard").hidden = !active || me.finished;
  el("versus-rename-btn").hidden = active || Boolean(results);
  el("results").hidden = !results || countdown;
  el("players").hidden = Boolean(results) && !countdown && Boolean(opponent);
  el("players").replaceChildren(playerCard(me, true, active), playerCard(opponent, false, active));

  if (active) {
    const solved = snapshot.rows.some(row => row.cells.every(cell => cell.status === "correct"));
    el("versus-board-status").textContent = me.finished
      ? solved ? "Solved!" : "Out of guesses"
      : `Guess ${me.guesses + 1} of 6`;
    el("waiting").textContent = me.finished ? `Waiting for ${opponent?.username} to finish…` : "";
    return;
  }

  if (results && !countdown && el("results").dataset.round !== String(snapshot.roundNumber)) {
    showResults(results);
    el("results").dataset.round = String(snapshot.roundNumber);
  }
  const button = el<HTMLButtonElement>("versus-ready-btn");
  button.textContent = me.ready ? "Unready" : results && opponent ? "Ready for rematch" : "Ready";
  button.classList.toggle("secondary", me.ready);
  button.classList.toggle("primary", !me.ready);
  button.setAttribute("aria-pressed", String(me.ready));
  if (!countdown) {
    el("readyStatus").textContent = !opponent ? "Share the link or code to invite a friend."
      : !opponent.connected ? `${opponent.username} is away. Waiting for them to return.`
      : me.ready ? `Waiting for ${opponent.username} to get ready…`
      : opponent.ready ? `${opponent.username} is ready!`
      : results ? "Both ready for another round?" : "The countdown starts when you’re both ready.";
  }
}
