package com.chicwordle.refactorserver.websocket;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.JoinedRoom;
import com.chicwordle.refactorserver.domain.VersusRoomSnapshot;
import com.chicwordle.refactorserver.service.VersusRoomService;
import com.chicwordle.refactorserver.service.WordService;
import com.chicwordle.refactorserver.store.VersusRoomStore;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

class VersusSessionTests {
    private final ObjectMapper mapper = new ObjectMapper();
    private final Clock clock = mock(Clock.class);
    private final TaskScheduler scheduler = mock(TaskScheduler.class);
    private final List<Runnable> countdowns = new ArrayList<>();
    private final VersusRoomStore rooms = new VersusRoomStore();
    private final WordService words = mock(WordService.class);
    private final VersusRoomService service = new VersusRoomService(rooms, words, clock);
    private final VersusWebSocketHandler handler = new VersusWebSocketHandler(mapper, rooms, service, scheduler);
    private long now = 1_000_000;
    private String code;
    private JoinedRoom<VersusRoomSnapshot> host;
    private JoinedRoom<VersusRoomSnapshot> guest;
    private TestSocket a;
    private TestSocket b;

    @BeforeEach
    void openLobby() throws IOException {
        when(clock.millis()).thenAnswer(ignored -> now);
        when(scheduler.schedule(any(Runnable.class), any(Instant.class))).thenAnswer(call -> {
            countdowns.add(call.getArgument(0));
            return null;
        });
        when(words.getRandomRoomWord()).thenReturn("crane");
        when(words.getNextRoomWord("CRANE")).thenReturn("APPLE");
        when(words.isValidGuess(anyString())).thenReturn(true);
        when(words.isValidGuess("XXXXX")).thenReturn(false);
        host = service.createRoom("Ava");
        code = host.snapshot().roomId();
        a = game(host);
    }

    private TestSocket game(JoinedRoom<VersusRoomSnapshot> member) throws IOException {
        return new TestSocket(handler, "/ws/versus", code, member.resumeToken());
    }

    private void join() throws IOException {
        guest = service.joinRoom(code.toLowerCase(), "Bea");
        b = game(guest);
    }

    private void ready(TestSocket client, boolean ready) throws IOException {
        client.send(Map.of("type", "ready", "ready", ready, "roundNumber", 1));
    }

    private void start() throws IOException {
        join();
        ready(a, true);
        ready(b, true);
        now += 5_000;
        countdowns.get(0).run();
        assertStatus("ROUND_ACTIVE");
    }

    private void assertStatus(String status) {
        assertThat(a.last().at("/snapshot/status").asText()).isEqualTo(status);
        assertThat(b.last().at("/snapshot/status").asText()).isEqualTo(status);
    }

    private void guess(TestSocket client, int attempt, String guess) throws IOException {
        client.send(Map.of("type", "guess", "roundNumber", 1, "attempt", attempt, "guess", guess));
    }

    @Test
    void twoConnectedPlayersMustReadyAndAStaleCountdownCannotStartTheGame() throws IOException {
        ready(a, true);
        assertThat(countdowns).isEmpty();
        assertThatThrownBy(() -> service.joinRoom(code, "ava")).isInstanceOf(ResponseStatusException.class);
        join();
        assertThat(b.last().at("/snapshot/players/0/ready").asBoolean()).isTrue();
        assertThatThrownBy(() -> service.joinRoom(code, "Third")).isInstanceOf(ResponseStatusException.class);
        ready(b, true);
        assertStatus("COUNTDOWN");
        assertThat(a.last().at("/snapshot/startsAt").asLong()).isEqualTo(now + 5_000);
        guess(b, 1, "crane");
        assertThat(b.last().path("type").asText()).isEqualTo("error");
        ready(b, false);
        assertStatus("LOBBY");
        now += 1_000;
        ready(b, true);
        now += 4_000;
        countdowns.get(0).run();
        assertStatus("COUNTDOWN");
        b.disconnect();
        assertThat(a.last().at("/snapshot/status").asText()).isEqualTo("LOBBY");
        now += 1_000;
        countdowns.get(1).run();
        b = game(guest);
        assertStatus("COUNTDOWN");
        now += 5_000;
        countdowns.get(2).run();
        assertStatus("ROUND_ACTIVE");
        assertThat(a.last().at("/snapshot/rows")).isEmpty();
        ready(a, false);
        assertThat(a.last().path("type").asText()).isEqualTo("error");
    }

