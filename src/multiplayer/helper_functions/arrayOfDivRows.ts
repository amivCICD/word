
export function arrayOfDivRows(): HTMLElement[][] {
    const rows = document.querySelectorAll<HTMLElement>('.word-row');
    const arrayOfRows = Array.from(rows);

    const arrayOfRowArrays: HTMLElement[][] = [];
    for (let i = 0; i < arrayOfRows.length; i+=5) {
        const element = arrayOfRows.slice(i, i+5);
        arrayOfRowArrays.push(element);
    }
    return arrayOfRowArrays;
}
