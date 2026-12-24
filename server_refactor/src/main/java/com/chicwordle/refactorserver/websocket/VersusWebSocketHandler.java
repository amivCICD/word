package com.chicwordle.refactorserver.websocket;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.VersusRoomState;
import com.chicwordle.refactorserver.service.VersusRoomService;
import com.chicwordle.refactorserver.store.VersusRoomStore;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class VersusWebSocketHandler extends RoomSocketHandler<VersusRoomState> {
    private final VersusRoomStore rooms;
    private final VersusRoomService service;
    private final TaskScheduler scheduler;

    public VersusWebSocketHandler(ObjectMapper mapper, VersusRoomStore rooms, VersusRoomService service, TaskScheduler scheduler) {
        super(mapper, rooms);
        this.rooms = rooms;
        this.service = service;
        this.scheduler = scheduler;
    }

    @Override
    protected String username(VersusRoomState state, String playerId) {
        return state.username(playerId);
    }

    @Override
    protected void setConnected(String roomId, String playerId, boolean connected) {
        rooms.require(roomId).state().setConnected(playerId, connected);
        updateCountdown(roomId);
    }

    @Override
    protected void leave(String roomId, String playerId) {
        service.leave(roomId, playerId);
    }

    @Override
    protected Object snapshot(String roomId, String playerId) {
        return Map.of("type", "roomState", "snapshot", service.snapshot(roomId, playerId));
    }

    @Override
    protected void handleGame(String roomId, String playerId, JsonNode payload) {
        VersusRoomState state = rooms.require(roomId).state();
        int round = payload.path("roundNumber").asInt();
        switch (payload.path("type").asText()) {
            case "ready" -> {
                state.setReady(playerId, round, payload.path("ready").asBoolean());
                updateCountdown(roomId);
            }
            case "guess" -> service.submitGuess(roomId, playerId, round,
                payload.path("attempt").asInt(), payload.path("guess").asText());
            case "removeSeat" -> {
                // A lobby confirmation must never become a forfeit if a match starts in the meantime.
                if (!state.phase().name().equals(payload.path("status").asText())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "The room changed. Check the seats again.");
                }
                String target = payload.path("targetPlayerId").asText(null);
                String name = service.removeSeat(roomId, playerId, target, round, payload.path("playerCount").asInt());
                if (target != null) seatRemoved(roomId, target, name);
                updateCountdown(roomId);
            }
            case "rename" -> state.rename(playerId, payload.path("username").asText());
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown game event.");
        }
        broadcastState(roomId);
    }

    private void updateCountdown(String roomId) {
        long deadline = service.updateCountdown(roomId);
        if (deadline == 0) {
            return;
        }
        var entry = rooms.require(roomId);
        scheduler.schedule(() -> {
            synchronized (entry) {
                // A player may have un-readied, left, or reconnected since scheduling.
                if (rooms.get(roomId) == entry && service.startRound(roomId, deadline)) {
                    broadcastState(roomId);
                }
            }
        }, Instant.ofEpochMilli(deadline));
    }
}
