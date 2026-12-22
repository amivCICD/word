package com.chicwordle.refactorserver.domain;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public record BoardRow(
    List<BoardCell> cells
) {
    /** Each guess starts fresh. Reserve exact matches before assigning yellows left to right. */
    public static BoardRow evaluate(String guess, String solution) {
        Map<Character, Integer> remaining = new HashMap<>();
        for (int i = 0; i < solution.length(); i++) {
            if (guess.charAt(i) != solution.charAt(i)) {
                remaining.merge(solution.charAt(i), 1, Integer::sum);
            }
        }

        List<BoardCell> cells = new ArrayList<>(guess.length());
        for (int i = 0; i < guess.length(); i++) {
            char letter = guess.charAt(i);
            int count = remaining.getOrDefault(letter, 0);
            String status;
            if (letter == solution.charAt(i)) {
                status = "correct";
            } else if (count > 0) {
                status = "present";
                remaining.put(letter, count - 1);
            } else {
                status = "miss";
            }
            cells.add(new BoardCell(String.valueOf(letter), status));
        }
        return new BoardRow(List.copyOf(cells));
    }
}
