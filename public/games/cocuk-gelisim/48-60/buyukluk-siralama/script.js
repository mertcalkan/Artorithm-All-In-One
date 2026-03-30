// --- DATA ---
const objectTypes = [
    { name: 'car', emoji: '🚗' },
    { name: 'triangle', emoji: '🔺' },
    { name: 'ball', emoji: '⚽' },
    { name: 'apple', emoji: '🍎' },
    { name: 'flower', emoji: '🌻' },
    { name: 'fish', emoji: '🐟' },
    { name: 'star', emoji: '⭐' }
];

// Audio Paths
const AUDIO_PATHS = {
    desc: 'assets/buyuktenKucuge.mp3',
    asc: 'assets/kucuktenBuyuge.mp3',
    welldone : 'assets/aferin.mp3'
};

let audioPlayer = new Audio();

// --- STATE ---
let currentSortType = 'asc'; 
let currentObject = null;
let isMuted = false;
let placedCount = 0;

// --- ELEMENTS ---
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const popupOverlay = document.getElementById('popup-overlay');
const questionTextEl = document.getElementById('question-text');
const slotsArea = document.getElementById('slots-area');
const poolArea = document.getElementById('pool-area');
const soundBtns = document.querySelectorAll('.sound-btn');
const appContainer = document.getElementById('app-container');

// --- AUDIO FUNCTIONS ---
function playInstruction(type) {
    if (isMuted) return;
    const path = AUDIO_PATHS[type];
    if (path) {
        audioPlayer.src = path;
        audioPlayer.currentTime = 0;
        audioPlayer.play().catch(e => console.log("Audio play blocked:", e));
    }
}

// NEW FUNCTION: Repeat Logic
window.repeatQuestion = function() {
    playInstruction(currentSortType);
}

window.toggleMute = function() {
    isMuted = !isMuted;
    soundBtns.forEach(btn => btn.textContent = isMuted ? '🔇' : '🔊');
    if(isMuted) audioPlayer.pause();
};

// --- GAME LOGIC ---

window.startGame = function(category) {
    if (category === 'mixed') {
        currentSortType = Math.random() > 0.5 ? 'asc' : 'desc';
    } else {
        currentSortType = category;
    }

    menuScreen.classList.remove('active');
    appContainer.classList.add('bg-standard');
    
    setTimeout(() => {
        gameScreen.classList.add('active');
        generateLevel();
    }, 50);
};

function generateLevel() {
    // Reset content animation for smoothness
    const gameContent = document.querySelector('.game-content');
    gameContent.style.animation = 'none';
    gameContent.offsetHeight; /* trigger reflow */
    gameContent.style.animation = 'fadeContent 0.5s ease-out';

    placedCount = 0;
    currentObject = objectTypes[Math.floor(Math.random() * objectTypes.length)];
    
    questionTextEl.textContent = currentSortType === 'desc' 
        ? "En BÜYÜKTEN En Küçüğe Sırala" 
        : "En KÜÇÜKTEN En Büyüğe Sırala";

    playInstruction(currentSortType);

    // Generate Items
    let items = [
        { id: 1, size: 2.0, emoji: currentObject.emoji },
        { id: 2, size: 3.2, emoji: currentObject.emoji },
        { id: 3, size: 4.4, emoji: currentObject.emoji },
        { id: 4, size: 5.6, emoji: currentObject.emoji }
    ];

    // Determine correct slots
    items.forEach(item => {
        if (currentSortType === 'asc') {
            item.targetSlot = item.id - 1; 
        } else {
            item.targetSlot = 4 - item.id;
        }
    });

    // Render Slots
    slotsArea.innerHTML = '';
    for(let i=0; i<4; i++) {
        const slot = document.createElement('div');
        slot.className = 'slot';
        slot.dataset.index = i;
        slotsArea.appendChild(slot);
    }

    // Render Draggable Items
    poolArea.innerHTML = '';
    const scrambledItems = [...items].sort(() => 0.5 - Math.random());
    
    scrambledItems.forEach(item => {
        const card = document.createElement('div');
        card.className = 'game-item';
        card.textContent = item.emoji;
        card.style.fontSize = item.size + 'rem';
        card.dataset.targetSlot = item.targetSlot;
        
        addDragLogic(card);
        poolArea.appendChild(card);
    });
}

