import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const base = process.env.MULTIPLAYER_URL ?? "http://127.0.0.1:5173";
let browser;

before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});
after(async () => browser?.close());

async function profile(t, mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const errors = [];
  context.on("page", page => page.on("pageerror", error => errors.push(error.message)));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  // Block the optional confetti CDN. Both game modes should work on the local server alone.
  await context.route("https://cdn.jsdelivr.net/**", route => route.abort());
  context.setDefaultTimeout(10_000);
  return context;
}

async function player(t, mobile = false) {
  return (await profile(t, mobile)).newPage();
}

function waitForText(page, selector, text) {
  return page.waitForFunction(([selector, text]) => document.querySelector(selector)?.textContent.includes(text), [selector, text]);
}

function waitForConnections(page) {
  return page.waitForFunction(() => document.querySelector("#gameConnection")?.textContent === ""
    && document.querySelector("#sendTextBtn")?.disabled === false);
}

function lifecycle(page, name) {
  return page.evaluate(event => window.dispatchEvent(new Event(event)), name);
}

async function checkTileFlip(page) {
  // Look for a real 3D transform while the last clue is still concealed.
  await page.waitForFunction(() => {
    const tile = document.querySelector(".game-board .word-row.box");
    return tile && getComputedStyle(tile).transform.startsWith("matrix3d");
  });
  const last = await page.locator(".game-board .word-row").nth(4).getAttribute("data-mark");
  assert.ok(!last || last === "empty");
}

async function gameStyles(page) {
  return page.evaluate(() => {
    const style = selector => {
      const { width, height, font, backgroundColor, color, border, borderRadius } =
        getComputedStyle(document.querySelector(selector));
      return { width, height, font, backgroundColor, color, border, borderRadius };
    };
    return [".game-board .word-row", ".key-row .kbd", "#enter", "#backspace"].map(style);
  });
}

async function checkLayout(page, width, height) {
  await page.setViewportSize({ width, height });
  const layout = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll(".game-board .word-row")];
    const keys = [...document.querySelectorAll(".key-row .kbd")];
    return {
      width: document.documentElement.scrollWidth,
      frames: tiles.filter(tile => {
        const style = getComputedStyle(tile);
        return style.borderStyle === "solid" && style.borderColor === "rgb(255, 255, 255)"
          && parseFloat(style.borderWidth) >= 2;
      }).length,
      visibleKeys: keys.filter(key => {
        const rect = key.getBoundingClientRect();
        return rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;
      }).length,
    };
  });
  assert.deepEqual(layout, { width, frames: 30, visibleKeys: 28 }, `Game layout at ${width}×${height}`);
}

test("single-player counts repeated letters per guess and keeps the best keyboard clue", async t => {
  const page = await player(t, true);
  for (const [path, word] of [["wordoftheday", "CRANE"], ["newgameword", "APPLE"]]) {
    await page.route("**/" + path, route => route.fulfill({
      json: { word }, headers: { "Access-Control-Allow-Origin": "*" },
    }));
  }
  const daily = page.waitForResponse("**/wordoftheday");
  await page.goto(base + "/");
  await (await daily).finished();

  async function guess(row, word, expected) {
    await page.keyboard.type(word);
    await page.tap("#enter");
    if (word === "AWAKE") await checkTileFlip(page);
    const tiles = page.locator(".game-board .word-row[data-mark]");
    await tiles.nth(row * 5 + 4).waitFor();
    assert.deepEqual(await tiles.evaluateAll(cells => cells.slice(-5).map(cell => cell.dataset.mark)), expected);
  }
  const key = letter => page.getByText(letter, { exact: true }).and(page.locator(".kbd"));
  await guess(0, "AWAKE", ["miss", "miss", "correct", "miss", "correct"]);
  await guess(1, "KAYAK", ["miss", "present", "miss", "miss", "miss"]);
  assert.equal(await key("A").getAttribute("data-mark"), "correct");

  await page.tap(".drawer-button");
  await page.tap(".drawer-side .startNewGame");
  await page.waitForSelector(".game-board [data-mark]", { state: "detached" });
  assert.equal(await page.locator(".kbd[data-mark]").count(), 0);
  await page.tap(".drawer-overlay", { position: { x: 350, y: 100 } });
  await guess(0, "PAPER", ["present", "present", "correct", "present", "miss"]);
  assert.equal(await key("P").getAttribute("data-mark"), "correct");
});

