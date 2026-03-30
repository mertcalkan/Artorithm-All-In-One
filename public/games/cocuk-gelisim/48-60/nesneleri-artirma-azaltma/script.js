let currentMode = 'mixed';
let activeRoundType = 'increase';
let targetCount = 0;
let currentCount = 0;
let roundStartCount = 0;
let roundEmoji = null;

const feedbackSounds = ['aferin.mp3', 'super.mp3', 'tebrikler.mp3'];
let lastFeedbackIndex = -1;

const emojiData = [
    { char: '🍎', name: 'Apple' },
    { char: '🛍️', name: 'Bag' },
    { char: '🐦', name: 'Bird' },
    { char: '📚', name: 'Book' },
    { char: '🌸', name: 'Flower' },
    { char: '✏️', name: 'Pencil' }
];

let currentEmojiObj = emojiData[0];
let isMuted = false;
let currentVolume = 0.5;
let currentAudio = null;

function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('.mode-card').forEach(btn => {
        btn.classList.remove('selected');
        if (btn.onclick.toString().includes(mode)) btn.classList.add('selected');
    });
}

function startGame() {
    document.getElementById('menu-screen').classList.remove('active');
    document.getElementById('game-screen').classList.add('active');
    setupRound();
}

function setupRound() {
    roundEmoji = emojiData[Math.floor(Math.random() * emojiData.length)];
    activeRoundType = currentMode === 'mixed' ? (Math.random() > 0.5 ? 'increase' : 'decrease') : currentMode;

    if (activeRoundType === 'increase') {
        currentCount = Math.floor(Math.random() * 5) + 1;
        targetCount = currentCount + 1;
    } else {
        currentCount = Math.floor(Math.random() * 5) + 2;
        targetCount = currentCount - 1;
    }

    roundStartCount = currentCount;
    currentEmojiObj = roundEmoji;
    refreshUI();
}

function refreshUI() {
    const instruction = document.getElementById('instruction-text');
    const gameArea = document.getElementById('game-area');
    const dragContainer = document.getElementById('drag-container');
    const arrow = document.getElementById('flow-arrow');
    const unit = document.getElementById('draggable-unit');

    unit.innerText = currentEmojiObj.char;
    instruction.innerText = `Nesne sayısını ${targetCount} yapalım!`;
    
    gameArea.classList.remove('blink-target');
    dragContainer.classList.remove('blink-target');

    if (activeRoundType === 'increase') {
        gameArea.classList.add('blink-target');
        arrow.innerText = "↑";
        unit.style.visibility = "visible";
        unit.classList.add('draggable-cursor'); 
    } else {
        dragContainer.classList.add('blink-target');
        arrow.innerText = "↓";
        unit.style.visibility = "hidden";
        unit.classList.remove('draggable-cursor');
    }

    renderObjects();
    playInstructionAudio();
}

function renderObjects() {
    const area = document.getElementById('game-area');
    area.innerHTML = '';
    for (let i = 0; i < currentCount; i++) {
        const span = document.createElement('span');
        span.className = 'object';
        span.innerText = currentEmojiObj.char;
        if (activeRoundType === 'decrease') {
            span.draggable = true;
            span.id = "obj-" + i;
            span.classList.add('draggable-cursor');
            span.ondragstart = (ev) => drag(ev);
        }
        area.appendChild(span);
    }
    checkWinCondition();
}

function allowDrop(ev) { ev.preventDefault(); }
function drag(ev) { ev.dataTransfer.setData("text", ev.target.id); }

function drop(ev) {
    ev.preventDefault();
    const targetZoneId = ev.currentTarget.id;
    
    if (activeRoundType === 'increase' && targetZoneId === 'game-area') {
        currentCount++;
        renderObjects();
    } else if (activeRoundType === 'decrease' && targetZoneId === 'drag-container') {
        if (currentCount > targetCount) {
            currentCount--;
            renderObjects();
        }
    }
}

function checkWinCondition() {
    if (currentCount === targetCount) {
        setTimeout(() => {
            playFeedbackAudio();
            document.getElementById('success-modal').style.display = 'flex';
        }, 300);
    }
}

function handleNextClick() {
    const nextBtn = document.getElementById('next-btn');
    const originalText = nextBtn.innerText;
    
    nextBtn.innerText = "Yükleniyor...";
    nextBtn.disabled = true;

    setTimeout(() => {
        nextBtn.innerText = originalText;
        nextBtn.disabled = false;
        document.getElementById('success-modal').style.display = 'none';
        setupRound();
    }, 1000);
}

function playFeedbackAudio() {
    if (isMuted) return;
    let randomIndex;
    do {
        randomIndex = Math.floor(Math.random() * feedbackSounds.length);
    } while (randomIndex === lastFeedbackIndex);
    
    lastFeedbackIndex = randomIndex;
    const audio = new Audio(`./assets/audio/${feedbackSounds[randomIndex]}`);
    audio.volume = currentVolume;
    audio.play().catch(() => {});
}

function repeatQuestion() {
    document.getElementById('success-modal').style.display = 'none';
    currentCount = roundStartCount;
    refreshUI(); 
}

function toggleMute() {
    isMuted = !isMuted;
    const soundIcon = document.getElementById('sound-icon');
    
    if (isMuted) {
        if (currentAudio) currentAudio.pause();
        soundIcon.src = "./assets/icons/audio-muted.png";
        soundIcon.style.opacity = "0.6";
    } else {
        soundIcon.src = "./assets/icons/audio.png";
        soundIcon.style.opacity = "1";
    }
}

function updateVolume(val) { 
    currentVolume = val; 
    if(currentAudio) currentAudio.volume = val;
}

function playInstructionAudio() {
    if (isMuted) return;
    if (currentAudio) currentAudio.pause();
    const prefix = activeRoundType === 'increase' ? 'add' : 'remove';
    currentAudio = new Audio(`./assets/audio/${prefix}${currentEmojiObj.name}.mp3`);
    currentAudio.volume = currentVolume;
    currentAudio.play().catch(() => {});
}