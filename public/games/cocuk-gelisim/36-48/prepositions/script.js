// --- AYARLAR ---
const assetPacks = {
    fare: [
        { id: "altinda", label: "Altında", image: "assets/fare/fare-altında.jpg" },
        { id: "icinde", label: "İçinde", image: "assets/fare/fare-icinde.jpg" },
        { id: "ustunde", label: "Üstünde", image: "assets/fare/fare-ustunde.jpg" }
    ],
    top: [
        { id: "altinda", label: "Altında", image: "assets/top/top-altinda.jpg" },
        { id: "icinde", label: "İçinde", image: "assets/top/top-icinde.jpg" },
        { id: "ustunde", label: "Üstünde", image: "assets/top/top-ustunde.jpg" }
    ],
    kopek: [
        { id: "altinda", label: "Altında", image: "assets/kopek/kopek-altında.jpg" },
        { id: "icinde", label: "İçinde", image: "assets/kopek/kopek-icinde.jpg" },
        { id: "ustunde", label: "Üstünde", image: "assets/kopek/kopek-ustunde.jpg" },
        { id: "yukarida", label: "Yukarısında", image: "assets/kopek/kopek-yukarida.jpg" }
    ],
    kedi: [
        { id: "altinda", label: "Altında", image: "assets/kedi/kedi-altında.jpg" },
        { id: "icinde", label: "İçinde", image: "assets/kedi/kedi-icinde.jpg" },
        { id: "ustunde", label: "Üstünde", image: "assets/kedi/kedi-ustunde.jpg" },
        { id: "asagida", label: "Aşağısında", image: "assets/kedi/kedi-asagida.jpg" },
        { id: "yukarida", label: "Yukarısında", image: "assets/kedi/kedi-yukarida.jpg" }
    ]
};

const TOTAL_ROUNDS = 5;
const EASY_ROUND_LIMIT = 4;

// --- STATE ---
let currentRound = 1;
let currentLevelData = []; 
let matchedCount = 0;
let activeLine = null;
let startElement = null;
let isSoundOn = true;
let lastUsedSetKey = null; // Ardışık tekrarı önlemek için

// --- DOM ELEMENTS ---
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const endScreen = document.getElementById('end-screen');
const imagesContainer = document.getElementById('images-container');
const conceptsContainer = document.getElementById('concepts-container');
const svgLayer = document.getElementById('lines-svg');
const roundIndicator = document.getElementById('current-round');
const feedbackOverlay = document.getElementById('round-feedback');

// Butonlar
const nextRoundBtn = document.getElementById('next-round-btn');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const backMenuBtn = document.getElementById('back-menu-btn');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const replayRoundBtn = document.getElementById('replay-round-btn');

// --- SES YÖNETİMİ ---
const instructionAudio = new Audio('assets/kartlariEslestir.mp3');
const successAudio = new Audio('assets/tebrikler.mp3');

function toggleSound() {
    isSoundOn = !isSoundOn;
    soundToggleBtn.textContent = isSoundOn ? '🔊' : '🔇';
    
    // Ses durumu değişince kaydet
    saveProgress();

    if (!isSoundOn) {
        instructionAudio.pause();
        instructionAudio.currentTime = 0;
        successAudio.pause();
        successAudio.currentTime = 0;
    }
}

function playInstruction() {
    if (!isSoundOn) return;
    instructionAudio.pause();
    instructionAudio.currentTime = 0;
    instructionAudio.play().catch(e => console.log("Otomatik ses çalma engellendi (Kullanıcı etkileşimi bekleniyor)."));
}

function playSuccess() {
    if (!isSoundOn) return;
    successAudio.pause();
    successAudio.currentTime = 0;
    successAudio.play().catch(e => console.log(e));
}

// --- KALICILIK (LOCAL STORAGE) YÖNETİMİ ---

function saveProgress(currentSetKey = null) {
    const gameState = {
        screen: 'game',
        round: currentRound,
        lastSet: lastUsedSetKey,
        currentSet: currentSetKey || lastUsedSetKey, 
        sound: isSoundOn
    };
    localStorage.setItem('prepositionsGame_save', JSON.stringify(gameState));
}

function clearProgress() {
    localStorage.removeItem('prepositionsGame_save');
}

function loadProgress() {
    const savedData = localStorage.getItem('prepositionsGame_save');
    
    if (savedData) {
        const state = JSON.parse(savedData);
        
        isSoundOn = state.sound;
        soundToggleBtn.textContent = isSoundOn ? '🔊' : '🔇';

        if (state.screen === 'game') {
            currentRound = state.round;
            lastUsedSetKey = state.lastSet; 
            
            showScreen(gameScreen);
            loadRound(state.currentSet);
        } else {
            showScreen(menuScreen);
        }
    } else {
        showScreen(menuScreen);
    }
}

// --- OYUN YÖNETİMİ ---

function startGame() {
    currentRound = 1;
    lastUsedSetKey = null;
    clearProgress(); 
    showScreen(gameScreen);
    loadRound();
}