    @Test
    void serverValidatesGuessOrderAndSendsOnlyTheRecipientsBoard() throws IOException {
        start();
        guess(a, 1, "xxxxx");
        assertThat(a.last().path("message").asText()).contains("not in list");
        guess(a, 1, "too");
        assertThat(a.last().path("type").asText()).isEqualTo("error");
        guess(a, 1, "crate");
        assertThat(a.last().at("/snapshot/rows")).hasSize(1);
        assertThat(b.last().at("/snapshot/rows")).isEmpty();
        assertThat(b.last().at("/snapshot/players/0/guesses").asInt()).isOne();
        assertThat(b.last().toString()).doesNotContain("letter", "CRANE", host.resumeToken());
        guess(a, 1, "crate");
        assertThat(a.last().path("type").asText()).isEqualTo("error");
        guess(a, 2, "crane");
        assertStatus("ROUND_ACTIVE");
        assertThat(b.last().at("/snapshot/results").isNull()).isTrue();
        assertThat(b.last().toString()).doesNotContain("CRANE", "letter");
        guess(a, 3, "crane");
        assertThat(a.last().path("type").asText()).isEqualTo("error");
        b.send(Map.of("type", "finish", "playerId", host.playerId(), "points", 5_000));
        assertThat(b.last().path("type").asText()).isEqualTo("error");
        assertThat(service.snapshot(code, null).rows()).isEmpty();
        assertThat(service.snapshot(code, null).results()).isNull();
        assertThat(new TestSocket(handler, "/ws/versus", code, host.playerId()).closeStatus.getCode()).isEqualTo(4401);
    }

    @Test
    void scoresBothFinishTimesAndUnusedGuessesThenKeepsResultsUntilBothRematch() throws IOException {
        start();
        now += 10_000;
        guess(a, 1, "crate");
        now += 25_000;
        guess(a, 2, "crane");
        assertStatus("ROUND_ACTIVE");
        now += 20_000;
        guess(b, 1, "crane");
        assertStatus("ROUND_COMPLETE");
        JsonNode results = a.last().at("/snapshot/results");
        assertThat(b.last().at("/snapshot/results")).isEqualTo(results);
        assertThat(results.path("word").asText()).isEqualTo("CRANE");
        assertThat(results.path("winnerPlayerId").asText()).isEqualTo(guest.playerId());
        assertThat(results.at("/scores/0/points").asInt()).isEqualTo(945);
        assertThat(results.at("/scores/1/points").asInt()).isEqualTo(925);
        assertThat(results.at("/scores/1/elapsedMillis").asLong()).isEqualTo(35_000);
        assertThat(results.at("/scores/1/correctLetters").asInt()).isEqualTo(5);
        assertThat(results.at("/scores/1/guesses").asInt()).isEqualTo(2);
        assertThat(results.at("/scores/1/rows")).hasSize(2);
        assertThat(service.snapshot(code, null).results()).isNull();
        ready(b, true);
        assertStatus("ROUND_COMPLETE");
        assertThat(a.last().at("/snapshot/results")).isEqualTo(results);
        ready(a, true);
        assertStatus("COUNTDOWN");
        now += 5_000;
        countdowns.get(1).run();
        assertStatus("ROUND_ACTIVE");
        assertThat(b.last().at("/snapshot/results").isNull()).isTrue();
        assertThat(b.last().at("/snapshot/players/1/totalWins").asInt()).isOne();
        assertThat(b.last().at("/snapshot/roundNumber").asInt()).isEqualTo(2);
        assertThat(b.last().at("/snapshot/rows")).isEmpty();
        guess(b, 1, "apple");
        assertThat(b.last().path("type").asText()).isEqualTo("error");
        b.send(Map.of("type", "guess", "attempt", 1, "roundNumber", 2, "guess", "alley"));
        assertThat(b.last().at("/snapshot/rows/0/cells").findValuesAsText("status"))
            .containsExactly("correct", "present", "miss", "present", "miss");
    }

