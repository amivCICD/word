package com.chicwordle.refactorserver.domain;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Outcome;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot.Score;

/** Accepted guesses and the finish time are recorded by the server, never supplied by a player. */
final class VersusBoard {
    private static final int MAX_ROWS = 6;
    private final List<BoardRow> rows = new ArrayList<>();
    private final Set<Integer> correctPositions = new HashSet<>();
    private Long elapsedMillis;
    private Outcome outcome;

    List<BoardRow> rows() {
        return List.copyOf(rows);
    }

    int guesses() {
        return rows.size();
    }

    boolean finished() {
        return outcome != null;
    }

    Long elapsedMillis() {
        return elapsedMillis;
    }

    void submit(String guess, String solution, long elapsed) {
        BoardRow row = BoardRow.evaluate(guess, solution);
        rows.add(row);
        for (int i = 0; i < row.cells().size(); i++) {
            if ("correct".equals(row.cells().get(i).status())) {
                correctPositions.add(i);
            }
        }
        if (guess.equals(solution) || guesses() == MAX_ROWS) {
            outcome = guess.equals(solution) ? Outcome.SOLVED : Outcome.OUT_OF_GUESSES;
            elapsedMillis = elapsed;
        }
    }

    void endByLeave(boolean leaving, long elapsed) {
        if (!finished() || leaving) {
            outcome = leaving ? Outcome.FORFEIT : Outcome.WON_BY_FORFEIT;
            if (elapsedMillis == null) {
                elapsedMillis = elapsed;
            }
        }
    }

    Score score(String id, String name) {
        int letters = outcome == Outcome.FORFEIT ? 0 : correctPositions.size() * 100;
        int solve = outcome == Outcome.SOLVED ? 200 : 0;
        int guessBonus = outcome == Outcome.SOLVED ? (MAX_ROWS - guesses()) * 40 : 0;
        int time = outcome == Outcome.SOLVED || outcome == Outcome.OUT_OF_GUESSES
            ? (int) Math.max(0, 100 - elapsedMillis / 1000) : 0;
        return new Score(id, name, outcome, elapsedMillis, guesses(), correctPositions.size(),
            letters, solve, guessBonus, time, letters + solve + guessBonus + time, rows());
    }
}
