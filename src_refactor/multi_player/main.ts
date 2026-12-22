import { chatMarkup, connectChat } from "../shared/chat";
import { strongestMark, type Mark } from "../shared/marks";
import { element, playerCard } from "../shared/roomElements";
import { connectSocket, forgetMember, getMember, rememberMember, type Membership } from "../shared/roomSocket";

type PlayerState = {
  playerId: string;
  username: string;
  connected: boolean;
  turnOrder: number;
  gameScore: number;
  totalScore: number;
};

type BoardCell = {
  letter: string;
  status: Mark | "empty";
};

type BoardRow = {
  cells: BoardCell[];
};

type RoomSnapshot = {
  roomId: string;
  roomName: string;
  status: string;
  wordLength: number;
  maxRows: number;
  players: PlayerState[];
  currentTurn: PlayerState | null;
  board: {
    activeRowIndex: number;
    rows: BoardRow[];
    keyboard: Record<string, string>;
  };
  revealedWord: string | null;
  wordDefinition: string[];
  resetConfirmedPlayerIds: string[];
};

type GameEventResponse = {
  type: "roomState" | "invalidGuess" | "noop";
  message: string | null;
  snapshot: RoomSnapshot;
  scoringUsername: string | null;
  pointsAwarded: number;
};

type GameEventPayload =
  | { type: "append"; letter: string }
  | { type: "backspace" | "submit" | "takeTurn" }
  | { type: "resetVote"; confirmed: boolean }
  | { type: "renameUser"; username: string };

declare const confetti: ((options: Record<string, unknown>) => void) | undefined;

const roomsUrl = "/api/rooms";
const app = document.getElementById("app");
const DEFAULT_KEYBOARD_CLASS = "kbd kbd-xl text-pink-200 bg-black";
const CONTROL_KEY_CLASS = "kbd text-pink-200 bg-black";
const USERNAME_MAX_LENGTH = 15;
const COPY_GAME_LINK = "Copy game link";

let chatSocket: ReturnType<typeof connectChat> | null = null;
let gameSocket: ReturnType<typeof connectSocket> | null = null;
let localPlayerId: string | null = null;
let gameplayReady = false;
let keyboardEffectsBound = false;
let gameplayInputBound = false;
let latestSnapshot: RoomSnapshot | null = null;
let revealAnimationChain = Promise.resolve();
let roomActionsBound = false;
let lastTerminalSignature: string | null = null;

