import { element, playerCard } from "../shared/roomElements";
import { makeBoard } from "./board";
import type { Player, Results, Score, VersusRoomSnapshot } from "./types";

export function el<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

export function formatTime(millis: number, precise = false) {
  const seconds = Math.floor(millis / 1000);
  const minutes = Math.floor(seconds / 60);
  const fraction = precise ? `.${String(millis % 1000).padStart(3, "0")}` : "";
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}${fraction}`;
}

const outcomes = {
  SOLVED: "Solved",
  OUT_OF_GUESSES: "Out of guesses",
  FORFEIT: "Forfeited",
  WON_BY_FORFEIT: "Won by forfeit",
};

function headToHead({ scores, winnerPlayerId }: Results) {
  const table = document.createElement("table");
  table.setAttribute("aria-label", "Round results");
  const head = table.createTHead().insertRow();
  head.append(element("th", "", "Results"));
  for (const score of scores) {
    const column = element("th", score.playerId === winnerPlayerId ? "top-score" : "", score.username);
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

  return table;
}

function leaderboard({ scores, ranks }: Results) {
  const standings = element("ol", "leaderboard");
  standings.setAttribute("aria-label", "Round standings");
  for (const score of scores) {
    const rank = ranks[score.playerId];
    const item = element("li", rank === 1 ? "top-score" : "");
    const heading = element("div", "standing");
    heading.append(
      element("span", "place", rank ? `#${rank}` : "—"),
      element("strong", "name", score.username),
      element("strong", "total", `${score.points} pts`),
    );
    const stats = element("div", "standing-stats");
    stats.append(element("span", "", outcomes[score.outcome]), element("span", "", formatTime(score.elapsedMillis, true)),
      element("span", "", `${score.correctLetters}/5 correct`), element("span", "", `${score.guesses}/6 guesses`));
    item.append(heading, stats);
    standings.append(item);
  }
  return standings;
}

function showResults(results: Results) {
  const { scores, winnerPlayerId, word, ranks } = results;
  const winner = scores.find(score => score.playerId === winnerPlayerId);
  const tied = scores.filter(score => ranks[score.playerId] === 1).map(score => score.username);
  const heading = element("h2", "winner", winner ? `${winner.username} wins!`
    : scores.length === 2 ? "It’s a draw!" : `Tied for first — ${tied.join(", ")}`);
  const answer = element("div", "answer");
  answer.append(element("span", "", "The word was "), element("strong", "", word));
  const standings = scores.length === 2 ? headToHead(results) : leaderboard(results);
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
  el("results").replaceChildren(heading, answer, standings, compare);
}

export function renderPlayers(snapshot: VersusRoomSnapshot, me: Player, active: boolean) {
  const grid = el("players");
  const others = snapshot.players.filter(p => p.playerId !== me.playerId);
  const cards = [me, ...others].map(player => {
    const progress = player.finished ? "Finished" : `${player.guesses}/6 guesses`;
    const status = !player.connected ? "Away" : active ? progress : player.ready ? "✓ Ready" : "Not ready";
    const done = player.connected && (active ? player.finished : player.ready);
    const mine = player.playerId === me.playerId;
    const card = playerCard(player, mine, status, done);
    if (player.playerId === snapshot.hostPlayerId && !active) {
      if (mine) card.querySelector(".you")!.textContent = "You · Host";
      else card.querySelector(".player-name")!.append(element("span", "you", "Host"));
    }
    if (player.totalWins && !active) {
      card.append(element("span", "wins", `${player.totalWins} ${player.totalWins === 1 ? "win" : "wins"}`));
    }
    return card;
  });
  while (!active && cards.length < snapshot.playerCount) {
    const card = element("div", "player empty-seat");
    card.append(element("strong", "name", "Open seat"), element("span", "seat-state", "Waiting to join"));
    cards.push(card);
  }
  grid.dataset.count = String(cards.length);
  grid.replaceChildren(...cards);
  return others;
}

function readyMessage(snapshot: VersusRoomSnapshot, me: Player, others: Player[]) {
  const open = snapshot.playerCount - snapshot.players.length;
  const away = others.filter(p => !p.connected);
  const pending = others.filter(p => !p.ready);
  if (open) {
    return snapshot.playerCount === 2 ? "Share the link or code to invite a friend."
      : `Waiting for ${open} more ${open === 1 ? "player" : "players"} to join.`;
  }
  if (away.length) return away.length === 1 ? `${away[0].username} is away. Waiting for them to return.`
    : `Waiting for ${away.length} players to return.`;
  if (me.ready && pending.length === 1) return `Waiting for ${pending[0].username} to get ready…`;
  if (!me.ready && others.length === 1 && others[0].ready) return `${others[0].username} is ready!`;
  const ready = snapshot.players.filter(p => p.ready).length;
  if (ready) return `${ready} of ${snapshot.playerCount} ready`;
  return snapshot.results ? "Ready for another round?" : "The countdown starts when everyone is ready.";
}

export function renderRoom(snapshot: VersusRoomSnapshot, me: Player) {
  const active = snapshot.status === "ROUND_ACTIVE";
  const others = renderPlayers(snapshot, me, active);
  const countdown = snapshot.status === "COUNTDOWN";
  const results = snapshot.results;
  const full = snapshot.players.length === snapshot.playerCount;
  const roundNumber = snapshot.roundNumber + (countdown && results ? 1 : 0);
  const seats = `${snapshot.players.length}/${snapshot.playerCount} players`;
  const label = active ? snapshot.roomId : results && !countdown ? `${results.scores.length} players` : seats;
  el("room").dataset.phase = snapshot.status;
  el("roomContent").hidden = false;
  el("roundLabel").textContent = `Round ${roundNumber} · ${label}`;
  el("roomCode").textContent = snapshot.roomId;
  el("share").hidden = active || countdown || (results !== null && full);
  el("race").hidden = !active;
  el("readyArea").hidden = active;
  el("keyboard").hidden = !active || me.finished;
  el("versus-rename-btn").hidden = active || Boolean(results);
  el("results").hidden = !results || countdown;
  el("players").hidden = Boolean(results) && !countdown && full && snapshot.playerCount === 2;
  el("rematchHeading").hidden = !results || countdown || el("players").hidden;
  el("rematchHeading").textContent = `Next round · ${seats}`;

  if (active) {
    const solved = snapshot.rows.some(row => row.cells.every(cell => cell.status === "correct"));
    el("versus-board-status").textContent = me.finished
      ? solved ? "Solved!" : "Out of guesses"
      : `Guess ${me.guesses + 1} of 6`;
    const pending = others.filter(p => !p.finished);
    const waitingFor = pending.length === 1 ? pending[0].username : `${pending.length} players`;
    el("waiting").textContent = me.finished ? `Waiting for ${waitingFor} to finish…` : "";
    return;
  }

  if (results && !countdown && el("results").dataset.round !== String(snapshot.roundNumber)) {
    showResults(results);
    el("results").dataset.round = String(snapshot.roundNumber);
  }
  const button = el<HTMLButtonElement>("versus-ready-btn");
  button.textContent = me.ready ? "Unready" : results && full ? "Ready for rematch" : "Ready";
  button.setAttribute("aria-pressed", String(me.ready));
  if (!countdown) el("readyStatus").textContent = readyMessage(snapshot, me, others);
}
