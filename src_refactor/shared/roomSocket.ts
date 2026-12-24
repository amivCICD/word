export type Membership = { playerId: string; resumeToken: string };
export type Mode = "coop" | "versus";

function membershipKey(mode: Mode, roomId: string) {
  return `room-member:${mode}:${roomId}`;
}

function readMember(storage: Storage, key: string): Membership | null {
  const saved = storage.getItem(key);
  if (!saved) return null;
  try {
    const { playerId, resumeToken } = JSON.parse(saved);
    if (typeof playerId === "string" && playerId && typeof resumeToken === "string" && resumeToken) {
      return { playerId, resumeToken };
    }
  } catch {
    // A partial or outdated record cannot authenticate a socket.
  }
  storage.removeItem(key);
  return null;
}

export function rememberMember(mode: Mode, roomId: string, member: Membership) {
  const { playerId, resumeToken } = member;
  const storage = mode === "coop" ? localStorage : sessionStorage;
  storage.setItem(membershipKey(mode, roomId), JSON.stringify({ playerId, resumeToken }));
}

export function getMember(mode: Mode, roomId: string): Membership | null {
  const key = membershipKey(mode, roomId);
  if (mode === "versus") return readMember(sessionStorage, key);

  // Upgrade a still-open Co-op tab from the old tab-only storage format.
  const saved = readMember(localStorage, key);
  const legacy = readMember(sessionStorage, key);
  if (legacy) {
    if (!saved) rememberMember(mode, roomId, legacy);
    sessionStorage.removeItem(key);
  }
  return saved ?? legacy;
}

export function forgetMember(mode: Mode, roomId: string, member?: Membership) {
  const key = membershipKey(mode, roomId);
  const storage = mode === "coop" ? localStorage : sessionStorage;
  // A suspended tab can receive an old close event after another tab has rejoined.
  if (!member || readMember(storage, key)?.resumeToken === member.resumeToken) storage.removeItem(key);
}

type SocketOptions<T> = {
  path: string;
  roomId: string;
  member: Membership;
  announce?: boolean;
  onMessage: (message: T) => void;
  onStatus: (ready: boolean) => void;
  onEnd: (reason: "left" | "expired" | "removed") => void;
};

/** Owns one transport. Neither a stale callback nor a hidden tab can retire its replacement. */
export function connectSocket<T>({ path, roomId, member, announce, onMessage, onStatus, onEnd }: SocketOptions<T>) {
  const url = new URL(path, window.location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const events = new AbortController();
  let socket: WebSocket | null = null;
  let timer = 0;
  let failures = 0;
  let ready = false;
  let leaving = false;
  let suspended = false;
  let lastMessage = 0;

  function disconnect() {
    window.clearTimeout(timer);
    const old = socket;
    socket = null;
    old?.close();
    if (ready) {
      ready = false;
      onStatus(false);
    }
  }

  function stop() {
    events.abort();
    disconnect();
  }

  function send(message: unknown) {
    if (!ready || socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(message));
    return true;
  }

  function retry() {
    disconnect();
    if (events.signal.aborted || suspended) return;
    // Mobile browsers can miss the online event. Use the network hint to slow retries only.
    const delay = navigator.onLine ? Math.min(12_000, 400 * 2 ** Math.min(failures++, 5)) : 12_000;
    timer = window.setTimeout(connect, delay + Math.random() * 250);
  }

  // OPEN can be stale after a phone switches networks. Require a server response.
  function probe() {
    if (!ready) return;
    if (!send({ type: "ping" })) {
      retry();
      return;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(retry, 5_000);
  }

  function connect() {
    disconnect();
    if (events.signal.aborted || suspended) return;
    const current = new WebSocket(url);
    socket = current;
    timer = window.setTimeout(retry, 10_000);
    current.onopen = () => {
      if (current !== socket) return;
      current.send(JSON.stringify({ type: "resume", roomId, token: member.resumeToken, announce }));
    };
    current.onmessage = (event) => {
      if (current !== socket) return;
      const message = JSON.parse(event.data);
      window.clearTimeout(timer);
      lastMessage = Date.now();
      timer = window.setTimeout(probe, 20_000);
      if (!ready) {
        ready = true;
        announce = false;
        failures = 0;
        onStatus(true);
        if (leaving) send({ type: "leave" });
      }
      if (message.type !== "pong" && message.type !== "chatReady" && !leaving) {
        onMessage(message);
      }
    };
    current.onclose = (event) => {
      if (current !== socket) return;
      if (event.code === 4400 || event.code === 4401 || event.code === 4403) {
        stop();
        onEnd(event.code === 4403 ? "removed" : leaving || event.code === 4400 ? "left" : "expired");
      } else {
        retry();
      }
    };
    current.onerror = () => {
      if (current === socket) retry();
    };
  }

  function resume() {
    if (document.hidden || suspended) return;
    if (!socket || socket.readyState >= WebSocket.CLOSING || (ready && Date.now() - lastMessage > 25_000)) {
      connect();
    } else if (ready) {
      probe();
    }
  }

  const options = { signal: events.signal };
  document.addEventListener("visibilitychange", resume, options);
  window.addEventListener("focus", resume, options);
  window.addEventListener("online", resume, options);
  window.addEventListener("offline", retry, options);
  window.addEventListener("pagehide", () => {
    suspended = true;
    disconnect();
  }, options);
  window.addEventListener("pageshow", () => {
    suspended = false;
    resume();
  }, options);
  onStatus(false);
  connect();

  return {
    send,
    stop,
    leave() {
      leaving = true;
      if (!send({ type: "leave" })) connect();
    },
  };
}
