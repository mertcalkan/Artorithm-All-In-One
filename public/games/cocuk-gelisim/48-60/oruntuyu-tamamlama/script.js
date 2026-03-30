// --- Game Data ---
const levels = [
    {
        id: 1,
        sequence: ['solid-red', 'solid-orange', 'solid-red'],
        correctIndex: 0,
        options: [{ type: 'solid-orange' }, { type: 'solid-blue' }, { type: 'solid-red' }, { type: 'checkered-standard' }]
    },
    {
        id: 2,
        sequence: ['checkered-standard', 'solid-blue', 'checkered-standard'],
        correctIndex: 2,
        options: [{ type: 'solid-red' }, { type: 'checkered-circle-center' }, { type: 'solid-blue' }, { type: 'solid-green' }]
    },
    {
        id: 3,
        sequence: ['solid-green', 'solid-green', 'solid-blue'],
        correctIndex: 1,
        options: [{ type: 'solid-green' }, { type: 'solid-blue' }, { type: 'checkered-standard' }, { type: 'solid-orange' }]
    },
    {
        id: 4,
        sequence: ['checkered-circle-center', 'checkered-circle-tl', 'checkered-circle-center'],
        correctIndex: 3,
        options: [{ type: 'checkered-circle-center' }, { type: 'solid-purple' }, { type: 'solid-red' }, { type: 'checkered-circle-tl' }]
    },
    {
        id: 5,
        sequence: ['solid-blue', 'solid-red', 'solid-blue'],
        correctIndex: 0,
        options: [{ type: 'solid-red' }, { type: 'solid-blue' }, { type: 'checkered-circle-br' }, { type: 'solid-green' }]
    },
    {
        id: 6,
        sequence: ['checkered-circle-tl', 'checkered-circle-br', 'checkered-circle-tl'],
        correctIndex: 1,
        options: [{ type: 'solid-orange' }, { type: 'checkered-circle-br' }, { type: 'checkered-standard' }, { type: 'solid-blue' }]
    }
];

// --- State Management ---
let currentLevelIndex = 0;
let maxReachedLevel = 0;
let isProcessing = false;
let isSoundEnabled = true;

// --- Audio Data ---
const audioSoru = new Audio('./assets/soru.mp3');
const rewards = [
    new Audio('./assets/tebrikler.mp3'),
    new Audio('./assets/bravo.mp3'),
    new Audio('./assets/aferin.mp3')
];

// --- Initialization ---

function startGame() {
    document.getElementById('main-menu').classList.add('opacity-0');
    setTimeout(() => {
        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('game-screen').classList.remove('hidden');
        document.getElementById('game-screen').classList.add('flex');
        loadLevel(0);
    }, 500);
}

function goHome() {
    stopAllAudio();
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('flex');
    const menu = document.getElementById('main-menu');
    menu.style.display = 'flex';
    setTimeout(() => {
        menu.classList.remove('opacity-0');
    }, 50);
}

// --- Audio Functions ---

function toggleSound() {
    isSoundEnabled = !isSoundEnabled;
    const iconOn = document.getElementById('icon-sound-on');
    const iconOff = document.getElementById('icon-sound-off');
    
    if (isSoundEnabled) {
        iconOn.classList.remove('hidden');
        iconOff.classList.add('hidden');
    } else {
        iconOn.classList.add('hidden');
        iconOff.classList.remove('hidden');
        stopAllAudio();
    }
}

function stopAllAudio() {
    audioSoru.pause();
    audioSoru.currentTime = 0;
    rewards.forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
    });
}

function playQuestionAudio() {
    if (!isSoundEnabled) return;
    stopAllAudio();
    audioSoru.play().catch(e => console.log("Audio play prevented:", e));
}

function playRandomReward() {
    if (!isSoundEnabled) return;
    stopAllAudio();
    const randomAudio = rewards[Math.floor(Math.random() * rewards.length)];
    randomAudio.play().catch(e => console.log("Audio play prevented:", e));
}

// --- Level Loading ---

function loadLevel(index) {
    if (index < 0) index = 0;
    if (index >= levels.length) index = levels.length - 1;

    currentLevelIndex = index;
    const data = levels[currentLevelIndex];

    document.getElementById('level-indicator').innerText = data.id;
    updateNavButtons();

    // Render Sequence
    document.getElementById('seq-1').innerHTML = getHTMLForType(data.sequence[0]);
    document.getElementById('seq-2').innerHTML = getHTMLForType(data.sequence[1]);
    document.getElementById('seq-3').innerHTML = getHTMLForType(data.sequence[2]);

    // Render Options
    for(let i=0; i<4; i++) {
        const optEl = document.getElementById(`opt-${i}`);
        optEl.innerHTML = getHTMLForType(data.options[i].type);
        optEl.className = "game-card bg-white aspect-square rounded-3xl shadow-2xl flex items-center justify-center p-4 relative overflow-hidden transform hover:-translate-y-1 transition-all";
    }
    
    closeModal();
    isProcessing = false;

    setTimeout(() => {
        playQuestionAudio();
    }, 300);
}

