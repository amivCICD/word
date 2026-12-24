package com.chicwordle.refactorserver.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.JoinRoomRequest;
import com.chicwordle.refactorserver.domain.JoinedRoom;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot;
import com.chicwordle.refactorserver.service.VersusRoomService;
import com.fasterxml.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/versus/rooms")
public class VersusRoomController {
    private final VersusRoomService service;

    public VersusRoomController(VersusRoomService service) {
        this.service = service;
    }

    @GetMapping("/{roomId}")
    public VersusRoomSnapshot getRoom(@PathVariable String roomId) {
        return service.snapshot(roomId, null);
    }

    public record CreateVersusRoomRequest(String hostUsername, JsonNode playerCount) {}

    @PostMapping
    public JoinedRoom<VersusRoomSnapshot> createRoom(@RequestBody CreateVersusRoomRequest request) {
        JsonNode count = request.playerCount();
        if (count == null || count.isNull()) return service.createRoom(request.hostUsername());
        if (!count.isIntegralNumber() || !count.canConvertToInt()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a whole number of players.");
        }
        return service.createRoom(request.hostUsername(), count.intValue());
    }

    @PostMapping("/{roomId}/join")
    public JoinedRoom<VersusRoomSnapshot> joinRoom(@PathVariable String roomId, @RequestBody JoinRoomRequest request) {
        return service.joinRoom(roomId, request.username());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> roomError(ResponseStatusException error) {
        String message = error.getStatusCode() == HttpStatus.NOT_FOUND && "Room not found".equals(error.getReason())
            ? "Room not found. Check the room code." : error.getReason();
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("message", message));
    }
}
