import { appendGuess } from "./appendGuess_singleplayer.ts";
import { arrayOfDivRows } from "../helper_functions/arrayOfDivRows.ts";
import { checkIfWordInWordList } from "../../checks/checkIfWordInWordList.ts";
import { fireOffConfetti } from "../../game_over_related/fireOffConfetti.ts";
import { RowGameState } from "../../gamestate/RowGameState.ts";
import { showFailureModal } from "../../game_over_related/showFailureModal.ts";
import { GameOver } from "../../game_over_related/GameOver.ts";
import { CheckCompletionStatus } from "../../checks/CheckCompletionStatus.ts";
import { GuessStarted } from "./GuessStarted.ts";

const gameOver = GameOver.getInstance();
const rowGameState = RowGameState.getInstance();
const checkCompletionStatus = CheckCompletionStatus.getInstance();
const guessStarted = GuessStarted.getInstance();
const rows = arrayOfDivRows();
let round = new AbortController();
let row = 0;
let guess = "";
let gameComplete = false;

export async function typeOutGuess(
    userInput: string | null,
    gameState: { reset: boolean },
    wordOfTheDay: string,
    wordOfTheDayLetters: string[]
): Promise<void> {
    if (gameState.reset) {
        // A new puzzle may start while the previous row is still flipping.
        round.abort();
        round = new AbortController();
        row = 0;
        guess = "";
        gameComplete = false;
        rowGameState.startFromZero();
        guessStarted.setGuessStartedFalse();
        gameOver.setGameOverFalse();
    }
    if (!userInput || gameComplete || guessStarted.getGuessStarted()) return;

    const tiles = rows[row];
    if (userInput === "BACKSPACE") {
        if (!guess.length) return;
        guess = guess.slice(0, -1);
        tiles[guess.length].textContent = "";
        rowGameState.decRowLetterCount();
        return;
    }
    if (userInput !== "ENTER") {
        if (guess.length === tiles.length) return;
        tiles[guess.length].textContent = userInput;
        guess += userInput;
        rowGameState.incRowLetterCount();
        return;
    }

    if (guess.length !== tiles.length) return;
    if (!checkIfWordInWordList(guess)) {
        tiles.forEach(tile => tile.classList.add("animate-wiggle"));
        await new Promise(resolve => setTimeout(resolve, 750));
        tiles.forEach(tile => tile.classList.remove("animate-wiggle"));
        return;
    }

    const { signal } = round;
    guessStarted.setGuessStartedTrue();
    await appendGuess(tiles, guess, wordOfTheDayLetters, signal);
    if (signal.aborted) return;
    guessStarted.setGuessStartedFalse();

    const solved = guess === wordOfTheDay;
    row++;
    guess = "";
    rowGameState.startFromZero();
    if (solved || row === rows.length) {
        gameComplete = true;
        checkCompletionStatus.setCompletedGame();
        if (solved) {
            fireOffConfetti();
        } else {
            gameOver.setGameOverTrue();
            showFailureModal(wordOfTheDay);
        }
    }
}
