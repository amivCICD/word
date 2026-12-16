package com.chicwordle.refactorserver.websocket;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

final class TestSocket {
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private final RoomSocketHandler<?> handler;
    private final WebSocketSession session = mock(WebSocketSession.class);
    final List<JsonNode> received = new ArrayList<>();
    CloseStatus closeStatus;

    TestSocket(RoomSocketHandler<?> handler, String path, String roomId, String token) throws IOException {
        this.handler = handler;
        when(session.getUri()).thenReturn(URI.create("ws://localhost" + path));
        when(session.isOpen()).thenAnswer(ignored -> closeStatus == null);
        doAnswer(call -> {
            TextMessage frame = call.getArgument(0);
            received.add(MAPPER.readTree(frame.getPayload()));
            return null;
        }).when(session).sendMessage(any());
        doAnswer(call -> {
            closeStatus = call.getArgument(0);
            return null;
        }).when(session).close(any());
        handler.afterConnectionEstablished(session);
        send(Map.of("type", "resume", "roomId", roomId, "token", token));
    }

    void send(Object message) throws IOException {
        handler.handleTextMessage(session, new TextMessage(MAPPER.writeValueAsString(message)));
    }

    void disconnect() {
        closeStatus = CloseStatus.GOING_AWAY;
        handler.afterConnectionClosed(session, closeStatus);
    }

    JsonNode last() {
        return received.get(received.size() - 1);
    }
}