function normalizeSnapshot(snapshot: RoomSnapshot): RoomSnapshot {
  return {
    ...snapshot,
    players: snapshot.players.map((player) => ({
      ...player,
      gameScore: typeof player.gameScore === "number" ? player.gameScore : 0,
      totalScore: typeof player.totalScore === "number" ? player.totalScore : 0,
    })),
    currentTurn: snapshot.currentTurn
      ? {
          ...snapshot.currentTurn,
          gameScore: typeof snapshot.currentTurn.gameScore === "number" ? snapshot.currentTurn.gameScore : 0,
          totalScore: typeof snapshot.currentTurn.totalScore === "number" ? snapshot.currentTurn.totalScore : 0,
        }
      : null,
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getRecentRoomName() {
  return localStorage.getItem("refactor-recent-room-name");
}

function setRecentRoom(roomId: string, roomName: string) {
  localStorage.setItem("refactor-recent-room", roomId);
  localStorage.setItem("refactor-recent-room-name", roomName);
}

function getRoomId() {
  const params = new URLSearchParams(window.location.search);
  return params.get("room");
}

function ensureLocalPlayer() {
  const stored = localStorage.getItem("refactor-chat-user");
  if (stored) {
    return JSON.parse(stored) as { username: string };
  }

  const user = {
    username: `Player${Math.floor(Math.random() * 900 + 100)}`,
  };
  localStorage.setItem("refactor-chat-user", JSON.stringify(user));
  return user;
}

function setLocalPlayerUsername(username: string) {
  const trimmedUsername = username.trim().slice(0, USERNAME_MAX_LENGTH);
  if (!trimmedUsername) {
    throw new Error("Username is required");
  }

  const updatedUser = { username: trimmedUsername };
  localStorage.setItem("refactor-chat-user", JSON.stringify(updatedUser));
  return updatedUser;
}

// Number only matching names in turn order. The saved username stays unchanged.
function displayName(playerId: string, username: string) {
  const matches = latestSnapshot?.players.filter(player => player.username.toLowerCase() === username.toLowerCase());
  if (!matches || matches.length < 2) return username;
  const index = matches.findIndex(player => player.playerId === playerId);
  return index < 0 ? username : `${username} (${index + 1})`;
}

function roomChooserMarkup(defaultRoomName: string) {
  const currentUser = ensureLocalPlayer();
  const safeRoomName = escapeHtml(defaultRoomName);
  const recentRoomLabel = defaultRoomName
    ? `<p class="mt-2 text-sm italic text-black/70">Recent room: <span class="font-bold">${safeRoomName}</span></p>`
    : "";
  return `
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>
    <h1 class="game-title">WORDLE</h1>
    <section class="room-panel">
      <h2>Co-op</h2>
      <p class="subtitle">Create a room or enter a friend’s room name to join.</p>
      ${recentRoomLabel}
      <div class="room-fields">
        <label>Username
          <input id="username-input" autocomplete="nickname" value="${escapeHtml(currentUser.username)}"
            placeholder="Username" maxlength="${USERNAME_MAX_LENGTH}" />
        </label>
        <label>Room name
          <input id="room-id-input" value="${safeRoomName}" placeholder="Room name" maxlength="40" />
        </label>
        <button id="create-room-btn" class="btn bg-black text-pink-300">Create room</button>
        <button id="open-room-btn" class="btn bg-black text-pink-300">Join existing room</button>
      </div>
      <nav class="room-links">
        <a href="../multiplayer/" class="text-link">← Change mode</a>
        <a href="../multi_player_refactor/" class="text-link">Reset</a>
      </nav>
    </section>
  `;
}

function boardMarkup() {
  let markup = "";
  for (let rowIndex = 0; rowIndex < 6; rowIndex++) {
    for (let colIndex = 0; colIndex < 5; colIndex++) {
      markup += `
        <div
          id="cell-${rowIndex}-${colIndex}"
          class="word-row bg-black text-pink-300"
        ></div>
      `;
    }
  }
  return markup;
}

function gameMarkup() {
  return `
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>

    <header class="room-header">
      <h1 class="game-title">WORDLE</h1>
    </header>

    ${chatMarkup}
    <div id="gameConnection" role="status" class="bg-white text-black text-center"></div>

    <section class="coop-players">
      <h2 class="room-heading">Co-op</h2>
      <div id="playerQueue" class="player-grid" aria-label="Players" aria-live="polite"></div>
    </section>

    <div class="game-play">
      <div id="mainTainer" class="game-board">
        ${boardMarkup()}
      </div>

      <div class="game-keyboard">
        <div class="key-row">
          <kbd data-key="Q" class="${DEFAULT_KEYBOARD_CLASS}">Q</kbd>
          <kbd data-key="W" class="${DEFAULT_KEYBOARD_CLASS}">W</kbd>
          <kbd data-key="E" class="${DEFAULT_KEYBOARD_CLASS}">E</kbd>
          <kbd data-key="R" class="${DEFAULT_KEYBOARD_CLASS}">R</kbd>
          <kbd data-key="T" class="${DEFAULT_KEYBOARD_CLASS}">T</kbd>
          <kbd data-key="Y" class="${DEFAULT_KEYBOARD_CLASS}">Y</kbd>
          <kbd data-key="U" class="${DEFAULT_KEYBOARD_CLASS}">U</kbd>
          <kbd data-key="I" class="${DEFAULT_KEYBOARD_CLASS}">I</kbd>
          <kbd data-key="O" class="${DEFAULT_KEYBOARD_CLASS}">O</kbd>
          <kbd data-key="P" class="${DEFAULT_KEYBOARD_CLASS}">P</kbd>
        </div>
        <div class="key-row">
          <kbd data-key="A" class="${DEFAULT_KEYBOARD_CLASS}">A</kbd>
          <kbd data-key="S" class="${DEFAULT_KEYBOARD_CLASS}">S</kbd>
          <kbd data-key="D" class="${DEFAULT_KEYBOARD_CLASS}">D</kbd>
          <kbd data-key="F" class="${DEFAULT_KEYBOARD_CLASS}">F</kbd>
          <kbd data-key="G" class="${DEFAULT_KEYBOARD_CLASS}">G</kbd>
          <kbd data-key="H" class="${DEFAULT_KEYBOARD_CLASS}">H</kbd>
          <kbd data-key="J" class="${DEFAULT_KEYBOARD_CLASS}">J</kbd>
          <kbd data-key="K" class="${DEFAULT_KEYBOARD_CLASS}">K</kbd>
          <kbd data-key="L" class="${DEFAULT_KEYBOARD_CLASS}">L</kbd>
        </div>
        <div class="key-row">
          <kbd id="enter" class="${CONTROL_KEY_CLASS}">Enter</kbd>
          <kbd data-key="Z" class="${DEFAULT_KEYBOARD_CLASS}">Z</kbd>
          <kbd data-key="X" class="${DEFAULT_KEYBOARD_CLASS}">X</kbd>
          <kbd data-key="C" class="${DEFAULT_KEYBOARD_CLASS}">C</kbd>
          <kbd data-key="V" class="${DEFAULT_KEYBOARD_CLASS}">V</kbd>
          <kbd data-key="B" class="${DEFAULT_KEYBOARD_CLASS}">B</kbd>
          <kbd data-key="N" class="${DEFAULT_KEYBOARD_CLASS}">N</kbd>
          <kbd data-key="M" class="${DEFAULT_KEYBOARD_CLASS}">M</kbd>
          <kbd id="backspace" class="${CONTROL_KEY_CLASS}">&lBarr;</kbd>
        </div>
      </div>
    </div>

    <section id="gameStatusPanel" class="room-panel">
      <h2 id="gameStatusTitle">Restart game</h2>
      <div id="gameAnswer" hidden>
        <p><strong>Word:</strong> <span id="answerWord"></span></p>
        <p><strong>Definition:</strong> <span id="answerDefinition" class="italic"></span></p>
        <button id="review-scoreboard-btn" class="room-action btn bg-white text-black border border-black"
          aria-haspopup="dialog" aria-controls="gameOverModal">Review scoreboard</button>
      </div>
      <p id="restartStatus" role="status"></p>
      <button id="restart-vote-btn" class="room-action btn bg-black text-pink-300" aria-pressed="false" disabled>Vote to restart</button>
      <footer class="room-links">
        <button id="copy-room-link-btn" class="text-link">${COPY_GAME_LINK}</button>
        <button id="update-username-btn" class="text-link">Edit name</button>
        <button id="leave-room-btn" class="text-link">Leave room</button>
      </footer>
    </section>

    <dialog id="gameOverModal" class="modal text-black" aria-labelledby="gameOverModalTitle">
      <div class="modal-box bg-white border-4 border-pink-200">
        <h3 id="gameOverModalTitle" class="text-xl font-bold text-green-400">Game Over</h3>
        <p class="py-4">The word was: <span class="text-2xl sm:text-4xl text-pink-200 font-bold" id="gameOverWord"></span>!</p>
        <p class="text-lg font-bold text-green-400">Definition:</p>
        <p id="gameOverDefinition" class="py-1"></p>
        <div class="mt-4">
          <div class="font-bold text-black mb-2">Final Scores</div>
          <div id="modalScoreList" class="flex flex-col gap-2"></div>
        </div>
        <div class="mt-4">
          <div class="font-bold text-black mb-2">Restart Confirmations</div>
        <div id="modalResetVoteList" class="flex flex-col gap-2"></div>
        </div>
        <div class="mt-4 flex flex-col sm:flex-row gap-3">
          <label class="label cursor-pointer justify-start gap-4">
            <input id="modal-reset-vote-checkbox" type="checkbox" class="checkbox border-pink-300 [--chkbg:theme(colors.pink.300)] [--chkfg:black]" />
            <span class="label-text text-black">Vote To Restart Game</span>
          </label>
        </div>
        <div class="modal-action">
          <form method="dialog">
            <button class="btn bg-white text-black border-4 border-pink-200 hover:text-pink-200">Close</button>
          </form>
        </div>
      </div>
    </dialog>
  `;
}

function renderLanding(defaultRoomName = getRecentRoomName() ?? "") {
  if (!app) return;
  chatSocket?.stop();
  gameSocket?.stop();
  chatSocket = gameSocket = null;
  localPlayerId = null;
  lastTerminalSignature = null;
  latestSnapshot = null;
  app.className = "room-entry";
  app.innerHTML = roomChooserMarkup(defaultRoomName);
  bindLandingControls();
}

function renderGameShell() {
  if (!app) return;
  app.className = "coop-room";
  app.innerHTML = gameMarkup();
  bindKeyboardPressEffects();
  bindGameplayInput();
  bindRoomActions();
}

function renderError(message: string) {
  if (!app) return;
  app.className = "bg-transparent w-full min-h-screen sm:w-3/4 mx-auto p-4 sm:p-6";
  app.innerHTML = `
    <div class="bg-white/80 border border-red-600 rounded-md p-6 text-center text-black">
      <h1 class="text-xl font-bold text-red-600">Co-op</h1>
      <p class="mt-3">${escapeHtml(message)}</p>
      <div class="mt-6">
        <a href="../multi_player_refactor/" class="btn bg-black text-pink-300">Back to Co-op</a>
      </div>
    </div>
  `;
}

function applySnapshot(snapshot: RoomSnapshot, options?: { revealRowIndex?: number | null }) {
  const previousSnapshot = latestSnapshot;
  latestSnapshot = snapshot;
  clearPressedKeyboardHighlights();

  // A keystroke broadcasts a new board. Only announce player and vote changes.
  const playersChanged = snapshot.status !== previousSnapshot?.status
    || snapshot.currentTurn?.playerId !== previousSnapshot?.currentTurn?.playerId
    || JSON.stringify(snapshot.players) !== JSON.stringify(previousSnapshot?.players);
  if (playersChanged) renderPlayerQueue(snapshot);

  snapshot.board.rows.forEach((row, rowIndex) => {
    const shouldAnimateReveal = options?.revealRowIndex === rowIndex;
    row.cells.forEach((cell, colIndex) => {
      const element = document.getElementById(`cell-${rowIndex}-${colIndex}`);
      if (!element) {
        return;
      }

      const previousLetter = previousSnapshot?.board.rows[rowIndex]?.cells[colIndex]?.letter ?? "";
      element.classList.remove("box");
      element.dataset.mark = shouldAnimateReveal ? "empty" : cell.status;
      element.textContent = cell.letter || "";

      if (cell.letter !== previousLetter && cell.letter) {
        element.classList.add("animate-pulse");
        window.setTimeout(() => element.classList.remove("animate-pulse"), 250);
      }
    });
  });

  if (options?.revealRowIndex == null) {
    document.querySelectorAll<HTMLElement>(".kbd[data-key]").forEach(key => {
      key.dataset.mark = snapshot.board.keyboard[key.dataset.key!] ?? "empty";
    });
  }

  if (options?.revealRowIndex != null) {
    revealAnimationChain = revealAnimationChain.then(() => animateRevealRow(snapshot, options.revealRowIndex!));
  }

  highlightCurrentCell(snapshot);
  if (playersChanged || snapshot.resetConfirmedPlayerIds.join() !== previousSnapshot?.resetConfirmedPlayerIds.join()) {
    renderGameStatusPanel(snapshot);
  }
  syncGameOverModal(snapshot);
}

async function roomRequest<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(roomsUrl + path, body ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  } : undefined);
  if (response.status === 404) throw new Error("That room does not exist.");
  if (response.status === 409) {
    throw new Error(path === "" ? "That room already exists. Join it or choose a different room name."
      : "That room is full. Returning players can reopen it in their original browser.");
  }
  if (!response.ok) throw new Error("Unable to open that room right now.");
  return response.json();
}

