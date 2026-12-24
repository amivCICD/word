package com.chicwordle.refactorserver.domain;

import java.util.List;
import java.util.Map;

/** During play, rows belong only to the recipient. Completed results are shared by the room. */
public record VersusRoomSnapshot(
    String roomId,
    String hostPlayerId,
    int playerCount,
    Phase status,
    int roundNumber,
    long serverNow,
    long startsAt,
    List<Player> players,
    List<BoardRow> rows,
    Results results
) {
    public enum Phase { LOBBY, COUNTDOWN, ROUND_ACTIVE, ROUND_COMPLETE }
    public enum Outcome { SOLVED, OUT_OF_GUESSES, FORFEIT, WON_BY_FORFEIT }

    public record Player(
        String playerId, String username, boolean connected, boolean ready,
        int guesses, boolean finished, Long elapsedMillis, int totalWins
    ) {}

    public record Results(String word, String winnerPlayerId, List<Score> scores, Map<String, Integer> ranks) {}

    public record Score(
        String playerId, String username, Outcome outcome, long elapsedMillis,
        int guesses, int correctLetters, int letterPoints, int solvePoints,
        int guessPoints, int timePoints, int points, List<BoardRow> rows
    ) {}
}
