package com.chicwordle.refactorserver.store;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.JoinedRoom;

/** Each entry is the shared lock for HTTP joins, socket events and disconnects in one room. */
public class RoomDirectory<T> {
    public static final class Entry<T> {
        private final Map<String, String> tokens = new HashMap<>();
        private volatile T state;

        private Entry(T state) {
            this.state = state;
        }

        public T state() {
            return state;
        }

        public synchronized <S> JoinedRoom<S> admit(String playerId, S snapshot) {
            String token = UUID.randomUUID().toString();
            tokens.put(token, playerId);
            return new JoinedRoom<>(snapshot, playerId, token);
        }

        public synchronized String playerId(String token) {
            return tokens.get(token);
        }

        public synchronized void revoke(String playerId) {
            tokens.values().remove(playerId);
        }
    }

    // An OS can freeze a tab indefinitely. Bound abandoned rooms by count, not a mobile timer.
    private static final int MAX_DORMANT_ROOMS = 1024;
    private final LinkedHashSet<String> dormant = new LinkedHashSet<>();
    private final Map<String, Entry<T>> rooms = new ConcurrentHashMap<>();

    public synchronized Entry<T> create(String roomId, T state) {
        Entry<T> entry = new Entry<>(state);
        if (rooms.putIfAbsent(roomId, entry) != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Room already exists");
        }
        markDormant(roomId);
        return entry;
    }

    public synchronized void markDormant(String roomId) {
        if (rooms.containsKey(roomId)) {
            dormant.add(roomId);
            if (dormant.size() > MAX_DORMANT_ROOMS) {
                delete(dormant.iterator().next());
            }
        }
    }

    public synchronized boolean activate(String roomId, Entry<T> entry) {
        if (rooms.get(roomId) != entry) {
            return false;
        }
        dormant.remove(roomId);
        return true;
    }

    public Entry<T> get(String roomId) {
        return rooms.get(roomId);
    }

    public Entry<T> require(String roomId) {
        Entry<T> entry = rooms.get(roomId);
        if (entry == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found");
        }
        return entry;
    }

    public T find(String roomId) {
        Entry<T> entry = rooms.get(roomId);
        return entry == null ? null : entry.state;
    }

    protected void update(String roomId, T state) {
        require(roomId).state = state;
    }

    public synchronized void delete(String roomId) {
        dormant.remove(roomId);
        rooms.remove(roomId);
    }
}
