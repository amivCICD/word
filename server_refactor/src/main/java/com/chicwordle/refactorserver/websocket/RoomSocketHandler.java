package com.chicwordle.refactorserver.websocket;

import java.io.IOException;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;

import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.adapter.NativeWebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import jakarta.websocket.Session;

import com.chicwordle.refactorserver.domain.ChatEnvelope;
import com.chicwordle.refactorserver.store.RoomDirectory;
import com.chicwordle.refactorserver.store.RoomDirectory.Entry;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Gameplay and chat have independent transports and a shared room membership. Authenticate
 * the first frame instead of putting the resume token in URLs or accepting a sender ID.
 */
public abstract class RoomSocketHandler<T> extends TextWebSocketHandler {
    private record Client<T>(WebSocketSession socket, Entry<T> room, String roomId, String playerId, boolean chat) {}

    private static final CloseStatus EXPIRED = new CloseStatus(4401, "Room or membership no longer available");
    private final Map<WebSocketSession, Client<T>> clients = new ConcurrentHashMap<>();
    private final Map<Entry<T>, Set<Client<T>>> groups = new ConcurrentHashMap<>();
    private final RoomDirectory<T> directory;
    protected final ObjectMapper mapper;

    protected RoomSocketHandler(ObjectMapper mapper, RoomDirectory<T> directory) {
        this.mapper = mapper;
        this.directory = directory;
    }

    protected abstract String username(T state, String playerId);
    protected abstract void setConnected(String roomId, String playerId, boolean connected);
    protected abstract void leave(String roomId, String playerId);
    protected abstract Object snapshot(String roomId, String playerId);
    protected abstract void handleGame(String roomId, String playerId, JsonNode payload) throws IOException;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        // Suspended phones may never send a close frame. Expire the transport only.
        if (session instanceof NativeWebSocketSession nativeSocket) {
            Session transport = nativeSocket.getNativeSession(Session.class);
            if (transport != null) {
                transport.setMaxIdleTimeout(75_000);
            }
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        JsonNode payload = mapper.readTree(message.getPayload());
        Client<T> client = clients.get(session);
        if (client == null) {
            resume(session, payload);
            return;
        }
        synchronized (client.room()) {
            if (!clients.containsKey(session)) {
                return;
            }
            String type = payload.path("type").asText();
            try {
                if ("ping".equals(type)) {
                    send(session, Map.of("type", "pong"));
                } else if (client.chat()) {
                    if ("chat".equals(type)) {
                        String text = payload.path("message").asText("").strip();
                        if (!text.isBlank() && text.length() <= 500) {
                            chat(client, "chat", text);
                        }
                    }
                } else if ("leave".equals(type)) {
                    leaveRoom(client);
                } else {
                    handleGame(client.roomId(), client.playerId(), payload);
                }
            } catch (ResponseStatusException exception) {
                send(session, Map.of("type", "error", "message", exception.getReason() == null
                    ? "Unable to complete that action" : exception.getReason()));
            }
        }
    }

    private void resume(WebSocketSession session, JsonNode payload) throws IOException {
        String roomId = payload.path("roomId").asText();
        Entry<T> room = directory.get(roomId);
        if (!"resume".equals(payload.path("type").asText()) || room == null) {
            session.close(EXPIRED);
            return;
        }
        synchronized (room) {
            String playerId = room.playerId(payload.path("token").asText());
            if (playerId == null || !session.isOpen() || !directory.activate(roomId, room)) {
                session.close(EXPIRED);
                return;
            }
            boolean isChat = session.getUri().getPath().endsWith("/chat");
            Client<T> client = new Client<>(session, room, roomId, playerId, isChat);
            clients.put(session, client);
            groups.computeIfAbsent(room, ignored -> new HashSet<>()).add(client);
            if (isChat) {
                send(session, Map.of("type", "chatReady"));
                if (payload.path("announce").asBoolean()) {
                    chat(client, "join", "joined the room");
                }
            } else {
                setConnected(roomId, playerId, true);
                broadcastState(roomId);
            }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Client<T> client = clients.get(session);
        if (client == null) {
            return;
        }
        synchronized (client.room()) {
            if (clients.remove(session) == null) {
                return;
            }
            Set<Client<T>> group = groups.get(client.room());
            group.remove(client);
            // The old mobile socket's delayed close can arrive after its replacement.
            if (!client.chat() && group.stream().noneMatch(other ->
                    !other.chat() && other.playerId().equals(client.playerId()) && other.socket().isOpen())) {
                setConnected(client.roomId(), client.playerId(), false);
                broadcastState(client.roomId());
            }
            if (group.isEmpty()) {
                groups.remove(client.room());
                directory.markDormant(client.roomId());
            }
        }
    }

    private void leaveRoom(Client<T> client) {
        chat(client, "leave", "left the room");
        leave(client.roomId(), client.playerId());
        closeMembership(client.room(), client.playerId(), new CloseStatus(4400, "Left room"));
        Set<Client<T>> group = groups.get(client.room());
        if (group.isEmpty()) {
            groups.remove(client.room());
            directory.markDormant(client.roomId());
        } else if (directory.find(client.roomId()) != null) {
            broadcastState(client.roomId());
        }
    }

    /** Called under the entry lock after revoking the seat, including when only chat is connected. */
    protected final void seatRemoved(String roomId, String playerId, String name) {
        Entry<T> room = directory.require(roomId);
        closeMembership(room, playerId, new CloseStatus(4403, "Seat removed by host"));
        broadcastChat(room, new ChatEnvelope("leave", name, playerId, "was removed by the host"));
    }

    private void closeMembership(Entry<T> room, String playerId, CloseStatus status) {
        Set<Client<T>> group = groups.get(room);
        for (Client<T> other : List.copyOf(group)) {
            if (other.playerId().equals(playerId)) {
                group.remove(other);
                clients.remove(other.socket());
                close(other.socket(), status);
            }
        }
    }

    private void chat(Client<T> client, String type, String message) {
        String name = username(client.room().state(), client.playerId());
        broadcastChat(client.room(), new ChatEnvelope(type, name, client.playerId(), message));
    }

    private void broadcastChat(Entry<T> room, ChatEnvelope envelope) {
        for (Client<T> receiver : List.copyOf(groups.get(room))) {
            if (receiver.chat()) {
                send(receiver.socket(), envelope);
            }
        }
    }

    protected final void broadcastState(String roomId) {
        broadcast(roomId, playerId -> snapshot(roomId, playerId));
    }

    protected final void broadcast(String roomId, Function<String, Object> messageForPlayer) {
        Entry<T> room = directory.require(roomId);
        synchronized (room) {
            for (Client<T> receiver : List.copyOf(groups.getOrDefault(room, Set.of()))) {
                if (!receiver.chat()) {
                    send(receiver.socket(), messageForPlayer.apply(receiver.playerId()));
                }
            }
        }
    }

    private void send(WebSocketSession socket, Object payload) {
        try {
            if (socket.isOpen()) {
                socket.sendMessage(new TextMessage(mapper.writeValueAsString(payload)));
            }
        } catch (IOException | IllegalStateException exception) {
            // A broken transport must not prevent delivery to the rest of the room.
            close(socket, CloseStatus.SERVER_ERROR);
        }
    }

    private void close(WebSocketSession socket, CloseStatus status) {
        try {
            socket.close(status);
        } catch (IOException ignored) {
            // The transport has already gone away.
        }
    }
}