test("one multiplayer link opens the mode chooser and co-op keeps its frames after scoring", async t => {
  const page = await player(t, true);
  // The multiplayer link must work independently of the daily word service.
  await page.route("**/wordoftheday", route => route.abort());
  await page.goto(base + "/");
  const original = await gameStyles(page);
  const play = page.getByRole("link", { name: "Play multiplayer", exact: true });
  assert.equal(await page.locator('a[href*="multiplayer"], a[href*="multi_player_refactor"], a[href*="versus_refactor"]').count(), 1);
  await checkLayout(page, 740, 390);
  await checkLayout(page, 320, 568);
  await page.tap(".key-row .kbd");
  await play.press("Enter");
  await page.waitForURL(base + "/multiplayer/");
  await page.getByRole("heading", { name: "Choose a mode", exact: true }).waitFor();
  await page.getByRole("link", { name: "Versus", exact: true }).tap();
  await page.waitForSelector("#versus-username-input");
  await page.getByRole("link", { name: /Change mode/ }).tap();
  await page.getByRole("link", { name: "Co-op", exact: true }).tap();
  await page.fill("#room-id-input", "frames-" + Date.now());
  await page.tap("#create-room-btn");
  await waitForConnections(page);
  const teammate = await player(t);
  await teammate.goto(page.url());
  await waitForConnections(teammate);
  await checkLayout(page, 390, 844);
  assert.deepEqual(await gameStyles(page), original);
  await page.keyboard.type("CRANE");
  await waitForText(page, "#cell-0-4", "E");
  await page.tap("#enter");
  await Promise.all([checkTileFlip(page), checkTileFlip(teammate)]);
  // A vote broadcasts a fresh copy of the board during the reveal.
  await teammate.click("#restart-vote-btn");
  await waitForText(page, "#restartStatus", "1 of 2 votes");
  for (const client of [page, teammate]) {
    assert.equal(await client.getAttribute("#cell-0-4", "data-mark"), "empty");
    assert.equal(await client.getAttribute('[data-key="E"]', "data-mark"), "empty");
  }
  await page.waitForSelector('#cell-0-4[data-mark]:not([data-mark="empty"])');
  await checkLayout(page, 320, 568);
  await page.reload();
  await waitForConnections(page);
  await waitForText(page, "#cell-0-4", "E");
  assert.equal(await page.locator(".game-board .box").count(), 0);
  await checkLayout(page, 390, 844);
  await checkLayout(page, 1280, 900);
});

async function chat(a, b) {
  await waitForConnections(a);
  await waitForConnections(b);
  const text = `Hi <em>there</em> ${Date.now()}`;
  await a.click("#arrowBar");
  await a.fill("#textMessageInput", text);
  await a.press("#textMessageInput", "Enter");
  await waitForText(b, "#textMessages", text);
  assert.equal(await b.locator("#textMessages em").count(), 0);
  await b.waitForSelector("#unreadChatIndicator");
  await b.click("#arrowBar");
  await b.waitForSelector("#unreadChatIndicator", { state: "hidden" });
  await b.fill("#textMessageInput", "Reply " + text);
  await b.click("#sendTextBtn");
  await waitForText(a, "#textMessages", "Reply " + text);
  await a.click("#arrowBar");
  await b.click("#arrowBar");
}

const coopLobby = base + "/multi_player_refactor/";
const seat = page => page.getAttribute(".player.me", "data-player-id");

async function createCoopRoom(page, roomName) {
  await page.goto(coopLobby);
  await page.fill("#username-input", "Ava");
  await page.fill("#room-id-input", roomName);
  await page.click("#create-room-btn");
  await waitForConnections(page);
  const invite = page.url();
  const id = new URL(invite).searchParams.get("room");
  const roomUrl = base + "/api/rooms/" + id;
  return { invite, id, roomUrl, room: async () => (await fetch(roomUrl)).json() };
}

