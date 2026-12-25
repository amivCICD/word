package com.chicwordle.refactorserver.store;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.Optional;

/** Only the first request for a date needs SQLite. Multiplayer uses a separate cache. */
public final class DailyWordStore {
    private final String sqliteUrl;
    private LocalDate cachedDay;
    private String cachedWord;

    public DailyWordStore(String sqliteUrl) {
        this.sqliteUrl = sqliteUrl;
    }

    public synchronized Optional<String> wordFor(LocalDate day) throws SQLException {
        if (day.equals(cachedDay)) {
            return Optional.of(cachedWord);
        }

        try (var db = DriverManager.getConnection(sqliteUrl);
             var schema = db.createStatement()) {
            schema.executeUpdate("""
                CREATE TABLE IF NOT EXISTS daily_words (
                    day TEXT NOT NULL PRIMARY KEY,
                    word TEXT NOT NULL COLLATE NOCASE UNIQUE
                )
                """);
            db.setAutoCommit(false);
            try {
                var word = findOrChoose(db, day.toString());
                db.commit();
                if (word.isPresent()) {
                    cachedDay = day;
                    cachedWord = word.get();
                }
                return word;
            } catch (SQLException error) {
                db.rollback();
                throw error;
            }
        }
    }

    private Optional<String> findOrChoose(Connection db, String day) throws SQLException {
        // Start with a write so two connections never have to upgrade competing read locks.
        // A restart or another process using this file must honor the existing choice.
        try (var choose = db.prepareStatement("""
                 INSERT INTO daily_words (day, word)
                 SELECT ?, word FROM words WHERE used = 0
                 ORDER BY RANDOM() LIMIT 1
                 ON CONFLICT(day) DO NOTHING
                 """);
             var lookup = db.prepareStatement("SELECT word FROM daily_words WHERE day = ?");
             var markUsed = db.prepareStatement("UPDATE words SET used = 1 WHERE word = ? COLLATE NOCASE")) {
            choose.setString(1, day);
            boolean created = choose.executeUpdate() == 1;
            lookup.setString(1, day);
            String word;
            try (var row = lookup.executeQuery()) {
                if (!row.next()) {
                    return Optional.empty();
                }
                word = row.getString(1);
            }
            if (created) {
                markUsed.setString(1, word);
                markUsed.executeUpdate();
            }
            return Optional.of(word);
        }
    }
}
