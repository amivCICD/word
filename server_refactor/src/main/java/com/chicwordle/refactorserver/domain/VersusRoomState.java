package com.chicwordle.refactorserver.domain;

import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.COUNTDOWN;
import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.LOBBY;
import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.ROUND_ACTIVE;
import static com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase.ROUND_COMPLETE;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.UnaryOperator;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Outcome;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Phase;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Player;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Results;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Score;

/** Mutable only under the room's directory entry lock. */
public class VersusRoomState {
    private static final int PLAYERS = 2;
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
    private Phase phase = LOBBY;
    private int round = 1;
    private long startsAt;
    private String solution;
    private Results results;

    public VersusRoomState(String roomId, String firstWord) {
        this.roomId = roomId;
        this.solution = firstWord;
    }

    public String join(String name) {
        if (players.size() >= PLAYERS || phase == ROUND_ACTIVE || phase == COUNTDOWN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This room already has two players.");
        }
        Participant player = new Participant(checkName(name, null));
        // A different opponent never receives the last pair's private boards.
        if (phase == ROUND_COMPLETE) {
            resetBoards();
            phase = LOBBY;
        }
        players.put(player.id, player);
        return player.id;
    }

    public String username(String playerId) {
        return players.get(playerId).name;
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
        boolean ready = players.size() == PLAYERS && players.values().stream().allMatch(p -> p.connected && p.ready);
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
        List<Score> scores = players.values().stream().map(p -> p.board.score(p.id, p.name))
            .sorted(RANKING).toList();
        String winner = null;
        if (RANKING.compare(scores.get(0), scores.get(1)) != 0) {
            winner = scores.get(0).playerId();
            players.get(winner).wins++;
        }
        results = new Results(solution, winner, scores);
        phase = ROUND_COMPLETE;
        startsAt = 0;
    }

    public boolean leave(String playerId, long now) {
        if (phase == ROUND_ACTIVE) {
            players.values().forEach(p -> p.board.endByLeave(p.id.equals(playerId), Math.max(0, now - startsAt)));
            complete();
        }
        players.remove(playerId);
        players.values().forEach(p -> p.ready = false);
        updateCountdown(now);
        return players.isEmpty();
    }

    public VersusRoomSnapshot snapshot(String playerId, long now) {
        Participant me = players.get(playerId);
        return new VersusRoomSnapshot(roomId, phase, round, now, startsAt,
            players.values().stream().map(Participant::view).toList(),
            me == null ? List.of() : me.board.rows(), me == null ? null : results);
    }
}
