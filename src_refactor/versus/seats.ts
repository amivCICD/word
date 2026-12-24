import { element } from "../shared/roomElements";
import type { GameAction, Player, VersusRoomSnapshot } from "./types";
import { el } from "./view";

export function createSeatControls(send: (action: GameAction) => boolean) {
  const manage = el<HTMLButtonElement>("manage-seats-btn");
  const dialog = el<HTMLDialogElement>("manageSeats");
  const form = el<HTMLFormElement>("seatForm");
  const remove = el<HTMLButtonElement>("remove-seat-btn");
  const options = el("seatOptions");
  const effect = el("seatEffect");
  let previous: VersusRoomSnapshot | undefined;

  function update(snapshot: VersusRoomSnapshot, me: Player) {
    const { players, playerCount, roundNumber, status } = snapshot;
    const active = status === "ROUND_ACTIVE";
    const empty = !active && playerCount > 2 && playerCount > players.length;
    const others = players.filter(p => p.playerId !== me.playerId && !(active && p.finished));
    manage.hidden = snapshot.hostPlayerId !== me.playerId || status === "COUNTDOWN" || (!empty && !others.length);

    // Never carry a selection across a roster change, reconnect or round boundary.
    const last = previous;
    if (dialog.open && (manage.hidden || last?.status !== status || last.playerCount !== playerCount
      || last.players.length !== players.length || players.some((p, index) => {
        const old = last.players[index];
        return p.playerId !== old.playerId || p.connected !== old.connected || p.username !== old.username
          || p.finished !== old.finished || p.ready !== old.ready;
      }))) dialog.close();
    previous = snapshot;

    manage.onclick = () => {
      remove.disabled = true;
      options.replaceChildren();
      effect.textContent = "";
      const size = playerCount > 2 ? `The room will have ${playerCount - 1} seats.` : "You can invite a replacement.";
      function option(name: string, statusText: string, explanation: string, targetPlayerId?: string) {
        const label = element("label", "seat-choice");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "seat";
        radio.value = targetPlayerId ?? "";
        radio.required = true;
        radio.onchange = () => {
          remove.disabled = false;
          effect.textContent = explanation;
          remove.textContent = targetPlayerId ? "Remove player" : "Close seat";
        };
        label.append(radio, element("strong", "name", name), element("span", "", statusText));
        options.append(label);
      }

      remove.textContent = "Remove seat";
      if (empty) option("Empty seat", `${playerCount - players.length} open`, `Close one unused seat. ${size}`);
      for (const p of others) {
        const state = !p.connected ? "Away" : active ? "Playing" : p.ready ? "Ready" : "Not ready";
        const endsRound = active && (players.length === 2 || (me.finished && others.length === 1));
        const consequence = active
          ? `${p.username} will forfeit this round and score zero points.`
          : `${p.username} will leave the room.`;
        option(p.username, state, `${consequence} ${endsRound ? "This ends the round." : size}`, p.playerId);
      }
      form.onsubmit = event => {
        event.preventDefault();
        if (remove.disabled) return;
        const targetPlayerId = new FormData(form).get("seat")?.toString() || undefined;
        if (send({ type: "removeSeat", status, playerCount, roundNumber, targetPlayerId })) dialog.close();
      };
      dialog.showModal();
    };
  }

  function setConnected(connected: boolean) {
    manage.disabled = !connected;
    if (!connected) dialog.close();
  }

  return { update, setConnected };
}
