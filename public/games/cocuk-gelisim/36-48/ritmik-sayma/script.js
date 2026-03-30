// Game State
let state = {
    isInGame: false,
    step: 1,
    startNum: 1,
    endNum: 4,
    sequence: [],
    filledCount: 0,
    placedItems: {},
    lastSequenceId: null 
};

// DOM Elements
const menuScreen = document.getElementById('main-menu');
const gameScreen = document.getElementById('game-screen');
const activeGameplayArea = document.getElementById('active-gameplay-area');
const dropZonesContainer = document.getElementById('drop-zones');
const numberBank = document.getElementById('number-bank');
const instructionText = document.getElementById('instruction-text');
const successModal = document.getElementById('success-modal');

// Buttons
document.getElementById('home-btn').addEventListener('click', goHome);
document.getElementById('next-level-btn').addEventListener('click', nextLevel);
document.getElementById('replay-btn').addEventListener('click', replayCurrentLevel);
document.getElementById('replay-voice-btn').addEventListener('click', playInstructionSound);

// --- Audio Player System ---

let currentAudio = null;

const instructionAssets = {
    1: 'assets/birliRitmik.mp3',
    2: 'assets/ikiliRitmik.mp3',
    3: 'assets/ucerRitmik.mp3',
    4: 'assets/dörderRitmik.mp3' 
};

function playInstructionSound() {
    const soundFile = instructionAssets[state.step];
    if (soundFile) playAudio(soundFile);
}

function playSuccessSound() {
    const randomNum = Math.floor(Math.random() * 3) + 1;
    playAudio(`assets/tebrik${randomNum}.mp3`);
}

function playAudio(path) {
    stopAudio();
    currentAudio = new Audio(path);
    currentAudio.play().catch(e => console.warn("Audio blocked:", e));
}

function stopAudio() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
    }
}

// --- Initialization ---

function initGame() {
    // 1. Load State Immediately
    const savedState = localStorage.getItem('rhythmicGameState');
    
    if (savedState) {
        try {
            state = JSON.parse(savedState);
        } catch (e) {
            console.error("Save file corrupted, resetting");
            clearState();
        }
    }

    // 2. Decide which screen to show IMMEDIATELY to prevent flash
    if (state.isInGame && state.sequence.length > 0) {
        // Restore Game Mode
        setupBoard(true); 
    } else {
        // Show Menu
        goHome();
    }
}

// Run initialization immediately
initGame();

function saveState() {
    localStorage.setItem('rhythmicGameState', JSON.stringify(state));
}

function clearState() {
    state.isInGame = false;
    state.placedItems = {};
    state.filledCount = 0;
    state.sequence = []; 
    saveState();
}

// --- Game Logic ---

function selectGameMode(stepValue) {
    state.step = stepValue;
    state.lastSequenceId = null;
    state.isInGame = true;
    startNewLevel();
}

function startNewLevel() {
    const validScenarios = [];
    const minStart = 1;
    const maxVal = 10;
    
    // Calculate scenarios
    for (let start = minStart; start <= maxVal; start++) {
        for (let length = 3; length <= 5; length++) {
            let lastNum = start + ((length - 1) * state.step);
            if (lastNum <= maxVal) {
                validScenarios.push({
                    start: start,
                    length: length,
                    id: `${start}-${lastNum}`
                });
            }
        }
    }

    let playableScenarios = validScenarios.filter(s => s.id !== state.lastSequenceId);
    if (playableScenarios.length === 0) playableScenarios = validScenarios;

    const choice = playableScenarios[Math.floor(Math.random() * playableScenarios.length)];

    state.startNum = choice.start;
    state.lastSequenceId = choice.id;
    state.sequence = [];

    for(let i = 0; i < choice.length; i++) {
        state.sequence.push(state.startNum + (i * state.step));
    }
    
    state.endNum = state.sequence[state.sequence.length - 1];
    state.filledCount = 0;
    state.placedItems = {};
    
    saveState();
    setupBoard(false);
}

function restoreGame() {
    initGame();
}

function replayCurrentLevel() {
    state.filledCount = 0;
    state.placedItems = {}; 
    saveState();
    setupBoard(true); 
}

function nextLevel() {
    startNewLevel();
}

function goHome() {
    stopAudio();
    clearState();
    
    // Force UI update
    gameScreen.classList.remove('active');
    menuScreen.classList.add('active');
    successModal.classList.add('hidden');
}

// --- Rendering ---