test("co-op results can be reviewed until the next puzzle", async t => {
  const page = await player(t, true);
  await page.setViewportSize({ width: 320, height: 568 });
  // Use the room's real connection and supply both outcomes without relying on a random solution.
  let game;
  await page.routeWebSocket("**/ws/game", socket => {
    game = socket;
    socket.connectToServer();
  });
  const { invite, room } = await createCoopRoom(page, "results-" + Date.now());
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: text => { window.copiedLink = text; } } });
  });
  await page.getByRole("button", { name: "Copy game link" }).tap();
  await waitForText(page, "#copy-room-link-btn", "Copied");
  assert.equal(await page.evaluate(() => window.copiedLink), invite);
  await waitForText(page, "#copy-room-link-btn", "Copy game link");
  const links = page.locator("#gameStatusPanel footer button");
  assert.equal(await links.evaluateAll(buttons => new Set(buttons.map(button => button.offsetTop)).size), 1);

  const review = page.getByRole("button", { name: "Review scoreboard" });
  const modal = page.locator("#gameOverModal");
  assert.equal(await review.isVisible(), false);
  for (const status of ["COMPLETED", "FAILED"]) {
    const wordDefinition = status === "COMPLETED" ? ["a tall bird"] : ["Definition unavailable"];
    const snapshot = { ...await room(), status, revealedWord: "CRANE", wordDefinition };
    game.send(JSON.stringify({ type: "roomState", snapshot }));
    await modal.waitFor({ state: "visible" });
    const scores = await page.innerText("#modalScoreList");
    await modal.getByRole("button", { name: "Close" }).tap();
    const definition = status === "COMPLETED" ? "A tall bird." : "Unavailable.";
    assert.deepEqual(await page.locator("#gameAnswer p").allTextContents(), ["Word: CRANE", "Definition: " + definition]);
    await review.tap();
    await modal.waitFor({ state: "visible" });
    assert.equal(await page.innerText("#modalScoreList"), scores);
    await page.keyboard.press("Escape");
    await page.tap("#restart-vote-btn");
    await page.locator("#gameAnswer").waitFor({ state: "hidden" });
    assert.equal(await review.isVisible(), false);
  }
});

test("co-op rejoin by invite and by room name restores the same seat even with matching names", async t => {
  const roomName = "rejoin-" + Date.now();
  const host = await profile(t);
  const first = await host.newPage();
  const { invite, room } = await createCoopRoom(first, roomName);
  const originalId = await seat(first);

  const friend = await player(t);
  await friend.goto(coopLobby);
  await friend.fill("#username-input", "Ava");
  await friend.fill("#room-id-input", roomName);
  await friend.click("#open-room-btn");
  await waitForConnections(friend);
  assert.notEqual(await seat(friend), originalId);
  await waitForText(friend, ".player.me .name", "Ava (2)");
  await first.keyboard.type("CRA");
  await waitForText(friend, "#cell-0-2", "A");
  await first.click("#restart-vote-btn");
  await waitForText(friend, "#restartStatus", "Ava (1)");
  const before = await room();
  await first.close();
  await waitForText(friend, "#playerQueue", "Away");

  const reopened = await host.newPage();
  await reopened.goto(invite);
  await waitForConnections(reopened);
  assert.equal(await seat(reopened), originalId);
  assert.deepEqual(await room(), before);
  await chat(reopened, friend);
  await waitForText(friend, "#textMessages .theirs strong", "Ava (1)");
  await reopened.close();
  await waitForText(friend, "#playerQueue", "Away");

  const byName = await host.newPage();
  await byName.goto(coopLobby);
  await byName.fill("#room-id-input", roomName.toUpperCase());
  await byName.click("#open-room-btn");
  await waitForConnections(byName);
  assert.equal(await seat(byName), originalId);
  assert.deepEqual(await room(), before);
  await byName.click("#leave-room-btn");
  await byName.waitForSelector("#username-input");
  assert.equal((await room()).players.length, 1);
  await byName.goto(invite);
  await waitForConnections(byName);
  assert.notEqual(await seat(byName), originalId);
  assert.equal((await room()).players.length, 2);
});

