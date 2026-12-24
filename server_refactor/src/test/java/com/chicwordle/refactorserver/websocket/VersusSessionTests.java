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

    private void group(int size) throws IOException {
        a.send(Map.of("type", "leave"));
        host = service.createRoom("Ava", size);
        code = host.snapshot().roomId();
        a = game(host);
        join();
    }

    private void removeSeat(TestSocket actor, int size, String targetId) throws IOException {
        var message = mapper.createObjectNode().put("type", "removeSeat")
            .put("roundNumber", 1).put("playerCount", size).put("status", service.snapshot(code, null).status().name());
        if (targetId != null) message.put("targetPlayerId", targetId);
        actor.send(message);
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
    void onlyHostCanCloseAnOpenSeatAndReadyPlayersStartWithoutVotingAgain() throws IOException {
        assertThatThrownBy(() -> service.createRoom("Ava", 1)).isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.createRoom("Ava", 7)).isInstanceOf(ResponseStatusException.class);
        group(4);
        assertThat(guest.snapshot().hostPlayerId()).isEqualTo(host.playerId());
        ready(a, true);
        ready(b, true);
        assertThat(countdowns).isEmpty();
        removeSeat(b, 4, null);
        assertThat(b.last().path("message").asText()).contains("host");
        removeSeat(a, 4, host.playerId());
        assertThat(a.last().path("type").asText()).isEqualTo("error");
        removeSeat(a, 4, null);
        assertThat(b.last().at("/snapshot/playerCount").asInt()).isEqualTo(3);
        removeSeat(a, 4, null); // delayed duplicate
        assertThat(countdowns).isEmpty();
        removeSeat(a, 3, null);
        assertStatus("COUNTDOWN");
        assertThat(countdowns).hasSize(1);
        ready(b, false);
        removeSeat(a, 2, null);
        assertThat(a.last().path("type").asText()).isEqualTo("error");
        assertThat(service.snapshot(code, null).playerCount()).isEqualTo(2);
    }

    @Test
    void aRemovedSeatLosesEverySocketAndTokenAndTheHostRoleSurvivesARefresh() throws IOException {
        group(3);
        var other = service.joinRoom(code, "Cal");
        var c = game(other);
        var second = game(other);
        var chat = new TestSocket(handler, "/ws/versus/chat", code, other.resumeToken());
        var remainingChat = new TestSocket(handler, "/ws/versus/chat", code, guest.resumeToken());
        a.disconnect();
        a = game(host);
        assertThat(a.last().at("/snapshot/hostPlayerId").asText()).isEqualTo(host.playerId());
        removeSeat(b, 3, other.playerId());
        assertThat(c.closeStatus).isNull();
        ready(a, true);
        ready(b, true);
        removeSeat(a, 3, other.playerId());
        assertStatus("COUNTDOWN");
        assertThat(b.last().at("/snapshot/players")).hasSize(2);
        for (var socket : List.of(c, second, chat)) assertThat(socket.closeStatus.getCode()).isEqualTo(4403);
        assertThat(game(other).closeStatus.getCode()).isEqualTo(4401);
        assertThat(remainingChat.last().path("username").asText()).isEqualTo("Cal");
        assertThat(remainingChat.last().path("message").asText()).contains("removed");
        a.send(Map.of("type", "leave"));
        assertThat(b.last().at("/snapshot/hostPlayerId").asText()).isEqualTo(guest.playerId());
        assertThat(b.last().at("/snapshot/status").asText()).isEqualTo("LOBBY");
    }

    @Test
    void leavingHostHandsOffToAConnectedPlayerWhoCanFinishTheMatch() throws IOException {
        group(3);
        var third = service.joinRoom(code, "Cal");
        var c = game(third);
        for (var client : List.of(a, b, c)) ready(client, true);
        now += 5_000;
        countdowns.get(0).run();
        b.disconnect();
        a.send(Map.of("type", "leave"));
        assertThat(c.last().at("/snapshot/status").asText()).isEqualTo("ROUND_ACTIVE");
        assertThat(c.last().at("/snapshot/hostPlayerId").asText()).isEqualTo(third.playerId());
        c.send(Map.of("type", "removeSeat", "roundNumber", 1, "playerCount", 2,
            "status", "LOBBY", "targetPlayerId", guest.playerId()));
        assertThat(c.last().path("type").asText()).isEqualTo("error");
        removeSeat(c, 2, guest.playerId());
        var result = c.last().at("/snapshot/results");
        assertThat(result.at("/winnerPlayerId").asText()).isEqualTo(third.playerId());
        assertThat(result.at("/scores/0/outcome").asText()).isEqualTo("WON_BY_FORFEIT");
        assertThat(result.at("/scores")).hasSize(3);
        assertThat(service.snapshot(code, null).results()).isNull();
        assertThat(service.joinRoom(code, "New").snapshot().results()).isNull();
    }

    @Test
    void sixPlayersShareStandingsAndTiedRanksButKeepGuessesPrivate() throws IOException {
        group(6);
        var clients = new ArrayList<>(List.of(a, b));
        for (String name : List.of("Cal", "Dee", "Eli", "Fran")) clients.add(game(service.joinRoom(code, name)));
        assertThatThrownBy(() -> service.joinRoom(code, "Extra")).isInstanceOf(ResponseStatusException.class);
        for (var client : clients) ready(client, true);
        now += 5_000;
        countdowns.get(0).run();
        guess(a, 1, "crane");
        guess(b, 1, "crane");
        for (var client : clients.subList(2, 6)) {
            assertThat(client.last().at("/snapshot/rows")).isEmpty();
            assertThat(client.last().at("/snapshot/results").isNull()).isTrue();
            now += 1_000;
            guess(client, 1, "crane");
        }
        var result = a.last().at("/snapshot/results");
        assertThat(result.path("scores")).hasSize(6);
        assertThat(result.path("winnerPlayerId").isNull()).isTrue();
        for (int i = 0; i < 6; i++) {
            assertThat(clients.get(i).last().at("/snapshot/results")).isEqualTo(result);
            var id = result.path("scores").get(i).path("playerId").asText();
            assertThat(result.path("ranks").path(id).asInt()).isEqualTo(i < 2 ? 1 : i + 1);
        }
    }

    @Test
    void forfeitsDoNotStopOtherPlayersAndRemovingAnAwaySeatUnblocksResults() throws IOException {
        group(4);
        var third = service.joinRoom(code, "Cal");
        var c = game(third);
        var d = game(service.joinRoom(code, "Dee"));
        for (var socket : List.of(a, b, c, d)) ready(socket, true);
        now += 5_000;
        countdowns.get(0).run();
        guess(d, 1, "crate");
        d.send(Map.of("type", "leave"));
        assertStatus("ROUND_ACTIVE");
        assertThat(service.snapshot(code, null).playerCount()).isEqualTo(3);
        assertThatThrownBy(() -> service.joinRoom(code, "New")).isInstanceOf(ResponseStatusException.class);
        c.disconnect();
        now += 1_000;
        guess(b, 1, "crane");
        removeSeat(a, 3, guest.playerId());
        assertThat(a.last().path("type").asText()).isEqualTo("error");
        now += 1_000;
        guess(a, 1, "crane");
        assertStatus("ROUND_ACTIVE");
        removeSeat(a, 3, third.playerId());
        assertStatus("ROUND_COMPLETE");
        var result = a.last().at("/snapshot/results");
        assertThat(result).isEqualTo(b.last().at("/snapshot/results"));
        assertThat(result.at("/winnerPlayerId").asText()).isEqualTo(guest.playerId());
        assertThat(result.path("scores")).hasSize(4);
        for (int i : List.of(2, 3)) {
            assertThat(result.path("scores").get(i).path("outcome").asText()).isEqualTo("FORFEIT");
            assertThat(result.path("scores").get(i).path("points").asInt()).isZero();
        }
        assertThat(game(third).closeStatus.getCode()).isEqualTo(4401);
        ready(a, true);
        ready(b, true);
        now += 5_000;
        countdowns.get(1).run();
        assertStatus("ROUND_ACTIVE");
        b.send(Map.of("type", "leave"));
        assertThat(a.last().at("/snapshot/results/scores")).hasSize(2);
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
