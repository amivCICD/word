package com.chicwordle.refactorserver.domain;

import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.COUNTDOWN;
import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.LOBBY;
import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.ROUND_ACTIVE;
import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.ROUND_COMPLETE;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Outcome;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Player;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Results;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Score;

/** Mutable only under the room's directory entry lock. */
public class VersusRoomState {
    private static final int MIN_PLAYERS = 2;
    private static final int MAX_PLAYERS = 6;
    private static final long COUNTDOWN_MILLIS = 5_000;
    private static final Comparator<Score> RANKING = Comparator
        .comparing((Score score) -> score.outcome() == Outcome.FORFEIT)
        .thenComparing(Comparator.comparingInt(Score::points).reversed())
        .thenComparingInt(Score::guesses)
        .thenComparingLong(Score::elapsedMillis);

    private static final class Participant {
        final String id = UUID.randomUUID().toString();
        String name;
        boolean connected;
        boolean ready;
        int wins;
        VersusBoard board = new VersusBoard();

        Participant(String name) {
            this.name = name;
        }

        Player view() {
            return new Player(id, name, connected, ready, board.guesses(), board.finished(), board.elapsedMillis(), wins);
        }
    }

    private final String roomId;
    private final Map<String, Participant> players = new LinkedHashMap<>();
    // Keep departed players in this round's standings without retaining their memberships.
    private final List<Score> forfeits = new ArrayList<>();
    private String hostPlayerId;
    private int playerCount;
    private Phase phase = LOBBY;
    private int round = 1;
    private long startsAt;
    private String solution;
    private Results results;

    public VersusRoomState(String roomId, String firstWord, int playerCount) {
        if (playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose 2 to 6 players, including yourself.");
        }
        this.roomId = roomId;
        this.solution = firstWord;
        this.playerCount = playerCount;
    }

    public String join(String name) {
        if (players.size() >= playerCount || phase == ROUND_ACTIVE || phase == COUNTDOWN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This room is full or already playing.");
        }
        Participant player = new Participant(checkName(name, null));
        // A newcomer must never receive the previous group's private boards.
        if (phase == ROUND_COMPLETE) {
            resetBoards();
            phase = LOBBY;
        }
        players.put(player.id, player);
        if (hostPlayerId == null) hostPlayerId = player.id;
        return player.id;
    }

    public String username(String playerId) {
        return players.get(playerId).name;
    }

    public Phase phase() {
        return phase;
    }

    public void rename(String playerId, String name) {
        if (phase != LOBBY && (phase != COUNTDOWN || results != null)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Edit your name before the round starts.");
        }
        players.get(playerId).name = checkName(name, playerId);
    }

