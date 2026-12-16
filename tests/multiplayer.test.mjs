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