async function enterRoom(path: string, payload: object) {
  const joined = await roomRequest<Membership & { roomId: string }>(path, payload);
  rememberMember("coop", joined.roomId, joined);
  openRoom(joined.roomId, joined, true);
}

async function joinRoom(roomId: string, username?: string) {
  // Reconnect directly, including when all six seats are occupied. Only the
  // server-issued token in the first socket frame can authenticate this seat.
  async function joinOrResume() {
    const member = getMember("coop", roomId);
    if (member) {
      openRoom(roomId, member);
      return;
    }
    await enterRoom(`/${encodeURIComponent(roomId)}/join`, { username: username ?? ensureLocalPlayer().username });
  }

  // Two new tabs can open the same invitation before either POST has returned.
  if (navigator.locks) return navigator.locks.request(`coop-join:${roomId}`, joinOrResume);
  return joinOrResume();
}

function bindLandingControls() {
  const create = document.querySelector<HTMLButtonElement>("#create-room-btn")!;
  const join = document.querySelector<HTMLButtonElement>("#open-room-btn")!;
  async function submit(creating: boolean) {
    if (create.disabled || join.disabled) return;
    create.disabled = join.disabled = true;
    try {
      const roomName = document.querySelector<HTMLInputElement>("#room-id-input")!.value.trim();
      if (!roomName) throw new Error("Enter a room name.");
      const { username } = setLocalPlayerUsername(document.querySelector<HTMLInputElement>("#username-input")!.value);
      if (creating) {
        await enterRoom("", { roomName, hostUsername: username });
      } else {
        const params = new URLSearchParams({ roomName });
        const room = await roomRequest<RoomSnapshot>(`/by-name?${params}`);
        await joinRoom(room.roomId, username);
      }
    } catch (error) {
      showLandingToast(error instanceof Error ? error.message : "Unable to open that room right now.");
    } finally {
      create.disabled = join.disabled = false;
    }
  }

  create.onclick = () => submit(true);
  join.onclick = () => submit(false);
}

