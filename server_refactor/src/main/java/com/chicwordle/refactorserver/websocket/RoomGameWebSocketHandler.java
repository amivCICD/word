package com.chicwordle.refactorserver.websocket;

import java.io.IOException;

import org.springframework.stereotype.Component;

import com.chicwordle.refactorserver.domain.GameEventPayload;
import com.chicwordle.refactorserver.domain.GameEventResponse;
import com.chicwordle.refactorserver.domain.ResetVoteRequest;
import com.chicwordle.refactorserver.domain.RoomSnapshot;
import com.chicwordle.refactorserver.domain.RoomState;
import com.chicwordle.refactorserver.service.RoomService;
import com.chicwordle.refactorserver.store.RoomStore;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class RoomGameWebSocketHandler extends RoomSocketHandler<RoomState> {
    private final RoomService roomService;

    public RoomGameWebSocketHandler(ObjectMapper mapper, RoomStore store, RoomService roomService) {
        super(mapper, store);
        this.roomService = roomService;
    }

    @Override
    protected String username(RoomState state, String playerId) {
        return state.getPlayers().stream().filter(player -> player.playerId().equals(playerId))
            .findFirst().orElseThrow().username();
    }

    @Override
    protected void setConnected(String roomId, String playerId, boolean connected) {
        roomService.setConnected(roomId, playerId, connected);
    }

    @Override
    protected void leave(String roomId, String playerId) {
        roomService.removePlayer(roomId, playerId);
    }

    @Override
    protected GameEventResponse snapshot(String roomId, String playerId) {
        return state(roomService.getRoomSnapshot(roomId));
    }

    private GameEventResponse state(RoomSnapshot snapshot) {
        return new GameEventResponse("roomState", null, snapshot, null, 0);
    }

    @Override
    protected void handleGame(String roomId, String playerId, JsonNode message) throws IOException {
        GameEventPayload payload = mapper.treeToValue(message, GameEventPayload.class);
        GameEventResponse response = switch (payload.type()) {
            case "append" -> roomService.appendLetter(roomId, playerId, payload.letter());
            case "backspace" -> roomService.backspace(roomId, playerId);
            case "submit" -> roomService.submitGuess(roomId, playerId);
            case "resetVote" -> state(roomService.recordResetVote(roomId,
                new ResetVoteRequest(playerId, Boolean.TRUE.equals(payload.confirmed()))));
            case "renameUser" -> state(roomService.updateUsername(roomId, playerId, payload.username()));
            case "takeTurn" -> state(roomService.takeTurn(roomId, playerId));
            default -> snapshot(roomId, playerId);
        };
        broadcast(roomId, ignored -> response);
    }
}
