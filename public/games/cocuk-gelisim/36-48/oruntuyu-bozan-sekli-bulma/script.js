// --- State Management ---
let currentLevelIndex = 0;
let maxReachedLevel = 0;
let isProcessing = false;
let isSoundEnabled = true;

// Audio Delay Timer (Debounce için)
let audioTimeout = null;

// --- Audio Data ---
const audioSoru = new Audio('./assets/soru.mp3');
const rewards = [
    new Audio('./assets/tebrikler.mp3'),
    new Audio('./assets/bravo.mp3'),
    new Audio('./assets/aferin.mp3')
];

// --- Initialization & Persistence ---

// Sayfa yüklendiğinde çalışır
window.onload = function() {
    checkSavedProgress();
};

function checkSavedProgress() {
    const savedLevel = localStorage.getItem('artorithm_level');
    const savedMax = localStorage.getItem('artorithm_max');

    if (savedLevel !== null) {
        currentLevelIndex = parseInt(savedLevel);
        maxReachedLevel = parseInt(savedMax) || 0;

        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('game-screen').classList.remove('hidden');
        document.getElementById('game-screen').classList.add('flex');
        
        // Ses çalmadan yükle (sayfa yenilendiğinde ani ses çıkmasın diye)
        loadLevel(currentLevelIndex, false); 
    }
}

function startGame() {
    document.getElementById('main-menu').classList.add('opacity-0');
    setTimeout(() => {
        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('game-screen').classList.remove('hidden');
        document.getElementById('game-screen').classList.add('flex');
        loadLevel(currentLevelIndex);
    }, 500);
}

function goHome() {
    stopAllAudio();
    clearTimeout(audioTimeout);
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('flex');
    const menu = document.getElementById('main-menu');
    menu.style.display = 'flex';
    setTimeout(() => {
        menu.classList.remove('opacity-0');
    }, 50);
}

function saveProgress() {
    localStorage.setItem('artorithm_level', currentLevelIndex);
    localStorage.setItem('artorithm_max', maxReachedLevel);
}

function resetProgress() {
    localStorage.removeItem('artorithm_level');
    localStorage.removeItem('artorithm_max');
    currentLevelIndex = 0;
    maxReachedLevel = 0;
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
    
    const playPromise = audioSoru.play();
    if (playPromise !== undefined) {
        playPromise.catch(error => {
            console.log("Audio play prevented/interrupted:", error);
        });
    }
}

function playRandomReward() {
    if (!isSoundEnabled) return;
    stopAllAudio();
    const randomAudio = rewards[Math.floor(Math.random() * rewards.length)];
    randomAudio.play().catch(e => console.log("Audio play prevented:", e));
}

// --- Level Loading ---

function loadLevel(index, shouldPlayAudio = true) {
    if (index < 0) index = 0;
    if (index >= levels.length) index = levels.length - 1;

    // Ses Çakışmasını Önleme (Debounce)
    if (audioTimeout) {
        clearTimeout(audioTimeout);
        audioTimeout = null;
    }
    stopAllAudio();

    currentLevelIndex = index;
    const data = levels[currentLevelIndex];

    saveProgress();

    document.getElementById('level-indicator').innerText = data.id;
    updateNavButtons();

    // Render Sequence
    const container = document.getElementById('sequence-container');
    container.innerHTML = ''; 

    data.sequence.forEach((type, i) => {
        const div = document.createElement('div');
        div.className = "w-12 h-12 md:w-16 md:h-16 bg-transparent flex items-center justify-center";
        div.innerHTML = getHTMLForType(type);
        
        div.style.opacity = '0';
        div.style.transform = 'scale(0.5)';
        container.appendChild(div);

        setTimeout(() => {
            div.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
            div.style.opacity = '1';
            div.style.transform = 'scale(1)';
        }, i * 100);
    });

    // Render Options
    for(let i=0; i<4; i++) {
        const optEl = document.getElementById(`opt-${i}`);
        optEl.innerHTML = getHTMLForType(data.options[i].type);
        optEl.className = "game-card bg-white h-full rounded-3xl shadow-2xl flex items-center justify-center p-4 relative overflow-hidden transform hover:-translate-y-1 transition-all border-white";
        optEl.classList.remove('selected-correct', 'selected-wrong');
        optEl.classList.add('border-white');
    }
    
    closeModal();
    isProcessing = false;

    if (shouldPlayAudio) {
        audioTimeout = setTimeout(() => {
            playQuestionAudio();
        }, 600);
    }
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
        if (audioTimeout) clearTimeout(audioTimeout);
        stopAllAudio();

        const selectedEl = document.getElementById(`opt-${selectedIndex}`);
        selectedEl.classList.remove('border-white');
        selectedEl.classList.add('selected-correct');
        
        if (currentLevelIndex === maxReachedLevel) {
            maxReachedLevel++;
            saveProgress();
            updateNavButtons();
        }

        confetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.65 },
            colors: ['#2ecc71', '#f1c40f', '#e74c3c']
        });

        setTimeout(() => {
            playRandomReward();

            const modalNextBtn = document.getElementById('modal-next-btn');
            modalNextBtn.disabled = false;
            modalNextBtn.classList.remove('bg-gray-400');
            modalNextBtn.classList.add('bg-green-500', 'hover:bg-green-600');
            
            if(currentLevelIndex === levels.length - 1) {
                modalNextBtn.innerText = "Oyun Bitti! (Tekrar)";
                modalNextBtn.onclick = () => {
                    resetProgress();
                    location.reload();
                };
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
        }, 500);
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
    
    if (type === 'checkered-standard') return gridHtml('cell-orange', 'cell-red', 'cell-red', 'cell-orange');
    
    const parts = type.split('-');
    const shape = parts[0];
    const colorName = parts[1];

    const colorMap = {
        'red': 'bg-red-500',
        'blue': 'bg-blue-500',
        'green': 'bg-green-500',
        'orange': 'bg-orange-400',
        'yellow': 'bg-yellow-400',
        'purple': 'bg-purple-500'
    };
    const bgClass = colorMap[colorName] || 'bg-gray-400';

    let shapeClass = 'shape-square';
    if (shape === 'circle') shapeClass = 'shape-circle';
    if (shape === 'triangle') shapeClass = 'shape-triangle';
    if (shape === 'star') shapeClass = 'shape-star';
    if (shape === 'rectangle') shapeClass = 'shape-rectangle';

    return `<div class="shape-base ${shapeClass} ${bgClass}"></div>`;
}