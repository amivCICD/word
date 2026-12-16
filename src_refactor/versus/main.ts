import { chatMarkup, connectChat } from "../shared/chat";
import { connectSocket, getMember, forgetMember, rememberMember, type Membership } from "../shared/roomSocket";
import { createBoard } from "./board";
import { el, formatTime, renderRoom } from "./view";
import type { GameAction, GameEvent, Player, VersusRoomSnapshot } from "./types";
import "./versus.css";

const roomsUrl = "/api/versus/rooms";
const usernameKey = "versus-user";
const nameInput = el<HTMLInputElement>("versus-username-input");
const codeInput = el<HTMLInputElement>("versus-room-input");
const readyButton = el<HTMLButtonElement>("versus-ready-btn");
const renameButton = el<HTMLButtonElement>("versus-rename-btn");
const rules = el<HTMLDialogElement>("rules");
const rename = el<HTMLDialogElement>("rename");
const leave = el<HTMLDialogElement>("confirmLeave");
const inviteCode = new URLSearchParams(location.search).get("room")?.trim().toUpperCase();
const validCode = /^[A-HJ-NP-Z2-9]{6}$/;

function toast(message: string) {
  const item = document.createElement("div");
  item.textContent = message;
  item.className = "message";
  el("toastContainer").appendChild(item);
  window.setTimeout(() => item.remove(), 2600);
}

function showLanding(error = "") {
  el("landing").hidden = false;
  const saved = localStorage.getItem(usernameKey);
  nameInput.value = saved ? JSON.parse(saved).username : `Player${Math.floor(Math.random() * 900 + 100)}`;
  nameInput.onfocus = () => nameInput.select();
  if (inviteCode && validCode.test(inviteCode)) {
    el("versus-create-room-btn").hidden = true;
    el("joinDivider").textContent = "Your room code";
    el("changeRoom").hidden = false;
    el("welcome").textContent = "You’re invited to play. Pick a name and join.";
    codeInput.value = inviteCode;
    codeInput.readOnly = true;
  } else if (inviteCode) {
    error = "Invalid invitation. Enter a six-character room code.";
  }
  el("landingError").textContent = error;
}