function showLandingToast(message: string) {
  const toastContainer = document.getElementById("toastContainer");
  if (!toastContainer) {
    return;
  }

  const toast = document.createElement("div");
  toast.className = "alert border border-red-500 bg-white text-red-500 shadow-lg";
  toast.textContent = message;
  toastContainer.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 4000);
}

function openRoom(roomId: string, member: Membership, announce = false) {
  localPlayerId = member.playerId;
  window.history.replaceState({}, "", `${location.pathname}?room=${encodeURIComponent(roomId)}`);
  renderGameShell();
  chatSocket = connectChat("/ws/chat", roomId, member, announce, displayName);
  gameSocket = connectSocket<GameEventResponse | { type: "error"; message: string }>({
    path: "/ws/game", roomId, member,
    onStatus(ready) {
      gameplayReady = ready;
      document.querySelector<HTMLButtonElement>("#restart-vote-btn")!.disabled = !ready;
      document.getElementById("gameConnection")!.textContent = ready ? "" : "Connecting to room…";
    },
    onEnd(reason) {
      forgetMember("coop", roomId, member);
      history.replaceState({}, "", location.pathname);
      renderLanding();
      if (reason === "expired") showLandingToast("Your saved seat is no longer available. Try joining the room again.");
    },
    onMessage(payload) {
      if (payload.type === "error") {
        showLandingToast(payload.message);
        return;
      }
      const snapshot = normalizeSnapshot(payload.snapshot);
      if (!latestSnapshot) setRecentRoom(roomId, snapshot.roomName);
      const me = snapshot.players.find(player => player.playerId === member.playerId);
      const previousName = latestSnapshot?.players.find(player => player.playerId === member.playerId)?.username;
      if (me && me.username !== previousName) setLocalPlayerUsername(me.username);
      const previousTurn = latestSnapshot?.currentTurn;
      const revealRowIndex = findRevealRowIndex(latestSnapshot, snapshot);
      applySnapshot(snapshot, { revealRowIndex });
      if (payload.type === "invalidGuess") wiggleCurrentRow(snapshot);
      if (payload.pointsAwarded > 0 && payload.scoringUsername) {
        const scorer = previousTurn ? displayName(previousTurn.playerId, payload.scoringUsername) : payload.scoringUsername;
        showPointsToast(scorer, payload.pointsAwarded);
      }
    },
  });
}

