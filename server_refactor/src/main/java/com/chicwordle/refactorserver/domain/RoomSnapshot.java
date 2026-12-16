package com.chicwordle.refactorserver.domain;

import java.util.List;

public record RoomSnapshot(
    String roomId,
    String roomName,
    String status,
    int wordLength,
    int maxRows,
    List<PlayerState> players,
    PlayerState currentTurn,
    BoardState board,
    String revealedWord,
    List<String> wordDefinition,
    List<String> resetConfirmedPlayerIds
) {
}
