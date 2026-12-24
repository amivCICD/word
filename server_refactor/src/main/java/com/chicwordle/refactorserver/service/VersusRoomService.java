package com.chicwordle.refactorserver.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.JoinedRoom;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot;
import com.chicwordle.refactorserver.domain.VersusRoomState;
import com.chicwordle.refactorserver.store.VersusRoomStore;

@Service
public class VersusRoomService {
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();
    private final VersusRoomStore rooms;
    private final WordService words;
    private final Clock clock;

    public VersusRoomService(VersusRoomStore rooms, WordService words, Clock clock) {
        this.rooms = rooms;
        this.words = words;
        this.clock = clock;
    }

    public JoinedRoom<VersusRoomSnapshot> createRoom(String name) {
        return createRoom(name, 2);
    }

    public JoinedRoom<VersusRoomSnapshot> createRoom(String name, int playerCount) {
        String code;
        do {
            StringBuilder builder = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                builder.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            }
            code = builder.toString();
        } while (rooms.find(code) != null);

        var state = new VersusRoomState(code, words.getRandomRoomWord().toUpperCase(Locale.ROOT), playerCount);
        String playerId = state.join(name);
        var entry = rooms.create(code, state);
        synchronized (entry) {
            return entry.admit(playerId, state.snapshot(playerId, clock.millis()));
        }
    }

    public JoinedRoom<VersusRoomSnapshot> joinRoom(String code, String name) {
        var entry = rooms.require(code.toUpperCase(Locale.ROOT));
        synchronized (entry) {
            String playerId = entry.state().join(name);
            return entry.admit(playerId, entry.state().snapshot(playerId, clock.millis()));
        }
    }

    public VersusRoomSnapshot snapshot(String code, String playerId) {
        var entry = rooms.require(code.toUpperCase(Locale.ROOT));
        synchronized (entry) {
            return entry.state().snapshot(playerId, clock.millis());
        }
    }

    public void submitGuess(String code, String playerId, int round, int attempt, String guess) {
        long submittedAt = clock.millis();
        if (guess == null || !guess.matches("[a-zA-Z]{5}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter five letters.");
        }
        String word = guess.toUpperCase(Locale.ROOT);
        if (!words.isValidGuess(word)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Word not in list.");
        }
        rooms.require(code).state().submit(playerId, round, attempt, word, submittedAt);
    }

    public long updateCountdown(String code) {
        return rooms.require(code).state().updateCountdown(clock.millis());
    }

    public boolean startRound(String code, long deadline) {
        var state = rooms.require(code).state();
        return state.startRound(deadline, words::getNextRoomWord);
    }

    public void leave(String code, String playerId) {
        var entry = rooms.require(code);
        entry.revoke(playerId);
        if (entry.state().leave(playerId, clock.millis())) {
            rooms.delete(code);
        }
    }

    public String removeSeat(String code, String hostId, String targetId, int round, int playerCount) {
        var entry = rooms.require(code);
        String name = entry.state().removeSeat(hostId, targetId, round, playerCount, clock.millis());
        if (targetId != null) entry.revoke(targetId);
        return name;
    }
}