function findRevealRowIndex(previousSnapshot: RoomSnapshot | null, nextSnapshot: RoomSnapshot) {
  if (!previousSnapshot) {
    return null;
  }

  for (let rowIndex = 0; rowIndex < nextSnapshot.board.rows.length; rowIndex++) {
    const previousRow = previousSnapshot.board.rows[rowIndex];
    const nextRow = nextSnapshot.board.rows[rowIndex];
    const hadOnlyEmptyStatuses = previousRow.cells.every((cell) => cell.status === "empty");
    const nowHasEvaluatedStatuses = nextRow.cells.some((cell) => cell.status !== "empty");
    const sameLetters = nextRow.cells.every((cell, colIndex) => cell.letter === previousRow.cells[colIndex].letter);

    if (hadOnlyEmptyStatuses && nowHasEvaluatedStatuses && sameLetters) {
      return rowIndex;
    }
  }

  return null;
}

async function animateRevealRow(snapshot: RoomSnapshot, rowIndex: number) {
  const row = snapshot.board.rows[rowIndex];
  for (let colIndex = 0; colIndex < row.cells.length; colIndex++) {
    const cell = row.cells[colIndex];
    const element = document.getElementById(`cell-${rowIndex}-${colIndex}`);
    if (!element) {
      continue;
    }

    element.classList.add("box");
    await wait(500);
    if (latestSnapshot?.board.rows[rowIndex]?.cells[colIndex]?.status !== cell.status) return;
    element.dataset.mark = cell.status;
    element.classList.remove("box");
    updateKeyboardForCell(cell);
  }
}

function updateKeyboardForCell(cell: BoardCell) {
  const keyboardElement = findKeyboardElement(cell.letter);
  if (!keyboardElement || cell.status === "empty") {
    return;
  }
  keyboardElement.dataset.mark = strongestMark(keyboardElement.dataset.mark, cell.status);
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function highlightCurrentCell(snapshot: RoomSnapshot) {
  document.querySelectorAll<HTMLElement>(".current-cell-spinner").forEach((element) => {
    element.classList.remove("current-cell-spinner");
  });
  document.querySelectorAll<HTMLElement>(".current-cell-trace").forEach((element) => {
    element.remove();
  });

  if (isTerminalStatus(snapshot.status)) {
    return;
  }

  const rowIndex = snapshot.board.activeRowIndex;
  const row = snapshot.board.rows[rowIndex];
  if (!row) {
    return;
  }

  const nextEmptyIndex = row.cells.findIndex((cell) => !cell.letter);
  const colIndex = nextEmptyIndex >= 0 ? nextEmptyIndex : row.cells.length - 1;
  const cell = document.getElementById(`cell-${rowIndex}-${colIndex}`);
  if (!cell) {
    return;
  }

  cell.classList.add("current-cell-spinner");
  const trace = document.createElement("span");
  trace.className = "current-cell-trace";
  trace.setAttribute("aria-hidden", "true");
  trace.innerHTML = `
    <svg viewBox="0 0 72 72" preserveAspectRatio="none">
      <rect x="3" y="3" width="66" height="66"></rect>
    </svg>
  `;
  cell.appendChild(trace);
}

function bindKeyboardPressEffects() {
  if (keyboardEffectsBound) {
    return;
  }

  document.addEventListener("mousedown", (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.classList.contains("kbd") && isLocalUsersTurn()) {
      target.classList.add("bg-pink-200");
    }
  });

  document.addEventListener("mouseup", (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.classList.contains("kbd")) {
      target.classList.remove("bg-pink-200");
    }
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement | null;
    if (event.ctrlKey || event.altKey || event.metaKey || target?.closest("input, textarea, #chatBar, [contenteditable]")) {
      return;
    }
    if (!isLocalUsersTurn()) {
      return;
    }
    const normalized = normalizeKeyboardInput(event.key);
    if (!normalized) {
      return;
    }
    findKeyboardElement(normalized)?.classList.add("bg-pink-200");
  });

  document.addEventListener("keyup", (event) => {
    const target = event.target as HTMLElement | null;
    if (event.ctrlKey || event.altKey || event.metaKey || target?.closest("input, textarea, #chatBar, [contenteditable]")) {
      return;
    }
    if (!isLocalUsersTurn()) {
      return;
    }
    const normalized = normalizeKeyboardInput(event.key);
    if (!normalized) {
      return;
    }
    findKeyboardElement(normalized)?.classList.remove("bg-pink-200");
  });

  keyboardEffectsBound = true;
}