async function enterRoom(creating: boolean) {
  const username = nameInput.value.trim();
  const code = codeInput.value.trim().toUpperCase();
  if (!username) throw new Error("Enter a name to play.");
  if (!creating) {
    if (!validCode.test(code)) throw new Error("Enter a valid six-character room code.");
    const existing = getMember("versus", code);
    if (existing) {
      openRoom(code, existing);
      return;
    }
  }

  const response = await fetch(creating ? roomsUrl : `${roomsUrl}/${code}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(creating ? { hostUsername: username } : { username }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message ?? "Unable to open this room. Please try again.");
  }
  const joined = await response.json() as Membership & { roomId: string };
  rememberMember("versus", joined.roomId, joined);
  openRoom(joined.roomId, joined, true);
}

el<HTMLFormElement>("roomForm").onsubmit = async event => {
  event.preventDefault();
  const form = el<HTMLFormElement>("roomForm");
  const creating = event.submitter?.id === "versus-create-room-btn" && !codeInput.readOnly;
  const controls = form.querySelectorAll("button");
  if (form.ariaBusy === "true") return;
  form.ariaBusy = "true";
  controls.forEach(button => button.disabled = true);
  el("landingError").textContent = "";
  try {
    await enterRoom(creating);
  } catch (error) {
    el("landingError").textContent = error instanceof TypeError ? "Couldn’t reach the server. Try again."
      : error instanceof Error ? error.message : "Unable to open the room.";
  } finally {
    form.ariaBusy = "false";
    controls.forEach(button => button.disabled = false);
  }
};

codeInput.onkeydown = event => {
  if (event.key === "Enter") {
    event.preventDefault();
    el("versus-join-room-btn").click();
  }
};

document.querySelectorAll("[data-rules]").forEach(button => button.addEventListener("click", () => rules.showModal()));
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => button.closest("dialog")?.close()));

function openRoom(roomId: string, member: Membership, announce = false) {
  history.replaceState({}, "", `${location.pathname}?room=${roomId}`);
  el("landing").hidden = true;
  el("room").hidden = false;
  el("chatMount").innerHTML = chatMarkup;
  const chat = connectChat("/ws/versus/chat", roomId, member, announce);
  const board = createBoard(onKey);
  const draftKey = `versus-draft:${member.playerId}`;
  let snapshot: VersusRoomSnapshot | undefined;
  let me: Player | undefined;
  let connected = false;
  let submitting = false;
  let draft = "";
  let clockOffset = 0;

  function updateClock() {
    if (!snapshot || !me) return;
    const elapsed = Date.now() + clockOffset - snapshot.startsAt;
    if (snapshot.status === "COUNTDOWN") {
      const remaining = Math.max(0, Math.ceil(-elapsed / 1000));
      const text = remaining ? `Starting in ${remaining}…` : "Starting…";
      if (el("readyStatus").textContent !== text) el("readyStatus").textContent = text;
    } else if (snapshot.status === "ROUND_ACTIVE") {
      const time = formatTime(me.elapsedMillis ?? Math.max(0, elapsed));
      if (el("timer").textContent !== time) el("timer").textContent = time;
    }
  }

  function canPlay() {
    return connected && snapshot?.status === "ROUND_ACTIVE" && me && !me.finished && !submitting;
  }

  function updateControls() {
    readyButton.disabled = !connected || !me;
    renameButton.disabled = !connected || !me;
    if (snapshot?.status === "ROUND_ACTIVE") board.draw(snapshot.rows, draft, Boolean(canPlay()));
  }

  function applySnapshot(next: VersusRoomSnapshot) {
    const mine = next.players.find(player => player.playerId === member.playerId);
    if (!mine) return;
    const opponent = next.players.find(player => player.playerId !== member.playerId);
    if (me?.username !== mine.username) localStorage.setItem(usernameKey, JSON.stringify({ username: mine.username }));
    if (snapshot?.roundNumber !== next.roundNumber || snapshot.rows.length !== next.rows.length || mine.finished) {
      // Keep only a draft for the exact server row. A delayed acknowledgement must not replay a guess.
      const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? "null");
      draft = !mine.finished && saved?.round === next.roundNumber && saved.row === next.rows.length ? saved.text : "";
      if (!draft) sessionStorage.removeItem(draftKey);
      submitting = false;
    }
    if (snapshot?.status !== next.status) {
      if (next.status !== "ROUND_ACTIVE") leave.close();
      if (next.status === "ROUND_ACTIVE") rename.close();
      window.scrollTo(0, 0);
    }
    clockOffset = next.serverNow - Date.now();
    me = mine;
    snapshot = next;
    renderRoom(next, mine, opponent);
    updateClock();
    updateControls();
  }

  const ticker = window.setInterval(updateClock, 200);
  const socket = connectSocket<GameEvent>({
    path: "/ws/versus", roomId, member,
    onMessage(event) {
      if (event.type === "error") {
        if (submitting && snapshot) board.reject(snapshot.rows.length);
        submitting = false;
        updateControls();
        toast(event.message);
        return;
      }
      applySnapshot(event.snapshot);
    },
    onStatus(ready) {
      connected = ready;
      if (!ready) submitting = false;
      el("gameConnection").textContent = ready ? "" : snapshot ? "Reconnecting…" : "Connecting to room…";
      updateControls();
    },
    onEnd(reason) {
      window.clearInterval(ticker);
      chat.stop();
      forgetMember("versus", roomId);
      sessionStorage.removeItem(draftKey);
      location.replace(location.pathname + (reason === "expired" ? "?expired=1" : ""));
    },
  });

  function send(action: GameAction) {
    return socket.send(action);
  }

  function onKey(key: string) {
    if (!canPlay() || !snapshot) return;
    if (key === "ENTER") {
      if (draft.length !== 5) {
        board.reject(snapshot.rows.length);
        toast("Enter five letters.");
        return;
      }
      submitting = send({ type: "guess", roundNumber: snapshot.roundNumber, attempt: snapshot.rows.length + 1, guess: draft });
    } else {
      if (key === "BACKSPACE") draft = draft.slice(0, -1);
      else if (draft.length < 5) draft += key;
      sessionStorage.setItem(draftKey, JSON.stringify({ round: snapshot.roundNumber, row: snapshot.rows.length, text: draft }));
    }
    updateControls();
  }

  readyButton.onclick = () => {
    if (me && snapshot) send({ type: "ready", roundNumber: snapshot.roundNumber, ready: !me.ready });
  };
  el("versus-copy-link-btn").onclick = async () => {
    const link = new URL("/versus_refactor/", location.origin);
    link.searchParams.set("room", roomId);
    try {
      await navigator.clipboard.writeText(link.href);
      toast("Room link copied.");
    } catch {
      window.prompt("Copy this room link", link.href);
    }
  };
  renameButton.onclick = () => {
    if (!me) return;
    el<HTMLInputElement>("newName").value = me.username;
    rename.showModal();
    el<HTMLInputElement>("newName").select();
  };
  el<HTMLFormElement>("renameForm").onsubmit = event => {
    event.preventDefault();
    const username = el<HTMLInputElement>("newName").value.trim();
    if (username && send({ type: "rename", username })) rename.close();
  };
  el("versus-leave-btn").onclick = () => {
    if (snapshot?.status === "ROUND_ACTIVE") leave.showModal();
    else socket.leave();
  };
  el("forfeit").onclick = () => {
    leave.close();
    socket.leave();
  };
}

const savedMember = inviteCode && validCode.test(inviteCode) ? getMember("versus", inviteCode) : null;
if (inviteCode && savedMember) openRoom(inviteCode, savedMember);
else showLanding(new URLSearchParams(location.search).has("expired") ? "This room is no longer available." : "");