test("co-op rejoin upgrades a tab-only seat and a late disconnect cannot erase its replacement", async t => {
  const owner = await player(t);
  const { invite, id } = await createCoopRoom(owner, "upgrade-" + Date.now());
  const key = "room-member:coop:" + id;
  const guest = await profile(t);
  const oldTab = await guest.newPage();
  await oldTab.goto(invite);
  await waitForConnections(oldTab);
  const original = await seat(oldTab);

  // Simulate an open tab from before Co-op memberships persisted across tabs.
  await oldTab.evaluate(key => {
    sessionStorage.setItem(key, localStorage.getItem(key));
    localStorage.removeItem(key);
  }, key);
  await oldTab.reload();
  await waitForConnections(oldTab);
  assert.equal(await seat(oldTab), original);
  assert.equal(await oldTab.evaluate(key => sessionStorage.getItem(key), key), null);
  await lifecycle(oldTab, "pagehide");
  await waitForText(owner, "#playerQueue", "Away");

  const current = await guest.newPage();
  await current.goto(invite);
  await waitForConnections(current);
  assert.equal(await seat(current), original);
  await current.click("#leave-room-btn");
  await current.waitForSelector("#username-input");
  assert.equal(await current.evaluate(key => localStorage.getItem(key), key), null);
  await current.goto(invite);
  await waitForConnections(current);
  const replacement = await seat(current);
  assert.notEqual(replacement, original);

  await oldTab.bringToFront();
  await lifecycle(oldTab, "pageshow");
  await oldTab.waitForSelector("#username-input");
  await current.reload();
  await waitForConnections(current);
  assert.equal(await seat(current), replacement);
  assert.equal(await current.locator(".player").count(), 2);
});

test("co-op rejoin shares a seat across simultaneous tabs and restores a seat in a full room", async t => {
  const owner = await player(t);
  const { invite, roomUrl, room } = await createCoopRoom(owner, "tabs-" + Date.now());
  const guest = await profile(t);
  const tabs = await Promise.all([guest.newPage(), guest.newPage()]);
  await Promise.all(tabs.map(tab => tab.goto(invite).then(() => waitForConnections(tab))));
  const playerId = await seat(tabs[0]);
  assert.equal(await seat(tabs[1]), playerId);
  assert.equal((await room()).players.length, 2);
  await Promise.all(tabs.map(tab => tab.close()));
  await waitForText(owner, "#playerQueue", "Away");

  for (let i = 0; i < 4; i++) {
    const response = await fetch(roomUrl + "/join", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "Friend " + i }),
    });
    assert.ok(response.ok);
  }
  const returned = await guest.newPage();
  await returned.goto(invite);
  await waitForConnections(returned);
  assert.equal(await seat(returned), playerId);
  assert.equal(await returned.locator(".player").count(), 6);
  const stranger = await player(t);
  await stranger.goto(invite);
  await waitForText(stranger, "#app", "room is full");
});

