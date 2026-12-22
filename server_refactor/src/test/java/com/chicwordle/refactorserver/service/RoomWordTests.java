package com.chicwordle.refactorserver.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
import java.sql.DriverManager;
import java.sql.SQLException;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.fasterxml.jackson.databind.ObjectMapper;

class RoomWordTests {
    @Test
    void distinctFiveLetterWordsAreCachedAndRematchesChangeTheAnswer(@TempDir Path directory) throws SQLException {
        var database = directory.resolve("words.db");
        var words = new WordService(database.toString(), new ObjectMapper());
        try (var connection = DriverManager.getConnection("jdbc:sqlite:" + database);
             var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE words (word TEXT)");
            statement.execute("INSERT INTO words VALUES ('crane'),('CRANE'),('apple'),('apple'),('bad'),('12345')");
            assertThat(words.getRandomRoomWord()).isIn("APPLE", "CRANE");
            statement.execute("DROP TABLE words");
        }
        assertThat(words.isValidGuess("ApPle")).isTrue();
        assertThat(words.isValidGuess("bad")).isFalse();
        assertThat(words.isValidGuess("12345")).isFalse();
        assertThat(words.getNextRoomWord("APPLE")).isEqualTo("CRANE");
        assertThat(words.getNextRoomWord("CRANE")).isEqualTo("APPLE");
    }
}