function updateNavButtons() {
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const isLevelLocked = currentLevelIndex >= maxReachedLevel;
    const isLastLevel = currentLevelIndex === levels.length - 1;
    
    btnPrev.disabled = (currentLevelIndex === 0);
    btnNext.disabled = isLevelLocked || isLastLevel;
    
    btnNext.style.opacity = btnNext.disabled ? "0.3" : "1";
    btnPrev.style.opacity = btnPrev.disabled ? "0.3" : "1";
}

// --- Interaction Logic ---

function checkAnswer(selectedIndex) {
    if (isProcessing) return;
    
    const data = levels[currentLevelIndex];
    if (selectedIndex === data.correctIndex) {
        // Correct
        isProcessing = true;
        const selectedEl = document.getElementById(`opt-${selectedIndex}`);
        selectedEl.classList.remove('border-white');
        selectedEl.classList.add('selected-correct');
        
        if (currentLevelIndex === maxReachedLevel) {
            maxReachedLevel++;
            updateNavButtons();
        }

        // Show Confetti immediately (Visual feedback)
        confetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.65 },
            colors: ['#2ecc71', '#f1c40f', '#e74c3c']
        });

        // Delay popup and sound together to sync them
        setTimeout(() => {
            // Play sound NOW (synced with popup)
            playRandomReward();

            const modalNextBtn = document.getElementById('modal-next-btn');
            modalNextBtn.disabled = false;
            modalNextBtn.classList.remove('bg-gray-400');
            modalNextBtn.classList.add('bg-green-500', 'hover:bg-green-600');
            
            if(currentLevelIndex === levels.length - 1) {
                modalNextBtn.innerText = "Oyun Bitti!";
                modalNextBtn.onclick = () => location.reload();
            } else {
                modalNextBtn.innerText = "Sıradaki Soru";
            }
            document.getElementById('success-modal').classList.remove('hidden');
        }, 800);

    } else {
        // Wrong
        const selectedEl = document.getElementById(`opt-${selectedIndex}`);
        selectedEl.classList.remove('border-white');
        selectedEl.classList.add('selected-wrong');
        setTimeout(() => {
            selectedEl.classList.remove('selected-wrong');
            selectedEl.classList.add('border-white');
        }, 500);
    }
}

function handleModalNext() {
    if (currentLevelIndex < levels.length - 1) {
        const btn = document.getElementById('modal-next-btn');
        btn.innerText = "Yükleniyor...";
        btn.disabled = true;
        btn.classList.remove('bg-green-500', 'hover:bg-green-600');
        btn.classList.add('bg-gray-400');
        
        setTimeout(() => {
            nextLevel();
        }, 1000);
    }
}

function handleNextButton() {
    if (currentLevelIndex < levels.length - 1) {
       nextLevel();
    }
}

function nextLevel() {
    if (currentLevelIndex < levels.length - 1) {
        loadLevel(currentLevelIndex + 1);
    }
}

function prevLevel() {
    if (currentLevelIndex > 0) {
        loadLevel(currentLevelIndex - 1);
    }
}

function closeModal() {
    stopAllAudio();
    document.getElementById('success-modal').classList.add('hidden');
    
    const cards = document.querySelectorAll('.game-card');
    cards.forEach(card => {
        card.classList.remove('selected-correct');
        card.classList.remove('selected-wrong');
        card.classList.add('border-white'); 
    });

    isProcessing = false; 
}

function getHTMLForType(type) {
    const gridHtml = (c1, c2, c3, c4) => `
        <div class="pattern-grid border-2 border-gray-100">
            <div class="${c1}"></div><div class="${c2}"></div>
            <div class="${c3}"></div><div class="${c4}"></div>
        </div>`;
    const standardCheckered = gridHtml('cell-orange', 'cell-red', 'cell-red', 'cell-orange');

    if (type === 'checkered-standard') return standardCheckered;
    if (type === 'checkered-circle-tl') return standardCheckered + `<div class="absolute top-1 left-1 w-6 h-6 bg-blue-500 rounded-full shadow-sm border-2 border-white"></div>`;
    if (type === 'checkered-circle-br') return standardCheckered + `<div class="absolute bottom-1 right-1 w-6 h-6 bg-blue-500 rounded-full shadow-sm border-2 border-white"></div>`;
    if (type === 'checkered-circle-center') return standardCheckered + `<div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-green-500 rounded-full border-4 border-white shadow-sm"></div>`;
    
    if (type === 'solid-red') return `<div class="w-full h-full bg-red-500"></div>`;
    if (type === 'solid-orange') return `<div class="w-full h-full bg-orange-400"></div>`;
    if (type === 'solid-blue') return `<div class="w-full h-full bg-blue-500"></div>`;
    if (type === 'solid-green') return `<div class="w-full h-full bg-green-500"></div>`;
    if (type === 'solid-purple') return `<div class="w-full h-full bg-purple-500"></div>`;

    return '';
}