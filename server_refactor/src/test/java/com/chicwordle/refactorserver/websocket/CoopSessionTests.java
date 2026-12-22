package com.chicwordle.refactorserver.websocket;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import com.chicwordle.refactorserver.domain.BoardCell;
import com.chicwordle.refactorserver.domain.CreateRoomRequest;
import com.chicwordle.refactorserver.domain.JoinRoomRequest;
import com.chicwordle.refactorserver.domain.JoinedRoom;
import com.chicwordle.refactorserver.domain.RoomSnapshot;
import com.chicwordle.refactorserver.service.RoomService;
import com.chicwordle.refactorserver.service.WordService;
import com.chicwordle.refactorserver.store.RoomStore;
import com.fasterxml.jackson.databind.ObjectMapper;

class CoopSessionTests {
    private final RoomStore store = new RoomStore();
    private final WordService words = mock(WordService.class);
    private final RoomService service = new RoomService(store, words);
    private final RoomGameWebSocketHandler handler = new RoomGameWebSocketHandler(new ObjectMapper(), store, service);
    private JoinedRoom<RoomSnapshot> host;
    private String roomId;

    @BeforeEach
    void setUp() {
        when(words.getRandomRoomWord()).thenReturn("crane");
        host = service.createRoom(new CreateRoomRequest("Test", "Ava"));
        roomId = host.snapshot().roomId();
    }

    private TestSocket game(JoinedRoom<RoomSnapshot> member) throws IOException {
        return new TestSocket(handler, "/ws/game", roomId, member.resumeToken());
    }

    private void submit(TestSocket socket, String guess) throws IOException {
        when(words.isValidGuess(guess.toLowerCase(Locale.ROOT))).thenReturn(true);
        for (String letter : guess.split("")) {
            socket.send(Map.of("type", "append", "letter", letter));
        }
        socket.send(Map.of("type", "submit"));
    }

    @Test
    void repeatedLettersUseOnlyAvailableCopiesAndKeepTheBestKeyboardClue() throws IOException {
        var player = game(host);
        submit(player, "AWAKE"); // The only A in CRANE is already green in position three.
        var first = service.getRoomSnapshot(roomId);
        assertThat(first.board().rows().get(0).cells()).extracting(BoardCell::status)
            .containsExactly("miss", "miss", "correct", "miss", "correct");
        assertThat(first.players().get(0).gameScore()).isEqualTo(4);

        submit(player, "ABOUT");
        submit(player, "KAYAK");
        var board = service.getRoomSnapshot(roomId).board();
        assertThat(board.rows().get(1).cells().get(0).status()).isEqualTo("present");
        assertThat(board.rows().get(2).cells()).extracting(BoardCell::status)
            .containsExactly("miss", "present", "miss", "miss", "miss");
        assertThat(board.keyboard()).containsEntry("A", "correct");
    }

    @Test
    void allSocketsCanDisappearWithoutLosingTurnDraftScoresOrVote() throws IOException {
        var a = game(host);
        var guest = service.joinRoom(roomId, new JoinRoomRequest("Bea"));
        var b = game(guest);
        submit(a, "CRATE");
        b.send(Map.of("type", "append", "letter", "C"));
        a.send(Map.of("type", "resetVote", "confirmed", true));
        var before = service.getRoomSnapshot(roomId);
        assertThat(before.board().activeRowIndex()).isOne();
        assertThat(before.players().get(0).gameScore()).isPositive();
        b.disconnect();
        a.disconnect();
        assertThat(service.getRoomSnapshot(roomId).players()).noneMatch(player -> player.connected());

        game(host);
        var restored = game(guest);
        assertThat(service.getRoomSnapshot(roomId)).isEqualTo(before);
        assertThat(restored.last().at("/snapshot/currentTurn/playerId").asText()).isEqualTo(guest.playerId());
        assertThat(restored.last().at("/snapshot/board/rows/1/cells/0/letter").asText()).isEqualTo("C");
        assertThat(restored.last().toString()).doesNotContain(host.resumeToken(), guest.resumeToken());
    }

