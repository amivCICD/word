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

## Versus Mode

Create a room and share its link or six-character code with one opponent. Both players see each other's Ready state immediately. A five-second countdown starts when both are online and ready. Either person can cancel the countdown with **Unready**.

Each player gets six guesses for the same five-letter word. During play you see the other player's progress, while their guesses stay private. The server records elapsed time, accepts only dictionary words and freezes your clock on a solve or sixth valid guess. Switching apps does not pause an active round.

| Scoring | Points |
| --- | ---: |
| Each position you turn green, counted once across all guesses | 100 |
| Solving the word | 200 |
| Each unused guess when you solve | 40 |
| Finishing time | 100 minus whole seconds elapsed, minimum 0 |

A solve always beats an unsolved board. The highest score wins. Equal scores go to fewer guesses, then lower elapsed time in milliseconds. An exact tie is a draw.

Both players get the same scorecard when both finish. **Compare boards** reveals the guesses. Both players must ready up for a rematch. Choosing **Forfeit & leave** during play gives the opponent the win and the departing player zero points. Temporary disconnections keep your seat and board.

## Multiplayer sessions

The room link identifies a room. Gameplay and chat reconnect automatically after a reload, a network interruption or a switch to another app. The server sends a fresh snapshot of the game. Chat is live only, so messages sent while disconnected are not replayed.

**Co-op** saves a private resume token for each room in `localStorage`. Reopen the link or join by room name in the same browser profile to resume your seat, even when the room is full. Multiple tabs share that seat. Friends using the same name get separate seats in separate profiles and see a number beside matching names. Each browser and device has its own storage. Clearing site data or ending a private browsing session removes its saved token.

Closing a Co-op tab marks you away when your last connection closes. You keep your score. A teammate can take over your turn without losing the current row. Turns and restart votes skip offline players. **Leave room** releases your seat across all tabs in that profile. Use it before handing a shared browser to another player.

**Versus** keeps each tab’s membership in `sessionStorage`. Return to the original tab to resume a match.

Rooms live in one running server process. There is no time limit for returning. The server retains up to 1,024 fully disconnected rooms per mode, evicting the oldest inactive room when that limit is exceeded. A server restart clears rooms.

## Verification

Run `npm run type:refactor` for the active TypeScript clients and `mvn -f server_refactor/pom.xml test` for server tests.

For browser regression tests, run the server and Vite as above, then run `npx playwright install chromium` once and `npm run test:multiplayer`. Set `MULTIPLAYER_URL` to test a locally packaged server instead, or `CHROMIUM_PATH` to use an installed Chromium executable. The tests use separate browser contexts for the two players, including a touch viewport.

[Play the hosted game](https://word.es9.app)