    private String checkName(String name, String playerId) {
        String trimmed = name == null ? "" : name.strip();
        if (trimmed.isBlank() || trimmed.length() > 15) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a name with 1 to 15 characters.");
        }
        if (players.values().stream().anyMatch(p -> !p.id.equals(playerId) && p.name.equalsIgnoreCase(trimmed))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That name is already taken in this room.");
        }
        return trimmed;
    }

    public void setConnected(String playerId, boolean connected) {
        players.get(playerId).connected = connected;
    }

    public void setReady(String playerId, int roundNumber, boolean ready) {
        if (phase == ROUND_ACTIVE || round != roundNumber) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ready state is locked for this round.");
        }
        players.get(playerId).ready = ready;
    }

    /** Return a deadline only when a new countdown needs scheduling. */
    public long updateCountdown(long now) {
        if (phase == ROUND_ACTIVE) {
            return 0;
        }
        boolean ready = players.size() == playerCount && players.values().stream().allMatch(p -> p.connected && p.ready);
        if (ready && phase != COUNTDOWN) {
            phase = COUNTDOWN;
            startsAt = now + COUNTDOWN_MILLIS;
            return startsAt;
        }
        if (!ready && phase == COUNTDOWN) {
            phase = results == null ? LOBBY : ROUND_COMPLETE;
            startsAt = 0;
        }
        return 0;
    }

    public boolean startRound(long deadline, UnaryOperator<String> nextWord) {
        if (phase != COUNTDOWN || startsAt != deadline) {
            return false;
        }
        if (results != null) {
            resetBoards();
        }
        players.values().forEach(p -> p.ready = false);
        if (round > 1) {
            solution = nextWord.apply(solution);
        }
        phase = ROUND_ACTIVE;
        return true;
    }

    private void resetBoards() {
        players.values().forEach(p -> {
            p.board = new VersusBoard();
            p.ready = false;
        });
        results = null;
        forfeits.clear();
        round++;
    }

    public void submit(String playerId, int roundNumber, int attempt, String guess, long now) {
        VersusBoard board = players.get(playerId).board;
        if (phase != ROUND_ACTIVE || round != roundNumber || now < startsAt || board.finished()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot guess right now.");
        }
        if (attempt != board.guesses() + 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This guess has already been submitted.");
        }
        board.submit(guess, solution, now - startsAt);
        if (players.values().stream().allMatch(p -> p.board.finished())) {
            complete();
        }
    }

    private void complete() {
        List<Score> scores = Stream.concat(players.values().stream().map(p -> p.board.score(p.id, p.name)), forfeits.stream())
            .sorted(RANKING).toList();
        Map<String, Integer> ranks = new LinkedHashMap<>();
        int rank = 0;
        for (int i = 0; i < scores.size(); i++) {
            Score score = scores.get(i);
            if (score.outcome() == Outcome.FORFEIT) break;
            if (i == 0 || RANKING.compare(score, scores.get(i - 1)) != 0) rank = i + 1;
            ranks.put(score.playerId(), rank);
        }
        String winner = RANKING.compare(scores.get(0), scores.get(1)) == 0 ? null : scores.get(0).playerId();
        if (winner != null) players.get(winner).wins++;
        results = new Results(solution, winner, scores, Map.copyOf(ranks));
        phase = ROUND_COMPLETE;
        startsAt = 0;
    }

    /** A null target closes one unoccupied seat. Return the removed player's name for chat. */
    public String removeSeat(String actorId, String targetId, int roundNumber, int expectedCount, long now) {
        if (!actorId.equals(hostPlayerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the host can remove seats.");
        }
        if (phase == COUNTDOWN || round != roundNumber || playerCount != expectedCount) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The room changed. Check the seats again.");
        }
        if (targetId == null) {
            if (players.size() >= playerCount || playerCount <= MIN_PLAYERS || phase == ROUND_ACTIVE) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "No empty seat can be removed.");
            }
            playerCount--;
            return null;
        }
        Participant target = players.get(targetId);
        if (target == null || targetId.equals(actorId) || (phase == ROUND_ACTIVE && target.board.finished())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This seat cannot be removed.");
        }
        if (phase != ROUND_ACTIVE) playerCount = Math.max(MIN_PLAYERS, playerCount - 1);
        leave(targetId, now);
        return target.name;
    }

    public boolean leave(String playerId, long now) {
        Participant leaving = players.remove(playerId);
        if (players.isEmpty()) return true;
        if (playerId.equals(hostPlayerId)) {
            hostPlayerId = players.values().stream().filter(p -> p.connected).findFirst()
                .orElseGet(() -> players.values().iterator().next()).id;
        }
        if (phase == ROUND_ACTIVE) {
            long elapsed = Math.max(0, now - startsAt);
            leaving.board.endByLeave(true, elapsed);
            forfeits.add(leaving.board.score(leaving.id, leaving.name));
            playerCount = Math.max(MIN_PLAYERS, players.size());
            if (players.size() == 1) players.values().iterator().next().board.endByLeave(false, elapsed);
            if (players.values().stream().allMatch(p -> p.board.finished())) complete();
        }
        // A lobby departure leaves an open seat for a replacement. The host can close it.
        if (phase == COUNTDOWN) updateCountdown(now);
        return false;
    }

    public VersusRoomSnapshot snapshot(String playerId, long now) {
        Participant me = players.get(playerId);
        return new VersusRoomSnapshot(roomId, hostPlayerId, playerCount, phase, round, now, startsAt,
            players.values().stream().map(Participant::view).toList(),
            me == null ? List.of() : me.board.rows(), me == null ? null : results);
    }
}