    @Test
    void sixMissesEndTheBoardRepeatedGreensCountOnceAndATieIsShared() throws IOException {
        start();
        now += 150_000;
        for (int row = 1; row <= 6; row++) {
            guess(a, row, "crate");
            guess(b, row, "crate");
        }
        assertStatus("ROUND_COMPLETE");
        var result = a.last().at("/snapshot/results");
        assertThat(result.path("winnerPlayerId").isNull()).isTrue();
        assertThat(result.at("/scores/0/outcome").asText()).isEqualTo("OUT_OF_GUESSES");
        assertThat(result.at("/scores/0/correctLetters").asInt()).isEqualTo(4);
        assertThat(result.at("/scores/0/points").asInt()).isEqualTo(400);
        assertThat(b.last().at("/snapshot/results")).isEqualTo(result);
        guess(a, 7, "crane");
        assertThat(a.last().path("type").asText()).isEqualTo("error");
    }

    @Test
    void aSolveBeatsTheFastestPossibleMissAndEqualPointsFavorFewerGuesses() throws IOException {
        start();
        for (int row = 1; row <= 6; row++) {
            guess(b, row, "crate");
        }
        now += 200_000;
        for (int row = 1; row < 6; row++) {
            guess(a, row, "crate");
        }
        guess(a, 6, "crane");
        assertThat(a.last().at("/snapshot/results/winnerPlayerId").asText()).isEqualTo(host.playerId());
        ready(a, true);
        ready(b, true);
        now += 5_000;
        countdowns.get(1).run();
        a.send(Map.of("type", "guess", "attempt", 1, "roundNumber", 2, "guess", "crate"));
        a.send(Map.of("type", "guess", "attempt", 2, "roundNumber", 2, "guess", "apple"));
        now += 40_000;
        b.send(Map.of("type", "guess", "attempt", 1, "roundNumber", 2, "guess", "apple"));
        var result = b.last().at("/snapshot/results");
        assertThat(result.at("/scores/0/points")).isEqualTo(result.at("/scores/1/points"));
        assertThat(result.path("winnerPlayerId").asText()).isEqualTo(guest.playerId());
    }

    @Test
    void disconnectedPlayersRecoverTheirOwnRowsAndTheOriginalClock() throws IOException {
        start();
        guess(b, 1, "crate");
        a.disconnect();
        b.disconnect();
        now += 200_000;
        a = game(host);
        b = game(guest);
        assertStatus("ROUND_ACTIVE");
        assertThat(b.last().at("/snapshot/rows")).hasSize(1);
        assertThat(a.last().at("/snapshot/rows")).isEmpty();
        guess(b, 2, "crane");
        now += 3_000;
        guess(a, 1, "crate");
        guess(a, 2, "crane");
        assertStatus("ROUND_COMPLETE");
        JsonNode result = b.last().at("/snapshot/results");
        assertThat(result.at("/scores/0/elapsedMillis").asLong()).isEqualTo(200_000);
        assertThat(result.path("winnerPlayerId").asText()).isEqualTo(guest.playerId());
        a.disconnect();
        assertThat(game(host).last().at("/snapshot/results")).isEqualTo(result);
    }

    @Test
    void leavingIsAForfeitAndNewOpponentDoesNotReceivePastBoards() throws IOException {
        start();
        guess(a, 1, "crate");
        b.send(Map.of("type", "leave"));
        assertThat(b.closeStatus.getCode()).isEqualTo(4400);
        assertThat(a.last().at("/snapshot/results/winnerPlayerId").asText()).isEqualTo(host.playerId());
        assertThat(a.last().at("/snapshot/results/scores/1/outcome").asText()).isEqualTo("FORFEIT");
        var replacement = service.joinRoom(code, "Bea");
        assertThat(replacement.snapshot().results()).isNull();
        b = game(replacement);
        assertStatus("LOBBY");
        assertThat(a.last().at("/snapshot/rows")).isEmpty();
        assertThat(game(guest).closeStatus.getCode()).isEqualTo(4401);
    }
}
