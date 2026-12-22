package com.chicwordle.refactorserver.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class BoardRowTests {
    @Test
    void eachRemainingCopyCanEarnOneYellowEvenWhenAnotherCopyIsGreen() {
        assertThat(BoardRow.evaluate("PAPER", "APPLE").cells()).extracting(BoardCell::status)
            .containsExactly("present", "present", "correct", "present", "miss");
        assertThat(BoardRow.evaluate("KAYAK", "AWAKE").cells()).extracting(BoardCell::status)
            .containsExactly("present", "present", "miss", "present", "miss");
    }
}