function loadRound(forcedSetKey = null) {
    resetBoard();
    roundIndicator.innerText = currentRound;

    let selectedKey;

    if (forcedSetKey) {
        selectedKey = forcedSetKey;
    } 
    else {
        if (currentRound <= EASY_ROUND_LIMIT) {
            const keys = ['fare', 'top', 'kopek']; 
            
            do {
                selectedKey = keys[Math.floor(Math.random() * keys.length)];
            } while (selectedKey === lastUsedSetKey);

        } else {
            selectedKey = 'kedi';
        }
    }

    lastUsedSetKey = selectedKey;

    let pool = [...assetPacks[selectedKey]];
    
    let selectedSet = [];
    if (currentRound <= EASY_ROUND_LIMIT) {
        pool.sort(() => Math.random() - 0.5);
        selectedSet = pool.slice(0, 3);
    } else {
        selectedSet = pool; 
    }

    currentLevelData = selectedSet;

    saveProgress(selectedKey);
    renderCards();
    playInstruction();
}

function replayCurrentRound() {
    resetBoard();
    renderCards();
    playInstruction();
}

function resetBoard() {
    imagesContainer.innerHTML = '';
    conceptsContainer.innerHTML = '';
    svgLayer.innerHTML = '';
    feedbackOverlay.style.display = 'none';
    matchedCount = 0;
}

function renderCards() {
    const shuffledImages = [...currentLevelData].sort(() => Math.random() - 0.5);
    const shuffledConcepts = [...currentLevelData].sort(() => Math.random() - 0.5);

    createCards(shuffledImages, shuffledConcepts);
}

function createCards(imgData, txtData) {
    imgData.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card img-card';
        card.dataset.id = item.id;
        card.innerHTML = `<img src="${item.image}" alt="${item.label}" draggable="false">`;
        
        card.addEventListener('mousedown', handleDragStart);
        card.addEventListener('touchstart', handleDragStart, {passive: false});
        imagesContainer.appendChild(card);
    });

    txtData.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card text-card';
        card.dataset.id = item.id;
        card.innerText = item.label;
        conceptsContainer.appendChild(card);
    });
}

function handleRoundComplete() {
    playSuccess();

    if (currentRound < TOTAL_ROUNDS) {
        feedbackOverlay.style.display = 'flex';
    } else {
        setTimeout(() => {
            clearProgress(); 
            showScreen(endScreen);
        }, 1000);
    }
}

// --- ÇİZGİ ÇİZME & EŞLEŞTİRME ---

function handleDragStart(e) {
    if (e.target.closest('.card').classList.contains('matched')) return;

    e.preventDefault();
    startElement = e.target.closest('.card');
    startElement.classList.add('dragging');

    const startCoord = getCenter(startElement);
    activeLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    
    activeLine.setAttribute('x1', startCoord.x);
    activeLine.setAttribute('y1', startCoord.y);
    activeLine.setAttribute('x2', startCoord.x);
    activeLine.setAttribute('y2', startCoord.y);
    activeLine.setAttribute('stroke', '#555');
    activeLine.setAttribute('stroke-width', '5');
    activeLine.setAttribute('stroke-linecap', 'round');
    activeLine.setAttribute('stroke-dasharray', '10, 5');

    svgLayer.appendChild(activeLine);

    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
    document.addEventListener('touchmove', handleDragMove, {passive: false});
    document.addEventListener('touchend', handleDragEnd);
}

function handleDragMove(e) {
    if (!activeLine) return;
    e.preventDefault();

    let clientX, clientY;
    if (e.type.includes('touch')) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }

    const svgRect = svgLayer.getBoundingClientRect();
    activeLine.setAttribute('x2', clientX - svgRect.left);
    activeLine.setAttribute('y2', clientY - svgRect.top);
}

function handleDragEnd(e) {
    if (!activeLine) return;

    document.removeEventListener('mousemove', handleDragMove);
    document.removeEventListener('mouseup', handleDragEnd);
    document.removeEventListener('touchmove', handleDragMove);
    document.removeEventListener('touchend', handleDragEnd);

    startElement.classList.remove('dragging');

    let targetElement = null;
    let clientX, clientY;

    if (e.type.includes('touch')) {
        clientX = e.changedTouches[0].clientX;
        clientY = e.changedTouches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }

    const elementBelow = document.elementFromPoint(clientX, clientY);
    if (elementBelow) {
        targetElement = elementBelow.closest('.text-card');
    }

    if (targetElement && !targetElement.classList.contains('matched') && startElement.dataset.id === targetElement.dataset.id) {
        const endCoord = getCenter(targetElement);
        activeLine.setAttribute('x2', endCoord.x);
        activeLine.setAttribute('y2', endCoord.y);
        activeLine.setAttribute('stroke', '#84fab0'); 
        activeLine.removeAttribute('stroke-dasharray');
        
        startElement.classList.add('matched');
        targetElement.classList.add('matched');
        
        matchedCount++;
        
        if (matchedCount === currentLevelData.length) {
            setTimeout(handleRoundComplete, 500);
        }

    } else {
        activeLine.remove();
    }

    startElement = null;
    activeLine = null;
}

function getCenter(element) {
    const rect = element.getBoundingClientRect();
    const svgRect = svgLayer.getBoundingClientRect();
    return {
        x: (rect.left + rect.width / 2) - svgRect.left,
        y: (rect.top + rect.height / 2) - svgRect.top
    };
}

function showScreen(screen) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    screen.classList.add('active');
}

// Listeners
startBtn.addEventListener('click', startGame);

restartBtn.addEventListener('click', () => {
    clearProgress();
    startGame();
});
backMenuBtn.addEventListener('click', () => {
    clearProgress();
    showScreen(menuScreen);
});

nextRoundBtn.addEventListener('click', () => {
    currentRound++;
    loadRound();
});
soundToggleBtn.addEventListener('click', toggleSound);
replayRoundBtn.addEventListener('click', replayCurrentRound);

window.addEventListener('load', loadProgress);