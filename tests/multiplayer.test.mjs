import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const base = process.env.MULTIPLAYER_URL ?? "http://127.0.0.1:5173";
let browser;

before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});
after(async () => browser?.close());

async function player(t, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  // Block the optional confetti CDN. Both game modes should work on the local server alone.
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  page.setDefaultTimeout(10_000);
  return page;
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
  await checkLayout(page, 390, 844);
  assert.deepEqual(await gameStyles(page), original);
  await page.keyboard.type("CRANE");
  await waitForText(page, "#cell-0-4", "E");
  await page.tap("#enter");
  await page.waitForSelector('#cell-0-4[data-mark]:not([data-mark="empty"])');
  await checkLayout(page, 320, 568);
  await page.reload();
  await waitForConnections(page);
  await waitForText(page, "#cell-0-4", "E");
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
    if (await page.isHidden("#keyboard")) break;
    await page.keyboard.type(words[row]);
    await page.keyboard.press("Enter");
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
  await a.waitForSelector("#cell-0-0[data-mark]", { state: "attached" });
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
  await b.waitForSelector("#results");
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
