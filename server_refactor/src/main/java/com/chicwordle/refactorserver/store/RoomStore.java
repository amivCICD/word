package com.chicwordle.refactorserver.store;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import com.chicwordle.refactorserver.domain.RoomState;

@Component
public class RoomStore extends RoomDirectory<RoomState> {
    private final Map<String, String> roomIdsByName = new ConcurrentHashMap<>();
    private final Map<String, String> roomNamesById = new ConcurrentHashMap<>();

    public void save(RoomState roomState) {
        update(roomState.getRoomId(), roomState);
    }

    public synchronized boolean registerName(String roomId, String roomName, String normalizedRoomName) {
        if (roomIdsByName.containsKey(normalizedRoomName)) {
            return false;
        }
        roomIdsByName.put(normalizedRoomName, roomId);
        roomNamesById.put(roomId, roomName);
        return true;
    }

    public RoomState findByNormalizedName(String normalizedRoomName) {
        String roomId = roomIdsByName.get(normalizedRoomName);
        return roomId == null ? null : find(roomId);
    }

    public String findName(String roomId) {
        return roomNamesById.get(roomId);
    }

    @Override
    public synchronized void delete(String roomId) {
        super.delete(roomId);
        String roomName = roomNamesById.remove(roomId);
        if (roomName != null) {
            roomIdsByName.remove(normalizeRoomName(roomName), roomId);
        }
    }

    private String normalizeRoomName(String roomName) {
        return roomName.trim().replaceAll("\\s+", " ").toLowerCase(java.util.Locale.ROOT);
    }
}