function setupBoard(isRestoring = false) {
    // 1. Force Screen Switch (Fix for the issue you reported)
    menuScreen.classList.remove('active');
    gameScreen.classList.add('active');
    successModal.classList.add('hidden');
    activeGameplayArea.classList.remove('obscured');

    // 2. UI Cleanup
    dropZonesContainer.innerHTML = '';
    numberBank.innerHTML = '';

    // 3. Create Drop Zones
    state.sequence.forEach((num, index) => {
        const zone = document.createElement('div');
        zone.classList.add('drop-zone');
        zone.dataset.expected = num;
        zone.dataset.index = index;

        if (isRestoring && state.placedItems[index]) {
            zone.classList.add('filled');
            zone.innerText = num;
            zone.style.color = 'var(--primary-green)';
            zone.style.borderStyle = 'solid';
        }
        dropZonesContainer.appendChild(zone);
    });

    // 4. Create Number Bank
    const placedValues = Object.values(state.placedItems);
    const numbersToCreate = state.sequence.filter(n => !placedValues.includes(n));
    const shuffledNumbers = numbersToCreate.sort(() => Math.random() - 0.5);

    shuffledNumbers.forEach(num => {
        const numEl = createDraggable(num);
        numberBank.appendChild(numEl);
    });

    // 5. Update Text
    let stepText = (state.step === 1) ? "birer" : (state.step === 2) ? "ikişer" : "üçer";
    instructionText.innerText = `${state.startNum} - ${state.endNum} (${stepText})`;

    // 6. Play Audio
    if (!isRestoring) {
        setTimeout(() => playInstructionSound(), 600);
    }
}

function createDraggable(num) {
    const numEl = document.createElement('div');
    numEl.classList.add('draggable-number');
    numEl.textContent = num;
    numEl.dataset.value = num;
    addDragLogic(numEl);
    return numEl;
}

// --- Drag & Drop Logic ---

let draggedItem = null, initialX = 0, initialY = 0;

function addDragLogic(element) {
    element.addEventListener('pointerdown', handleDragStart);
}

function handleDragStart(e) {
    e.preventDefault();
    draggedItem = e.target;
    const rect = draggedItem.getBoundingClientRect();
    
    draggedItem.style.position = 'fixed';
    draggedItem.style.width = rect.width + 'px';
    draggedItem.style.height = rect.height + 'px';
    draggedItem.style.left = rect.left + 'px';
    draggedItem.style.top = rect.top + 'px';
    draggedItem.style.zIndex = 1000;
    
    initialX = e.clientX - rect.left;
    initialY = e.clientY - rect.top;
    
    document.addEventListener('pointermove', handleDragMove);
    document.addEventListener('pointerup', handleDragEnd);
}

function handleDragMove(e) {
    if (!draggedItem) return;
    e.preventDefault();
    draggedItem.style.left = (e.clientX - initialX) + 'px';
    draggedItem.style.top = (e.clientY - initialY) + 'px';
}

function handleDragEnd(e) {
    if (!draggedItem) return;
    
    draggedItem.style.visibility = 'hidden';
    const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
    draggedItem.style.visibility = 'visible';

    const dropZone = elemBelow ? elemBelow.closest('.drop-zone') : null;
    
    if (dropZone && !dropZone.classList.contains('filled')) {
        const expectedVal = parseInt(dropZone.dataset.expected);
        const draggedVal = parseInt(draggedItem.dataset.value);
        
        if (draggedVal === expectedVal) {
            placeItemInZone(dropZone, draggedItem);
        } else {
            returnToBank();
        }
    } else {
        returnToBank();
    }
    
    document.removeEventListener('pointermove', handleDragMove);
    document.removeEventListener('pointerup', handleDragEnd);
    draggedItem = null;
}

function placeItemInZone(zone, item) {
    item.style.position = 'static';
    item.style.width = '100%';
    item.style.height = '100%';
    item.classList.add('correct');
    
    const newClone = item.cloneNode(true);
    zone.appendChild(newClone);
    item.remove();
    
    zone.classList.add('filled');
    
    state.filledCount++;
    state.placedItems[zone.dataset.index] = parseInt(newClone.dataset.value);
    saveState();
    
    checkWin();
}

function returnToBank() {
    draggedItem.style.position = 'static';
    draggedItem.style.zIndex = 100;
    if(!numberBank.contains(draggedItem)) {
        numberBank.appendChild(draggedItem);
    }
}

function checkWin() {
    if (state.filledCount === state.sequence.length) {
        state.isInGame = false;
        saveState();
        
        setTimeout(() => {
            activeGameplayArea.classList.add('obscured');
            successModal.classList.remove('hidden');
            playSuccessSound();
        }, 500);
    }
}