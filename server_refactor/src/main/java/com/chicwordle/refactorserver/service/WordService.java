package com.chicwordle.refactorserver.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.WordOfDayResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class WordService {
    private final String sqliteUrl;
    private final ObjectMapper objectMapper;
    private String dailyWord;
    private LocalDate lastGeneratedDate;
    private static final String DICTIONARY_API = "https://dictionaryapi.com/api/v3/references/thesaurus/json/";
    private static final String DICTIONARY_API_KEY = "?key=d465c9ab-7253-4549-aa42-8700856c931d";

    public WordService(@Value("${app.sqlite.path}") String sqlitePath, ObjectMapper objectMapper) {
        this.sqliteUrl = "jdbc:sqlite:" + Path.of(sqlitePath).normalize();
        this.objectMapper = objectMapper;
    }

    public WordOfDayResponse getWordOfTheDay() {
        LocalDate today = LocalDate.now();
        if (dailyWord != null && today.equals(lastGeneratedDate)) {
            return new WordOfDayResponse(dailyWord);
        }

        String selectSql = "SELECT id, word FROM words WHERE used != 1 ORDER BY RANDOM() LIMIT 1;";
        String updateSql = "UPDATE words SET used = 1 WHERE id = ?;";

        try (
            Connection connection = DriverManager.getConnection(sqliteUrl);
            PreparedStatement selectStatement = connection.prepareStatement(selectSql);
            var resultSet = selectStatement.executeQuery()
        ) {
            if (!resultSet.next()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No unused words available");
            }

            int id = resultSet.getInt("id");
            dailyWord = resultSet.getString("word");
            lastGeneratedDate = today;

            try (PreparedStatement updateStatement = connection.prepareStatement(updateSql)) {
                updateStatement.setInt(1, id);
                updateStatement.executeUpdate();
            }

            return new WordOfDayResponse(dailyWord);
        } catch (SQLException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to load word of the day", exception);
        }
    }

    private record RoomWords(List<String> choices, Set<String> valid) {}
    private RoomWords roomWords;

    // The word list is static during play. Avoid scanning the entire SQLite table on each
    // timed submission, and give each distinct answer the same chance of being selected.
    private synchronized RoomWords roomWords() {
        if (roomWords != null) {
            return roomWords;
        }
        Set<String> words = new HashSet<>();
        try (
            Connection connection = DriverManager.getConnection(sqliteUrl);
            PreparedStatement statement = connection.prepareStatement("SELECT DISTINCT word FROM words");
            var rows = statement.executeQuery()
        ) {
            while (rows.next()) {
                String word = rows.getString("word");
                if (word != null && word.matches("[a-zA-Z]{5}")) {
                    words.add(word.toUpperCase(Locale.ROOT));
                }
            }
        } catch (SQLException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to load room words", exception);
        }
        if (words.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No words available");
        }
        roomWords = new RoomWords(List.copyOf(words), Set.copyOf(words));
        return roomWords;
    }

    public String getRandomRoomWord() {
        List<String> choices = roomWords().choices();
        return choices.get(ThreadLocalRandom.current().nextInt(choices.size()));
    }

    public String getNextRoomWord(String previous) {
        List<String> choices = roomWords().choices();
        if (choices.size() == 1 || !roomWords().valid().contains(previous)) {
            return getRandomRoomWord();
        }
        // Draw from all but the last slot, substituting it for the previous answer.
        String candidate = choices.get(ThreadLocalRandom.current().nextInt(choices.size() - 1));
        return candidate.equals(previous) ? choices.get(choices.size() - 1) : candidate;
    }

    public boolean isValidGuess(String guess) {
        return roomWords().valid().contains(guess.toUpperCase(Locale.ROOT));
    }

    public List<String> getDefinition(String word) {
        try {
            HttpClient client = HttpClient.newHttpClient();
            HttpRequest request = HttpRequest.newBuilder()
                .timeout(Duration.ofSeconds(4))
                .uri(URI.create(DICTIONARY_API + word.toLowerCase() + DICTIONARY_API_KEY))
                .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            JsonNode root = objectMapper.readTree(response.body());
            List<String> definitions = new ArrayList<>();

            if (!root.isArray() || root.isEmpty()) {
                definitions.add("No definition found");
                return definitions;
            }

            JsonNode first = root.get(0);
            JsonNode shortDef = first.get("shortdef");
            if (shortDef != null && shortDef.isArray()) {
                shortDef.forEach(node -> definitions.add(node.asText()));
            }

            if (definitions.isEmpty()) {
                definitions.add("No definition found for this word.");
            }

            return definitions;
        } catch (Exception exception) {
            return List.of("Definition unavailable");
        }
    }
}
