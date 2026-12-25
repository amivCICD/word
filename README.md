# Chic Wordle

Play the daily word, replay with new words, or invite friends to co-op and Versus rooms. The game uses TypeScript and Spring Boot.

## Local development

Start the multiplayer backend from the repository root using Java 17 and Maven.

```bash
cd server_refactor
mvn spring-boot:run
```

In a second terminal, start Vite from the repository root using Node.js 20 or later.

```bash
npm ci
npm run dev
```

Open [Chic Wordle](http://localhost:5173/) and select [Play multiplayer](http://localhost:5173/multiplayer/) to choose Co-op or Versus. Room links still go straight to the invited game. Vite proxies API and WebSocket traffic to Spring Boot on port 1985, so local requests stay same-origin in the browser.

To serve the built site from Spring Boot, run `npm run buildCSS` and `npm run build` before packaging `server_refactor`. The Dockerfile already runs both steps.

The active server reads the existing SQLite database at `../server/chicwordle.db` relative to `server_refactor/`. Use `app.sqlite.path` to point to another copy. The original `server/` module is kept for comparison and lacks the current room APIs.

## Daily words and SQLite

Both daily-word endpoints use the server's calendar date. On the first request, SQLite records that date's answer in `daily_words` and marks it used in one transaction. The server caches the answer after commit. Replays and multiplayer can still draw from the whole dictionary.

The bundled database is already compacted. For a separate copy of the old database, stop the app and back up the file first. From the repository root, run the following against the offline copy.

```bash
sqlite3 -bail /path/to/chicwordle.db < server_refactor/sql/compact-words.sql
```

The script keeps the first ID for each word, preserves its used flag if any copy was used, and enforces one row per five-letter word. The old flags contain no dates, so dated history begins with the first daily request after the upgrade.

## Docker persistence

Run `docker compose up -d --build` to serve the app on port 1985. Compose and the GitHub Actions deployment both mount the Docker volume `chicwordle-data` at `/app/server`. Use one deployment method at a time on the same Docker host. Docker creates the volume automatically and seeds an empty volume with the image's `chicwordle.db`.

On the first GitHub Actions deployment from the old container, the workflow stops the game and saves its database directory under `$HOME/chicwordle-pre-volume.*` on the self-hosted runner. The job logs the exact path. A temporary `node:24-alpine` container imports usage flags and any dated answers into the compact dictionary. If the import fails, the workflow restarts the old container. Compose by itself does not import a previous container's data.

Later deployments reuse the volume. Apply future dictionary or schema changes to the persistent database after backing it up. Rebuilding the image leaves the existing data in place. Use `docker compose down` to stop Compose. Adding `-v` would delete the database volume.

## Versus Mode

Choose **2 to 6 players**, including yourself, when creating a room. Share its link or six-character code. Everyone can see who's ready. A five-second countdown starts when every seat is filled and all players are online and ready. Anyone can cancel it with **Unready**.

The creator is the host. In **Manage seats**, the host can close an empty seat or remove a player who opted out. Other players keep their Ready status. The room always requires at least two players. If the host leaves, the role passes to the next connected player when possible.

Each player gets six guesses for the same five-letter word. During play you see the other player's progress, while their guesses stay private. The server records elapsed time, accepts only dictionary words and freezes your clock on a solve or sixth valid guess. Switching apps does not pause an active round.

| Scoring | Points |
| --- | ---: |
| Each position you turn green, counted once across all guesses | 100 |
| Solving the word | 200 |
| Each unused guess when you solve | 40 |
| Finishing time | 100 minus whole seconds elapsed, minimum 0 |

A solve always beats an unsolved board. The highest score wins. Equal scores go to fewer guesses, then lower elapsed time in milliseconds. An exact tie is a draw.

Temporary disconnections keep your seat and board. During play, **Forfeit & leave** or host removal gives the departing player zero points. Hosts can only remove unfinished players while a round is active. Others continue playing, and the last remaining player wins by forfeit.

When everyone finishes, two players see a side-by-side scorecard and larger groups see ranked standings. **Compare boards** reveals everyone's guesses. Players who forfeited remain on the scoreboard. The remaining players can ready up for a rematch.

## Multiplayer sessions

The room link identifies a room. Gameplay and chat reconnect automatically after a reload, a network interruption or a switch to another app. The server sends a fresh snapshot of the game. Chat is live only, so messages sent while disconnected are not replayed.

**Co-op** saves a private resume token for each room in `localStorage`. Reopen the link or join by room name in the same browser profile to resume your seat, even when the room is full. Multiple tabs share that seat. Friends using the same name get separate seats in separate profiles and see a number beside matching names. Each browser and device has its own storage. Clearing site data or ending a private browsing session removes its saved token.

Closing a Co-op tab marks you away when your last connection closes. You keep your score. A teammate can take over your turn without losing the current row. Turns and restart votes skip offline players. **Leave room** releases your seat across all tabs in that profile. Use it before handing a shared browser to another player.

**Versus** keeps each tab’s membership in `sessionStorage`. Return to the original tab to resume a match.

Rooms live in one running server process. There is no time limit for returning. The server retains up to 1,024 fully disconnected rooms per mode, evicting the oldest inactive room when that limit is exceeded. A server restart clears rooms.

## Verification

Run `npm run type:refactor` for the active TypeScript clients and `mvn -f server_refactor/pom.xml test` for server tests.

For browser regression tests, run the server and Vite as above, then run `npx playwright install chromium` once and `npm run test:multiplayer`. Set `MULTIPLAYER_URL` to test a locally packaged server instead, or `CHROMIUM_PATH` to use an installed Chromium executable. The tests use separate browser contexts for up to six players, including a touch viewport.

[Play the hosted game](https://word.es9.app)