test("co-op preserves the current turn, draft and chat across mobile interruptions", async t => {
  const a = await player(t, true);
  const b = await player(t);
  await a.goto(base + "/multi_player_refactor/");
  await a.fill("#username-input", "Ava");
  await a.fill("#room-id-input", "browser-" + Date.now());
  await a.click("#create-room-btn");
  await waitForConnections(a);
  const url = a.url();
  const id = new URL(url).searchParams.get("room");
  const room = () => fetch(base + "/api/rooms/" + id);
  const host = (await (await room()).json()).currentTurn.playerId;
  await b.goto(url);
  await waitForConnections(b);
  await waitForText(a, "#restartStatus", "0 of 2 votes");
  assert.equal(await a.textContent(".player.me .name"), "Ava");
  assert.equal(await a.textContent(".player.me .seat-state"), "Your turn");
  assert.equal(await b.textContent(".player.me .seat-state"), "Up next");
  await checkLayout(a, 320, 568);
  await checkLayout(a, 740, 390);
  await checkLayout(a, 390, 844);
  await a.tap("#restart-vote-btn");
  await waitForText(b, "#restartStatus", "1 of 2 votes · Ava");
  await waitForText(a, "#restart-vote-btn", "Cancel vote");
  await a.tap("#restart-vote-btn");
  await waitForText(b, "#restartStatus", "0 of 2 votes");
  await chat(a, b);
  await a.keyboard.type("CRA");
  await waitForText(b, "#cell-0-2", "A");
  await a.click("#arrowBar");
  await a.fill("#textMessageInput", "Unsent draft");
  await lifecycle(a, "pagehide");
  await waitForText(b, "#playerQueue", "Away");
  await lifecycle(a, "pageshow");
  await waitForConnections(a);
  assert.equal(await a.inputValue("#textMessageInput"), "Unsent draft");
  await a.reload();
  await waitForConnections(a);
  await waitForText(a, "#cell-0-2", "A");
  const snapshot = await (await room()).json();
  assert.equal(snapshot.players.length, 2);
  assert.equal(snapshot.currentTurn.playerId, host);
  assert.equal(snapshot.board.activeRowIndex, 0);

  await a.context().setOffline(true);
  await b.click("#take-turn-btn");
  await b.waitForSelector("#take-turn-btn", { state: "detached" });
  await b.keyboard.type("NE");
  await waitForText(b, "#cell-0-4", "E");
  await a.context().setOffline(false);
  await waitForConnections(a);
  await waitForText(a, "#cell-0-4", "E");
  await chat(a, b);

  await b.click("#restart-vote-btn");
  await waitForText(a, "#restartStatus", "1 of 2 votes");
  assert.equal((await a.textContent("#cell-0-4")).trim(), "E");
  await a.tap("#restart-vote-btn");
  await waitForText(b, "#restartStatus", "0 of 2 votes");
  assert.equal(await b.textContent("#cell-0-4"), "");
  await waitForText(a, ".player.me .seat-state", "Your turn");

  await b.click("#leave-room-btn");
  await waitForText(a, "#textMessages", "left the room");
  await lifecycle(a, "pagehide");
  await lifecycle(a, "pageshow");
  await waitForConnections(a);
  assert.equal((await (await room()).json()).players[0].playerId, host);
  await a.click("#leave-room-btn");
  await a.waitForSelector("#username-input");
  assert.equal((await room()).status, 404);
});

