package com.chicwordle.refactorserver.store;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DailyWordStoreTests {
    private static final LocalDate DAY = LocalDate.of(2026, 12, 24);
    private String url;

    @BeforeEach
    void createDatabase(@TempDir Path directory) throws SQLException {
        url = "jdbc:sqlite:" + directory.resolve("words.db");
        execute("CREATE TABLE words (id INTEGER PRIMARY KEY AUTOINCREMENT, word TEXT, used BOOLEAN DEFAULT 0)");
        execute("INSERT INTO words (word, used) VALUES ('crane', 0), ('apple', 0), ('heart', 1)");
    }

    @Test
    void simultaneousColdRequestsAcrossStoresClaimJustOneWord() throws Exception {
        var stores = new DailyWordStore[4];
        for (int i = 0; i < stores.length; i++) {
            stores[i] = new DailyWordStore(url);
        }
        int clients = 16;
        var start = new CyclicBarrier(clients);
        var pool = Executors.newFixedThreadPool(clients);
        var results = new ArrayList<Future<String>>();
        try {
            for (int i = 0; i < clients; i++) {
                var store = stores[i % stores.length];
                results.add(pool.submit(() -> {
                    start.await(5, TimeUnit.SECONDS);
                    return store.wordFor(DAY).orElseThrow();
                }));
            }
            String expected = results.get(0).get(10, TimeUnit.SECONDS);
            assertThat(expected).isIn("crane", "apple");
            for (var result : results) {
                assertThat(result.get(10, TimeUnit.SECONDS)).isEqualTo(expected);
            }
            assertThat(scalar("SELECT word FROM daily_words")).isEqualTo(expected);
            assertThat(scalar("SELECT word FROM words WHERE used = 1 AND word != 'heart'")).isEqualTo(expected);
            assertThat(scalar("SELECT COUNT(*) FROM words WHERE used = 1")).isEqualTo("2");
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void restartAndRolloverKeepEachAnswerEvenAfterTheLastWordIsUsed() throws SQLException {
        var store = new DailyWordStore(url);
        var first = store.wordFor(DAY).orElseThrow();
        assertThat(new DailyWordStore(url).wordFor(DAY)).contains(first);
        var second = store.wordFor(DAY.plusDays(1)).orElseThrow();
        assertThat(second).isNotEqualTo(first);
        assertThat(store.wordFor(DAY.plusDays(2))).isEmpty();
        assertThat(new DailyWordStore(url).wordFor(DAY.plusDays(1))).contains(second);
        assertThat(scalar("SELECT COUNT(*) FROM daily_words")).isEqualTo("2");
    }

    @Test
    void failedUsageWriteRollsBackTheDayAndDoesNotPopulateTheCache() throws SQLException {
        execute("""
            CREATE TRIGGER fail_usage BEFORE UPDATE OF used ON words
            BEGIN SELECT RAISE(ABORT, 'simulated failure'); END
            """);
        var store = new DailyWordStore(url);
        assertThatThrownBy(() -> store.wordFor(DAY)).isInstanceOf(SQLException.class)
            .hasMessageContaining("simulated failure");
        assertThat(scalar("SELECT COUNT(*) FROM daily_words")).isEqualTo("0");
        assertThat(scalar("SELECT COUNT(*) FROM words WHERE used = 1")).isEqualTo("1");
        execute("DROP TRIGGER fail_usage");
        var word = store.wordFor(DAY).orElseThrow();
        assertThat(scalar("SELECT word FROM daily_words")).isEqualTo(word);
        assertThat(scalar("SELECT COUNT(*) FROM words WHERE used = 1")).isEqualTo("2");
    }

    @Test
    void compactionPreservesPriorUsageAndEnforcesUniqueAnswers() throws Exception {
        execute("INSERT INTO words (word, used) VALUES ('CRANE', 1), ('apple', 0), ('heart', 0)");
        execute(Files.readString(Path.of("sql/compact-words.sql")));
        assertThat(scalar("PRAGMA integrity_check")).isEqualTo("ok");
        assertThat(scalar("SELECT COUNT(*) FROM words")).isEqualTo("3");
        assertThat(scalar("SELECT word FROM words WHERE id = 1 AND used = 1")).isEqualTo("crane");
        assertThatThrownBy(() -> execute("INSERT INTO words (word) VALUES ('apple')"))
            .isInstanceOf(SQLException.class).hasMessageContaining("UNIQUE");
        assertThat(new DailyWordStore(url).wordFor(DAY)).contains("apple");
    }

    private void execute(String sql) throws SQLException {
        try (var db = DriverManager.getConnection(url); var stmt = db.createStatement()) {
            stmt.executeUpdate(sql);
        }
    }

    private String scalar(String sql) throws SQLException {
        try (var db = DriverManager.getConnection(url); var stmt = db.createStatement();
             var rows = stmt.executeQuery(sql)) {
            assertThat(rows.next()).isTrue();
            return rows.getString(1);
        }
    }
}
