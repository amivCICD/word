import { connectSocket, type Membership } from "./roomSocket";
import "./chat.css";

type ChatEnvelope = {
  type: "chat" | "join" | "leave";
  username: string;
  userId: string;
  message: string;
};

export const chatMarkup = `
  <aside id="chatBar" aria-label="Room chat">
    <label class="chat-toggle">
      <input id="arrowBar" type="checkbox" aria-controls="chatPanel" aria-label="Room chat" />
      Chat <span id="unreadChatIndicator" class="unread-chat-indicator hidden" role="status"
        aria-label="Unread chat message" title="Unread chat message"></span>
      <span class="chat-arrow" aria-hidden="true">▾</span>
    </label>
    <div id="chatPanel" hidden>
      <div id="textMessages" role="log" aria-live="polite" aria-label="Messages"></div>
      <form id="chatForm">
        <input id="textMessageInput" placeholder="Message…" aria-label="Message" maxlength="500" autocomplete="off" />
        <button id="sendTextBtn" type="submit" disabled>Send</button>
      </form>
      <span id="chatConnection" role="status"></span>
    </div>
  </aside>`;

export function connectChat(
  path: string, roomId: string, member: Membership, announce: boolean,
  displayName?: (playerId: string, username: string) => string,
) {
  const toggle = document.querySelector<HTMLInputElement>("#arrowBar")!;
  const panel = document.getElementById("chatPanel")!;
  const messages = document.getElementById("textMessages")!;
  const unread = document.getElementById("unreadChatIndicator")!;
  const input = document.querySelector<HTMLInputElement>("#textMessageInput")!;
  const button = document.querySelector<HTMLButtonElement>("#sendTextBtn")!;
  const status = document.getElementById("chatConnection")!;

  function append(envelope: ChatEnvelope) {
    const mine = envelope.userId === member.playerId;
    const notice = envelope.type !== "chat";
    if (!mine && !notice && !toggle.checked) unread.classList.remove("hidden");

    const bubble = document.createElement("div");
    bubble.className = notice ? "notice" : mine ? "mine" : "theirs";
    const name = document.createElement("strong");
    name.textContent = displayName?.(envelope.userId, envelope.username) ?? envelope.username;
    bubble.append(name, notice ? " " : ": ", envelope.message);
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
    if (notice && !mine) {
      const toast = document.createElement("div");
      toast.className = "alert border border-pink-300 bg-white text-black shadow-lg";
      toast.textContent = bubble.textContent;
      document.getElementById("toastContainer")?.appendChild(toast);
      window.setTimeout(() => toast.remove(), 2750);
    }
  }

  const chat = connectSocket<ChatEnvelope>({
    path, roomId, member, announce, onMessage: append,
    onStatus(ready) {
      button.disabled = !ready;
      status.textContent = ready ? "" : "Reconnecting chat…";
    },
    onEnd() {
      status.textContent = "Chat closed";
    },
  });

  toggle.onchange = () => {
    panel.hidden = !toggle.checked;
    if (toggle.checked) {
      unread.classList.add("hidden");
      messages.scrollTop = messages.scrollHeight;
    } else {
      toggle.blur();
    }
  };
  document.querySelector<HTMLFormElement>("#chatForm")!.onsubmit = (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (message && chat.send({ type: "chat", message })) {
      input.value = "";
      input.focus();
    }
  };
  return chat;
}