function bindGameplayInput() {
  if (gameplayInputBound) {
    return;
  }

  document.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement | null;
    if (event.ctrlKey || event.altKey || event.metaKey || target?.closest("input, textarea, #chatBar, [contenteditable]")) {
      return;
    }

    const normalized = normalizeKeyboardInput(event.key);
    if (!normalized) {
      return;
    }

    // Enter activates a focused room control. Typing a letter returns input to the board.
    const control = target?.closest<HTMLElement>("button, a");
    if (control && normalized === "ENTER") return;
    control?.blur();
    sendGameplayEvent(normalized);
  });

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (!target?.classList.contains("kbd")) {
      return;
    }

    const normalized = target.dataset.key?.toUpperCase()
      ?? (target.id === "enter" ? "ENTER" : target.id === "backspace" ? "BACKSPACE" : null);
    if (normalized) {
      sendGameplayEvent(normalized);
    }
  });

  gameplayInputBound = true;
}

function sendGameplayEvent(normalized: string) {
  if (!gameplayReady || !isLocalUsersTurn()) return;
  const action: GameEventPayload = normalized === "ENTER" ? { type: "submit" }
    : normalized === "BACKSPACE" ? { type: "backspace" }
    : { type: "append", letter: normalized };
  clearPressedKeyboardHighlights();
  gameSocket?.send(action);
}

function normalizeKeyboardInput(keyValue: string) {
  const upperKey = keyValue.toUpperCase();
  if (upperKey === "BACKSPACE") return "BACKSPACE";
  if (upperKey === "ENTER") return "ENTER";
  if (upperKey.length === 1 && upperKey >= "A" && upperKey <= "Z") return upperKey;
  return null;
}

function findKeyboardElement(normalized: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(".kbd")).find((element) => {
    const dataKey = element.dataset.key?.toUpperCase();
    if (dataKey) {
      return dataKey === normalized;
    }
    return element.id.toUpperCase() === normalized;
  });
}

function clearPressedKeyboardHighlights() {
  document.querySelectorAll<HTMLElement>(".kbd").forEach((element) => {
    element.classList.remove("bg-pink-200");
  });
}

function bindRoomActions() {
  if (roomActionsBound) {
    return;
  }

  document.addEventListener("click", async (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }

    if (target.id === "copy-room-link-btn") {
      if (!latestSnapshot) {
        return;
      }

      const link = `${window.location.origin}/multi_player_refactor/?room=${latestSnapshot.roomId}`;
      try {
        await navigator.clipboard.writeText(link);
        target.textContent = "Copied";
        window.setTimeout(() => {
          target.textContent = COPY_GAME_LINK;
        }, 1200);
      } catch {
        window.prompt("Copy this game link", link);
      }
      return;
    }

    if (target.id === "review-scoreboard-btn") {
      document.querySelector<HTMLDialogElement>("#gameOverModal")!.showModal();
      return;
    }

    if (target.id === "leave-room-btn") {
      gameSocket?.leave();
      return;
    }

    if (!latestSnapshot || !gameSocket || !gameplayReady) return;
    let action: GameEventPayload;
    if (target.id === "take-turn-btn") {
      action = { type: "takeTurn" };
    } else if (target.id === "update-username-btn") {
      const name = latestSnapshot.players.find(player => player.playerId === localPlayerId)?.username;
      const username = window.prompt("Update your username", name)?.trim().slice(0, USERNAME_MAX_LENGTH);
      if (!username) return;
      action = { type: "renameUser", username };
    } else if (target.id === "restart-vote-btn") {
      action = { type: "resetVote", confirmed: target.getAttribute("aria-pressed") !== "true" };
    } else if (target.id === "modal-reset-vote-checkbox") {
      action = { type: "resetVote", confirmed: (target as HTMLInputElement).checked };
    } else {
      return;
    }
    gameSocket.send(action);
  });

  roomActionsBound = true;
}