// A phone may resume with OPEN sockets which no longer deliver any responses.
async function checkSilentDisconnect(page) {
  await page.bringToFront();
  await page.evaluate(() => {
    const send = WebSocket.prototype.send;
    const stale = new Set();
    window.reconnectedPaths = new Set();
    WebSocket.prototype.send = function (text) {
      const path = new URL(this.url).pathname;
      if (path.startsWith("/ws/versus")) {
        if (JSON.parse(text).type === "ping" && !window.reconnectedPaths.has(path)) stale.add(this);
        if (stale.has(this)) return;
        if (JSON.parse(text).type === "resume") window.reconnectedPaths.add(path);
      }
      send.call(this, text);
    };
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForFunction(() => window.reconnectedPaths.size === 2);
  await waitForConnections(page);
}

// Each match has a random word. These guesses finish a board on either a solve or row six.
async function finishBoard(page, firstRow = 0) {
  const words = ["crane", "apple", "taste", "smile", "peach", "heart"];
  for (let row = firstRow; row < words.length; row++) {
    if (await page.isDisabled("#enter")) break;
    await page.keyboard.type(words[row]);
    await page.keyboard.press("Enter");
    // Start the next guess during this row's reveal, just as a fast player can.
    await page.waitForFunction(index => document.querySelector(`#cell-${index}-0[data-mark]`)
      || !document.getElementById("results").hidden, row);
  }
}

test("Versus broadcasts readiness, protects guesses, and shares results and rematches", async t => {
  const a = await player(t, true);
  const b = await player(t);
  await a.goto(base + "/");
  const original = await gameStyles(a);
  await a.goto(base + "/versus_refactor/");
  await a.fill("#versus-username-input", "Alice");
  await a.click("#versus-create-room-btn");
  await waitForConnections(a);
  const invite = a.url();
  const code = new URL(invite).searchParams.get("room");
  assert.match(code, /^[A-Z2-9]{6}$/);
  const key = "room-member:versus:" + code;
  assert.equal(await a.evaluate(key => sessionStorage.getItem(key) !== null && localStorage.getItem(key) === null, key), true);
  await a.click("#versus-ready-btn");
  await waitForText(a, "#versus-ready-btn", "Unready");
  assert.equal(await a.getAttribute("#room", "data-phase"), "LOBBY");

  await b.goto(invite);
  await b.fill("#versus-username-input", "Blake");
  await b.click("#versus-join-room-btn");
  await waitForText(a, "#players", "Blake");
  await waitForText(b, "#players", "✓ Ready");
  await chat(a, b);
  await b.click("#versus-ready-btn");
  await waitForText(a, "#readyStatus", "Starting");
  await a.click("#versus-ready-btn");
  await waitForText(b, "#readyStatus", "Waiting for Alice");
  await a.click("#versus-ready-btn");
  await a.waitForSelector("#race");
  await b.waitForSelector("#race");
  await checkSilentDisconnect(a);

  for (const [width, height] of [[320, 568], [740, 390], [390, 844]]) {
    await checkLayout(a, width, height);
  }
  assert.deepEqual(await gameStyles(a), original);
  await checkLayout(b, 1280, 900);
  for (const key of "CRA") await a.tap(`[data-key="${key}"]`);
  await chat(a, b);
  assert.equal(await a.textContent("#cell-0-3"), "");
  await a.reload();
  await waitForConnections(a);
  await waitForText(a, "#cell-0-2", "A");
  await a.keyboard.type("NE");
  await a.keyboard.press("Enter");
  await checkTileFlip(a);
  await a.waitForSelector("#cell-0-4[data-mark]", { state: "attached" });
  if (await a.isVisible("#keyboard")) await checkLayout(a, 390, 844);
  assert.equal(await b.textContent("#versus-board"), "");
  const publicRoom = await (await fetch(base + "/api/versus/rooms/" + code)).json();
  assert.equal(publicRoom.players[0].guesses, 1);
  assert.deepEqual(publicRoom.rows, []);
  assert.equal(publicRoom.results, null);
  assert.equal(publicRoom.debugWord, undefined);

  await finishBoard(a, 1);
  await waitForText(a, "#waiting", "Blake");
  await lifecycle(a, "pagehide");
  await waitForText(b, "#players", "Away");
  await finishBoard(b);
  await b.waitForSelector("#roundToast");
  assert.ok(await b.isVisible("#race"));
  assert.ok(await b.isHidden("#results"));
  assert.equal(await b.textContent("#players .me .seat-state"), "Finished");
  assert.equal(await b.locator("#versus-board .box").count(), 0);
  await b.waitForSelector("#results");
  assert.ok(await b.isHidden("#roundToast"));
  await lifecycle(a, "pageshow");
  await a.waitForSelector("#results");
  assert.equal(await a.innerText("#results"), await b.innerText("#results"));
  assert.equal(await a.locator("#results tbody tr").count(), 5);
  await a.click("#results summary");
  assert.equal(await a.locator("#results .mini-board").count(), 2);
  await chat(a, b);

  await b.click("#versus-ready-btn");
  await waitForText(a, "#readyStatus", "Blake is ready");
  assert.ok(await a.isVisible("#results"));
  await a.click("#versus-ready-btn");
  await a.waitForSelector("#race");
  await b.waitForSelector("#race");
  await waitForText(a, "#roundLabel", "Round 2");
  assert.equal(await a.textContent("#versus-board"), "");
  await b.click("#versus-leave-btn");
  await b.click("#forfeit");
  await waitForText(a, "#results", "Forfeited");
  await waitForText(a, "#textMessages", "left the room");
  await a.click("#versus-leave-btn");
  await a.waitForSelector("#landing");
});

async function createVersus(t, count) {
  const host = await player(t, true);
  await host.goto(base + "/versus_refactor/");
  await host.fill("#versus-username-input", "Ava");
  await host.getByRole("radio", { name: String(count), exact: true }).check();
  await host.tap("#versus-create-room-btn");
  await waitForConnections(host);
  await waitForText(host, "#roundLabel", `1/${count}`);
  return host;
}

async function joinVersus(t, invite, username) {
  const guest = await player(t);
  await guest.goto(invite);
  assert.ok(await guest.isHidden("#playerCountField"));
  await guest.fill("#versus-username-input", username);
  await guest.click("#versus-join-room-btn");
  await waitForConnections(guest);
  return guest;
}

async function chooseSeat(host, name) {
  await host.click("#manage-seats-btn");
  assert.ok(await host.isDisabled("#remove-seat-btn"));
  await host.getByRole("radio", { name }).check();
  assert.ok(await host.locator("#manageSeats").evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth),
    "Seat confirmation must fit inside the dialog without horizontal scrolling");
  await host.click("#remove-seat-btn");
}

test("Versus host can shrink the lobby and remove an occupied seat without losing readiness", async t => {
  for (const playerCount of [1, 7, 2.5]) {
    const response = await fetch(base + "/api/versus/rooms", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hostUsername: "Ava", playerCount }),
    });
    assert.equal(response.status, 400);
  }
  const a = await createVersus(t, 4);
  const b = await joinVersus(t, a.url(), "Blake");
  const c = await joinVersus(t, a.url(), "Cam");
  await a.reload();
  await waitForConnections(a);
  await a.setViewportSize({ width: 320, height: 568 });
  assert.ok(await b.isHidden("#manage-seats-btn"));
  await a.click("#versus-ready-btn");
  await b.click("#versus-ready-btn");
  await chooseSeat(a, /Empty seat/);
  await waitForText(b, "#roundLabel", "3/3");
  assert.equal(await b.getAttribute("#room", "data-phase"), "LOBBY");
  await chooseSeat(a, /Cam/);
  await waitForText(c, "#landingError", "host removed your seat");
  await waitForText(b, "#readyStatus", "Starting");
  await waitForText(b, "#textMessages", "removed by the host");
  await b.click("#versus-ready-btn");
  await waitForText(a, "#roundLabel", "2/2");
  await a.click("#versus-leave-btn");
  await waitForText(b, "#players", "Host");
  await waitForText(b, "#roundLabel", "1/2");
});

