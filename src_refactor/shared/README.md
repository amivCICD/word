# Refactor Workspace

The active multiplayer clients use the Spring Boot module in `server_refactor/`.

- `single_player/` contains new single-player entry code.
- `multi_player/` contains the shared-board co-op game.
- `versus/` contains the two-player race, private board, and shared results.
- `shared/` contains the tab membership, reconnecting WebSocket client, and chat UI for both modes.
