export function showFailureModal(wordOfTheDay: string, canRestart = true) {
    const failureModal = document.getElementById('failureModal') as HTMLDialogElement | null;
    if (failureModal) { failureModal.showModal(); }
    const wordOfTheDayElement = document.getElementById('wordOfTheDay');
    if (wordOfTheDayElement) { wordOfTheDayElement.textContent = wordOfTheDay; }

    document.getElementById("failureModalBtn")?.classList.toggle("hidden", !canRestart);
}
