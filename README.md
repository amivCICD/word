# Spring Boot, TypeScript powered "Chic" style and themed Wordle game that allows replayability after the initial word of the day.

## Local development

The current multiplayer frontend uses the backend in `server_refactor/`. Start it from the repository root with:

```bash
cd server_refactor
mvn spring-boot:run
```

In a second terminal, start Vite from the repository root:

```bash
npm install
npm run dev
```

Open `http://localhost:5173/multi_player_refactor/`. Vite proxies API and WebSocket traffic to Spring Boot on port 1985, so local requests stay same-origin in the browser.

The original backend remains in `server/` for comparison, but it does not provide the refactored `/api/rooms` endpoints.

- **Note:** you must build the SQLite database upon fresh install as the DB is not portable on a fresh build. To do so, uncomment out these lines in ServerApplication.java: // SQLiteCreateTable.createWordTable("words"); // InsertWordsToDB.insertManyWords(AllWords.WORDS);

### View the demo here: https://word.es9.app
# Happy Wordling!

## Multiplayer sessions

The room link identifies a room. Each tab keeps a separate membership in `sessionStorage`. Reloading, returning from another app, or losing the network reconnects gameplay and chat automatically. A fresh game snapshot restores progress. Chat is live only, so messages sent while disconnected are not replayed.

In co-op, an away player keeps their score. If it is their turn, a teammate can take over the existing row without using a guess. Turns and restart votes skip offline players. Use **Leave Room** to release your seat. Closing a socket alone does not count as leaving.

Rooms live in one running server process. There is no time limit for returning. The server retains up to 1,024 fully disconnected rooms per mode, evicting the oldest inactive room when that limit is exceeded. A server restart clears rooms.

Run `npm run type:refactor` for the active TypeScript clients and `mvn -f server_refactor/pom.xml test` for server tests.

For browser regression tests, run the server and Vite as above, then run `npx playwright install chromium` once and `npm run test:multiplayer`. Set `MULTIPLAYER_URL` to test a locally packaged server instead, or `CHROMIUM_PATH` to use an installed Chromium executable. The tests use separate browser contexts for the two players, including a touch viewport.