function wiggleCurrentRow(snapshot: RoomSnapshot) {
  const rowIndex = snapshot.board.activeRowIndex;
  for (let colIndex = 0; colIndex < snapshot.wordLength; colIndex++) {
    const cell = document.getElementById(`cell-${rowIndex}-${colIndex}`);
    cell?.classList.add("animate-wiggle");
    window.setTimeout(() => cell?.classList.remove("animate-wiggle"), 1000);
  }
}

function renderGameStatusPanel(snapshot: RoomSnapshot) {
  const online = snapshot.players.filter(player => player.connected);
  const voters = online.filter(player => snapshot.resetConfirmedPlayerIds.includes(player.playerId));
  const voted = voters.some(player => player.playerId === localPlayerId);

  document.getElementById("gameStatusTitle")!.textContent = snapshot.status === "COMPLETED" ? "Solved!"
    : snapshot.status === "FAILED" ? "Out of guesses" : "Restart game";

  const count = `${voters.length} of ${online.length} votes`;
  const names = voters.map(player => displayName(player.playerId, player.username)).join(", ");
  document.getElementById("restartStatus")!.textContent = online.length === 1 ? "Only you are online."
    : names ? `${count} · ${names}` : count;
  const button = document.getElementById("restart-vote-btn")!;
  button.setAttribute("aria-pressed", String(voted));
  button.textContent = voted ? "Cancel vote" : online.length === 1 ? "Start new puzzle" : "Vote to restart";
}

function isTerminalStatus(status: string) {
  return status === "COMPLETED" || status === "FAILED";
}

function isLocalUsersTurn() {
  if (!latestSnapshot) {
    return false;
  }
  return gameplayReady && !isTerminalStatus(latestSnapshot.status) && latestSnapshot.currentTurn?.playerId === localPlayerId;
}

function renderPlayerQueue(snapshot: RoomSnapshot) {
  const queue = document.getElementById("playerQueue")!;
  const players = [...snapshot.players].sort((a, b) => a.turnOrder - b.turnOrder);
  const current = isTerminalStatus(snapshot.status) ? null : snapshot.currentTurn;
  const online = players.filter(player => player.connected);
  const next = current && (online.find(player => player.turnOrder > current.turnOrder) ?? online[0]);

  const cards = players.map(player => {
    const mine = player.playerId === localPlayerId;
    const playing = player.connected && player.playerId === current?.playerId;
    const status = !player.connected ? "Away" : playing ? (mine ? "Your turn" : "Playing")
      : player === next ? "Up next" : current ? "Waiting" : "";
    const card = playerCard({ ...player, username: displayName(player.playerId, player.username) }, mine, status, playing);
    card.append(element("span", "player-score", `${player.gameScore} game · ${player.totalScore} total`));
    return card;
  });
  queue.replaceChildren(...cards);
  if (current && !current.connected) {
    const takeTurn = element("button", "btn bg-black text-pink-300", "Take over this turn");
    takeTurn.id = "take-turn-btn";
    queue.append(takeTurn);
  }
}

function renderScoreList(snapshot: RoomSnapshot) {
  const sortedPlayers = [...snapshot.players].sort((left, right) => right.gameScore - left.gameScore || right.totalScore - left.totalScore || left.turnOrder - right.turnOrder);
  const markup = sortedPlayers.map((player, index) => `
    <div class="flex items-center justify-between rounded-md border ${index === 0 ? "border-pink-300 bg-white" : "border-black bg-white/70"}">
      <div class="flex items-center gap-3 p-3">
        <span class="text-sm font-bold p-2 ${index === 0 ? "text-pink-300" : "text-black"}">#${index + 1}</span>
        <span class="font-bold text-black">${escapeHtml(displayName(player.playerId, player.username))}</span>
      </div>
      <div class="p-2 text-right">
        <div class="text-sm font-bold text-black">${player.gameScore} game pts</div>
        <div class="text-xs text-black/70">${player.totalScore} total pts</div>
      </div>
    </div>
  `).join("");

  const modalScoreList = document.getElementById("modalScoreList");
  if (modalScoreList) {
    modalScoreList.innerHTML = markup;
  }
}