test("Versus six-player race continues after a forfeit and releases results for an away seat", async t => {
  const a = await createVersus(t, 6);
  const players = [a];
  for (const name of ["Blake", "Cam", "Dev", "Eli", "Fran"]) {
    players.push(await joinVersus(t, a.url(), name));
  }
  const [host, guest, , , away, leaving] = players;
  await waitForText(host, "#roundLabel", "6/6");
  await Promise.all(players.slice(0, 5).map(p => p.click("#versus-ready-btn")));
  await waitForText(leaving, "#readyStatus", "5 of 6");
  assert.equal(await host.getAttribute("#room", "data-phase"), "LOBBY");
  await leaving.click("#versus-ready-btn");
  await Promise.all(players.map(p => p.waitForSelector("#race")));
  assert.equal(await host.locator("#players .player").count(), 6);
  for (const [width, height] of [[320, 568], [360, 670], [375, 812], [740, 390], [390, 844]]) {
    await checkLayout(host, width, height);
  }
  await chat(guest, away);
  await leaving.click("#versus-leave-btn");
  await leaving.click("#forfeit");
  await waitForText(host, "#textMessages", "left the room");
  await lifecycle(away, "pagehide");
  await waitForText(host, "#players", "Away");
  await Promise.all(players.slice(0, 4).map(p => finishBoard(p)));
  await waitForText(host, "#waiting", "Eli");
  assert.ok(await host.isHidden("#results"));
  await chooseSeat(host, /Eli.*Away/);
  await host.waitForSelector("#roundToast");
  for (const client of players.slice(0, 4)) await client.waitForSelector("#results");
  assert.equal(await host.locator(".leaderboard li").count(), 6);
  await waitForText(host, "#roundLabel", "6 players");
  await waitForText(host, "#rematchHeading", "4/4 players");
  assert.equal(await host.locator(".leaderboard .standing-stats", { hasText: "Forfeited" }).count(), 2);
  for (const client of players.slice(1, 4)) {
    assert.equal(await client.innerText("#results"), await host.innerText("#results"));
  }
  await host.click("#results summary");
  assert.equal(await host.locator(".mini-board").count(), 6);
  await lifecycle(away, "pageshow");
  await waitForText(away, "#landingError", "saved seat is no longer available");
  await Promise.all(players.slice(0, 4).map(p => p.click("#versus-ready-btn")));
  await host.waitForSelector("#race");
  await waitForText(host, "#roundLabel", "Round 2");
  assert.equal(await host.locator("#players .player").count(), 4);
  assert.equal(await host.textContent("#versus-board"), "");
});
