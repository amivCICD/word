export function element(tag: string, className: string, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function playerCard(
  player: { playerId: string; username: string },
  mine: boolean,
  status: string,
  highlight: boolean,
) {
  const card = element("div", `player${mine ? " me" : ""}`);
  card.dataset.playerId = player.playerId;
  const name = element("strong", "name", player.username);
  name.title = player.username;
  const line = element("div", "player-name");
  line.append(name);
  if (mine) line.append(element("span", "you", "You"));
  card.append(line);
  if (status) card.append(element("span", `seat-state${highlight ? " ready" : ""}`, status));
  return card;
}
