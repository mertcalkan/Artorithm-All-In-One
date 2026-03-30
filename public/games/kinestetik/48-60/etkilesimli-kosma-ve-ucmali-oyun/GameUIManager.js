export class GameUIManager {
    constructor() {
        this.modeTextElement = document.getElementById('mode-text'); // HTML'de bu ID'ye sahip bir element olmalı
        if (!this.modeTextElement) {
            console.error("UI element with id 'mode-text' not found!");
        }
    }

    updateMovementModeDisplay(mode) {
        if (this.modeTextElement) {
            this.modeTextElement.textContent = `Mode: ${mode}`;
        }
    }
}