function renderResetVoteList(snapshot: RoomSnapshot) {
  const listMarkup = snapshot.players.map((player) => {
    const checked = snapshot.resetConfirmedPlayerIds.includes(player.playerId);
    return `
      <label class="label cursor-default justify-start gap-4">
        <input type="checkbox" class="checkbox border-pink-300 bg-white [--chkbg:theme(colors.pink.300)] [--chkfg:black]" ${checked ? "checked" : ""} disabled />
        <span class="label-text text-black">${escapeHtml(displayName(player.playerId, player.username))}</span>
      </label>
    `;
  }).join("");

  const modalList = document.getElementById("modalResetVoteList");
  if (modalList) {
    modalList.innerHTML = listMarkup;
  }
}

function syncGameOverModal(snapshot: RoomSnapshot) {
  const modal = document.getElementById("gameOverModal") as HTMLDialogElement | null;
  if (!modal) {
    return;
  }

  const modalTitle = document.getElementById("gameOverModalTitle");
  const modalWord = document.getElementById("gameOverWord");
  const modalDefinition = document.getElementById("gameOverDefinition");
  const modalCheckbox = document.getElementById("modal-reset-vote-checkbox") as HTMLInputElement | null;

  if (modalTitle) {
    modalTitle.textContent = snapshot.status === "COMPLETED" ? "You got it!" : snapshot.status === "FAILED" ? "Nice try!" : "Restart Game";
  }
  if (modalWord) {
    modalWord.textContent = snapshot.revealedWord ?? snapshot.status;
  }
  if (modalDefinition) {
    modalDefinition.innerHTML = snapshot.wordDefinition.length
      ? snapshot.wordDefinition.map((definition) => `<span class="italic">${escapeHtml(capitalizeDefinition(definition))}</span>`).join(" ")
      : "Definition unavailable";
  }
  if (modalCheckbox && localPlayerId) {
    modalCheckbox.checked = snapshot.resetConfirmedPlayerIds.includes(localPlayerId);
  }

  renderResetVoteList(snapshot);
  renderScoreList(snapshot);

  const answer = document.getElementById("gameAnswer")!;
  const signature = `${snapshot.roomId}:${snapshot.status}:${snapshot.revealedWord ?? ""}`;
  if (isTerminalStatus(snapshot.status) && signature !== lastTerminalSignature) {
    revealAnimationChain = revealAnimationChain.then(async () => {
      if (!modal.isConnected || lastTerminalSignature !== signature) return;
      document.getElementById("answerWord")!.textContent = snapshot.revealedWord ?? "Unknown";
      const definitions = snapshot.wordDefinition.map(capitalizeDefinition).join("\n");
      document.getElementById("answerDefinition")!.textContent =
        !definitions || definitions === "Definition unavailable." ? "Unavailable." : definitions;
      answer.hidden = false;
      if (snapshot.status === "COMPLETED") {
        fireOffConfetti();
      }
      if (!modal.open) {
        modal.showModal();
      }
    });
    lastTerminalSignature = signature;
  }

  if (!isTerminalStatus(snapshot.status)) {
    lastTerminalSignature = null;
    answer.hidden = true;
    if (modal.open) {
      modal.close();
    }
  }
}

function fireOffConfetti() {
  if (typeof confetti !== "function") {
    return;
  }

  const duration = 15 * 1000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

  const interval = window.setInterval(() => {
    const timeLeft = animationEnd - Date.now();
    if (timeLeft <= 0) {
      window.clearInterval(interval);
      return;
    }

    const particleCount = 50 * (timeLeft / duration);
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
  }, 250);
}

function randomInRange(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function showPointsToast(username: string, pointsAwarded: number) {
  const toastContainer = document.getElementById("toastContainer");
  if (!toastContainer) {
    return;
  }

  const toast = document.createElement("div");
  toast.className = "alert border-2 border-pink-300 bg-white text-black shadow-lg";
  toast.innerHTML = `
    <div class="flex items-center">
      <span class="font-bold">${escapeHtml(username)}&nbsp;</span>
      <span class="text-xl font-extrabold">+</span>
      <span class="text-xl font-extrabold text-green-300">${pointsAwarded}</span>
      <span class="font-bold">&nbsp;points!</span>
    </div>
  `;
  toastContainer.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 2600);
}

function capitalizeDefinition(definition: string) {
  const trimmed = definition.trim();
  if (!trimmed) {
    return trimmed;
  }
  const normalized = trimmed.endsWith(".") ? trimmed : `${trimmed}.`;
  return `${normalized.charAt(0).toUpperCase()}${normalized.slice(1)}`;
}

async function bootstrap() {
  const roomId = getRoomId();
  if (!roomId) {
    renderLanding();
    return;
  }
  try {
    await joinRoom(roomId);
  } catch (error) {
    renderError(error instanceof Error ? error.message : "Unable to open that room right now.");
  }
}

void bootstrap();