    @Test
    void friendsWithTheSameNameCanReclaimOnlyTheirOwnSeatEvenInAFullRoom() throws IOException {
        var first = game(host);
        var guest = service.joinRoom(roomId, new JoinRoomRequest("Ava"));
        var second = game(guest);
        assertThat(host.playerId()).isNotEqualTo(guest.playerId());
        assertThat(host.resumeToken()).isNotEqualTo(guest.resumeToken());
        second.send(Map.of("type", "renameUser", "username", "AVA"));
        first.send(Map.of("type", "append", "letter", "C"));
        first.disconnect();
        for (int i = 0; i < 4; i++) {
            service.joinRoom(roomId, new JoinRoomRequest("Friend " + i));
        }
        assertThatThrownBy(() -> service.joinRoom(roomId, new JoinRoomRequest("Ava")))
            .isInstanceOf(ResponseStatusException.class).hasMessageContaining("Room is full");

        var resumed = game(host);
        resumed.send(Map.of("type", "append", "letter", "R"));
        var snapshot = service.getRoomSnapshot(roomId);
        assertThat(snapshot.players()).hasSize(6);
        assertThat(snapshot.players().get(1).username()).isEqualTo("AVA");
        assertThat(snapshot.currentTurn().playerId()).isEqualTo(host.playerId());
        assertThat(snapshot.board().rows().get(0).cells().get(1).letter()).isEqualTo("R");
        second.send(Map.of("type", "leave"));
        assertThat(game(guest).closeStatus.getCode()).isEqualTo(4401);
        assertThat(service.getRoomSnapshot(roomId).currentTurn()).isEqualTo(snapshot.currentTurn());
    }

    @Test
    void lateCloseCannotDisconnectReplacementAndOnlyExplicitLeaveRevokesSeat() throws IOException {
        var first = game(host);
        var second = game(host);
        first.disconnect();
        assertThat(service.getRoomSnapshot(roomId).currentTurn().connected()).isTrue();
        second.send(Map.of("type", "ping"));
        assertThat(second.last().path("type").asText()).isEqualTo("pong");
        second.send(Map.of("type", "leave"));
        assertThat(second.closeStatus.getCode()).isEqualTo(4400);
        assertThat(store.find(roomId)).isNull();
        assertThat(store.findByNormalizedName("test")).isNull();
        assertThat(game(host).closeStatus.getCode()).isEqualTo(4401);
    }

    @Test
    void takeoverRequiresAnAwayPlayerAndPreservesTheRow() throws IOException {
        var a = game(host);
        var guest = service.joinRoom(roomId, new JoinRoomRequest("Bea"));
        var b = game(guest);
        b.send(Map.of("type", "takeTurn"));
        assertThat(b.last().path("type").asText()).isEqualTo("error");
        a.send(Map.of("type", "append", "letter", "C"));
        a.disconnect();
        b.send(Map.of("type", "takeTurn"));
        var state = service.getRoomSnapshot(roomId);
        assertThat(state.currentTurn().playerId()).isEqualTo(guest.playerId());
        assertThat(state.board().activeRowIndex()).isZero();
        assertThat(state.board().rows().get(0).cells().get(0).letter()).isEqualTo("C");
        game(host);
        assertThat(service.getRoomSnapshot(roomId).currentTurn().playerId()).isEqualTo(guest.playerId());
    }

    @Test
    void roomLimitAppliesOnlyToDormantRooms() throws IOException {
        var socket = game(host);
        for (int i = 0; i <= 1024; i++) {
            service.createRoom(new CreateRoomRequest("Dormant " + i, "Bea"));
        }
        assertThat(store.findByNormalizedName("dormant 0")).isNull();
        assertThat(store.findByNormalizedName("dormant 1")).isNotNull();
        socket.disconnect();
        assertThat(store.findByNormalizedName("dormant 1")).isNull();
        assertThat(game(host).last().at("/snapshot/roomId").asText()).isEqualTo(roomId);
    }

    @Test
    void chatUsesMembershipAndDoesNotAffectGameplayPresence() throws IOException {
        var game = game(host);
        var guest = service.joinRoom(roomId, new JoinRoomRequest("Bea"));
        var a = new TestSocket(handler, "/ws/chat", roomId, host.resumeToken());
        var b = new TestSocket(handler, "/ws/chat", roomId, guest.resumeToken());
        var fake = new TestSocket(handler, "/ws/game", roomId, host.playerId());
        assertThat(fake.closeStatus.getCode()).isEqualTo(4401);
        a.send(Map.of("type", "chat", "username", "Bea", "message", "Hi"));
        assertThat(b.last().path("username").asText()).isEqualTo("Ava");
        assertThat(b.last().path("message").asText()).isEqualTo("Hi");
        a.disconnect();
        assertThat(service.getRoomSnapshot(roomId).currentTurn().connected()).isTrue();
        game.send(Map.of("type", "leave"));
        assertThat(b.last().path("type").asText()).isEqualTo("leave");
        assertThat(game(host).closeStatus.getCode()).isEqualTo(4401);
        assertThat(service.getRoomSnapshot(roomId).players()).hasSize(1);
    }
}