// --- DRAG ENGINE ---
function addDragLogic(el) {
    let isDragging = false;
    let startX, startY;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    const onStart = (clientX, clientY) => {
        if(el.classList.contains('locked')) return;
        isDragging = true;
        const rect = el.getBoundingClientRect();
        dragOffsetX = clientX - rect.left;
        dragOffsetY = clientY - rect.top;
        el.style.position = 'fixed';
        el.style.zIndex = 1000;
        el.style.width = rect.width + 'px';
        el.style.height = rect.height + 'px';
        updatePosition(clientX, clientY);
    };

    const onMove = (clientX, clientY) => {
        if (!isDragging) return;
        updatePosition(clientX, clientY);
    };

    const updatePosition = (clientX, clientY) => {
        el.style.left = (clientX - dragOffsetX) + 'px';
        el.style.top = (clientY - dragOffsetY) + 'px';
    };

    const onEnd = () => {
        if (!isDragging) return;
        isDragging = false;
        const itemRect = el.getBoundingClientRect();
        const centerX = itemRect.left + (itemRect.width / 2);
        const centerY = itemRect.top + (itemRect.height / 2);

        let foundSlot = null;
        const slots = document.querySelectorAll('.slot');

        slots.forEach(slot => {
            const slotRect = slot.getBoundingClientRect();
            if (centerX >= slotRect.left && centerX <= slotRect.right &&
                centerY >= slotRect.top && centerY <= slotRect.bottom) {
                foundSlot = slot;
            }
        });

        if (foundSlot && !foundSlot.hasChildNodes()) {
            const slotIndex = parseInt(foundSlot.dataset.index);
            const neededIndex = parseInt(el.dataset.targetSlot);

            if (slotIndex === neededIndex) {
                placeInSlot(el, foundSlot);
            } else {
                returnToPool(el);
            }
        } else {
            returnToPool(el);
        }
    };

    el.addEventListener('mousedown', e => onStart(e.clientX, e.clientY));
    document.addEventListener('mousemove', e => { if(isDragging) { e.preventDefault(); onMove(e.clientX, e.clientY); }});
    document.addEventListener('mouseup', () => { if(isDragging) onEnd(); });

    el.addEventListener('touchstart', e => { onStart(e.touches[0].clientX, e.touches[0].clientY); }, {passive: false});
    document.addEventListener('touchmove', e => { if(isDragging) { e.preventDefault(); onMove(e.touches[0].clientX, e.touches[0].clientY); }}, {passive: false});
    document.addEventListener('touchend', () => { if(isDragging) onEnd(); });
}

function placeInSlot(card, slot) {
    card.style.position = 'relative';
    card.style.left = '0';
    card.style.top = '0';
    card.style.zIndex = 1;
    card.style.width = '100%'; 
    card.style.height = '100%';
    card.classList.add('locked');
    
    slot.appendChild(card);
    slot.classList.add('filled');
    
    placedCount++;
    if(placedCount === 4) {
        handleWin();
    }
}

function returnToPool(card) {
    card.style.position = 'relative';
    card.style.left = 'auto';
    card.style.top = 'auto';
    card.style.zIndex = 1;
    card.style.width = ''; 
    card.style.height = ''; 
    poolArea.appendChild(card);
    
    card.animate([
        { transform: 'translateX(0)' }, 
        { transform: 'translateX(-5px)' }, 
        { transform: 'translateX(5px)' }, 
        { transform: 'translateX(0)' }
    ], { duration: 300 });
}

function handleWin() {
    setTimeout(() => {
        popupOverlay.classList.remove('hidden');
        // UPDATED: Play "welldone" (aferin.mp3) instead of instruction
        playInstruction('welldone'); 
    }, 500);
}

// UPDATED: Next button logic with Loading state and delay
window.handleNextClick = function() {
    const btn = document.getElementById('btn-next');
    
    // Change text
    btn.textContent = "Yükleniyor...";
    
    // Wait 1 second before transitioning
    setTimeout(() => {
        popupOverlay.classList.add('hidden');
        generateLevel();
        // Reset text
        btn.textContent = "Sonraki ➜";
    }, 1000);
};

window.goHome = function() {
    gameScreen.classList.remove('active');
    menuScreen.classList.add('active');
    popupOverlay.classList.add('hidden');
    audioPlayer.pause();
    appContainer.className = 'app-container'; 
};