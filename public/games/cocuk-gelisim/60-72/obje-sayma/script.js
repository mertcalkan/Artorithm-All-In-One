// --- Game Configuration ---
const gameConfig = {
    maxNumber: 10,
    animals: ['🐸', '🐱', '🦒', '🐶', '🐴', '🦜', '🐐', '🐆', '🐼']
};

const sounds = {
    questionStart: new Audio('assets/soruKomutu.mp3'),
    success1: new Audio('assets/tebrik1.mp3'),
    success2: new Audio('assets/tebrik2.mp3'),
    tryAgain: new Audio('assets/tryAgain1.mp3'),
    closeCall: new Audio('assets/yaklastin.mp3')
};

// --- State Management ---
let state = {
    currentCorrectNumber: 0,
    questionCount: 1,
    isPlaying: false
};

// --- DOM Elements ---
const mainMenu = document.getElementById('main-menu');
const gameScreen = document.getElementById('game-screen');
const startBtn = document.getElementById('start-btn');
const backBtn = document.getElementById('back-btn');
const optionsContainer = document.getElementById('options-container');
const dropZone = document.getElementById('drop-zone');
const objectContainer = document.getElementById('object-container');
const instructionText = document.getElementById('instruction-text');
const questionCountEl = document.getElementById('question-count');
const successOverlay = document.getElementById('success-overlay');
const feedbackMessage = document.getElementById('feedback-message');

// --- Initialization ---
window.addEventListener('DOMContentLoaded', () => {
    loadState();
});

function loadState() {
    const savedStatus = localStorage.getItem('gameStatus');
    const savedNum = localStorage.getItem('currentNumber');

    if (savedStatus === 'playing') {
        state.isPlaying = true;
        showScreen('game');
        let target = savedNum ? parseInt(savedNum) : getRandomNumber(0);
        setupLevel(target);
    } else {
        showScreen('menu');
    }
}

function saveState() {
    if (state.isPlaying) {
        localStorage.setItem('gameStatus', 'playing');
        localStorage.setItem('currentNumber', state.currentCorrectNumber);
    } else {
        localStorage.setItem('gameStatus', 'menu');
    }
}

function showScreen(screenName) {
    if (screenName === 'menu') {
        mainMenu.classList.remove('hidden');
        gameScreen.classList.add('hidden');
    } else {
        mainMenu.classList.add('hidden');
        gameScreen.classList.remove('hidden');
    }
}

function getRandomNumber(excludeNumber) {
    let newNum;
    do {
        newNum = Math.floor(Math.random() * gameConfig.maxNumber) + 1;
    } while (newNum === excludeNumber);
    return newNum;
}

// --- Event Listeners ---
startBtn.addEventListener('click', () => {
    state.isPlaying = true;
    state.questionCount = 1;
    questionCountEl.textContent = state.questionCount;
    
    let firstNum = getRandomNumber(0);
    
    saveState();
    showScreen('game');
    setupLevel(firstNum);
});

backBtn.addEventListener('click', () => {
    state.isPlaying = false;
    saveState();
    showScreen('menu');
});

// --- Game Logic ---

// --- Game Logic ---

function setupLevel(targetNumber) {
    state.currentCorrectNumber = targetNumber;
    saveState();
    
    feedbackMessage.classList.add('hidden');
    playSound('questionStart');

    const randomAnimalIndex = Math.floor(Math.random() * gameConfig.animals.length);
    const animalChar = gameConfig.animals[randomAnimalIndex];
    
    const animalNames = {'🐰':'tavşan', '🐶':'köpek', '🐱':'kedi', '🐸':'kurbağa', '🐻':'ayıcık'};
    const animalName = animalNames[animalChar] || 'hayvan';

    instructionText.textContent = `Resimde kaç ${animalName} var?`;

    // 1. Generate Objects (Animals)
    objectContainer.innerHTML = '';
    
    // --- NEW: DYNAMIC SIZING LOGIC ---
    // Calculate size based on count to prevent overflow
    let fontSize;
    if (targetNumber <= 4) fontSize = '4rem';      // Few items: Big size
    else if (targetNumber <= 6) fontSize = '3rem'; // Medium items
    else fontSize = '2.2rem';                      // Many items: Small size
    
    // Check if mobile (screen width < 768px) and adjust further
    if (window.innerWidth < 768) {
        if (targetNumber <= 4) fontSize = '3rem';
        else if (targetNumber <= 6) fontSize = '2.5rem';
        else fontSize = '1.8rem';
    }

    objectContainer.style.fontSize = fontSize;
    // ----------------------------------

    for (let i = 0; i < targetNumber; i++) {
        const span = document.createElement('span');
        span.classList.add('animal-icon');
        span.textContent = animalChar;
        span.style.fontSize = "1em"; // Use inherited font size from container
        span.style.animationDelay = `${i * 0.1}s`;
        objectContainer.appendChild(span);
    }

    // 2. Generate Number Options
    generateNumberOptions(targetNumber);
}

function generateNumberOptions(correctNum) {
    optionsContainer.innerHTML = '';
    
    let numbers = [correctNum];
    while(numbers.length < 3) {
        let rand = Math.floor(Math.random() * gameConfig.maxNumber) + 1;
        if (!numbers.includes(rand)) {
            numbers.push(rand);
        }
    }

    numbers.sort(() => Math.random() - 0.5);

    numbers.forEach(num => {
        const el = document.createElement('div');
        el.classList.add('draggable');
        el.textContent = num;
        el.dataset.value = num;
        addDragEvents(el); // Eventleri ekle
        optionsContainer.appendChild(el);
    });
}

function showFeedback(message, type) {
    feedbackMessage.textContent = message;
    feedbackMessage.className = 'feedback-text';
    feedbackMessage.classList.remove('hidden');
    
    if (type === 'error') {
        feedbackMessage.style.color = '#d32f2f';
    } else {
        feedbackMessage.style.color = '#388e3c';
    }
}

function handleSuccess() {
    showFeedback("Harikasın!", "success");
    successOverlay.classList.remove('hidden');
    
    if (Math.random() > 0.5) playSound('success1');
    else playSound('success2');
    
    setTimeout(() => {
        successOverlay.classList.add('hidden');
        feedbackMessage.classList.add('hidden');
        state.questionCount++;
        questionCountEl.textContent = state.questionCount;
        let nextNum = getRandomNumber(state.currentCorrectNumber);
        setupLevel(nextNum);
    }, 2500);
}

function playSound(key) {
    if(sounds[key]) {
        sounds[key].currentTime = 0;
        sounds[key].play().catch(e => console.log("Audio play error:", e));
    }
}

// --- OPTIMIZED DRAG & DROP HANDLING ---
// Bu bölüm tamamen yenilendi

let draggedItem = null;
let startX, startY, initialTranslateX, initialTranslateY;

function addDragEvents(el) {
    // Mouse ve Touch eventlerini doğrudan elemente bağlıyoruz
    el.addEventListener('mousedown', dragStart);
    el.addEventListener('touchstart', dragStart, { passive: false });
}

// Global dinleyiciler (hareket ve bırakma için)
document.addEventListener('mousemove', dragMove);
document.addEventListener('mouseup', dragEnd);
document.addEventListener('touchmove', dragMove, { passive: false });
document.addEventListener('touchend', dragEnd);

function dragStart(e) {
    // Sadece .draggable class'ı olanlar sürüklensin
    if (!e.target.classList.contains('draggable')) return;
    
    draggedItem = e.target;
    
    // Koordinatları al (Mouse veya Touch)
    if (e.type.includes('touch')) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
    } else {
        e.preventDefault(); // Mouse seçimini engelle
        startX = e.clientX;
        startY = e.clientY;
    }

    // Mevcut transform değerini güvenli şekilde oku
    const style = window.getComputedStyle(draggedItem);
    const transform = style.transform;

    // Eğer transform 'none' ise (sayfa yeni yüklendiğinde), 0 kabul et
    if (transform === 'none' || !transform) {
        initialTranslateX = 0;
        initialTranslateY = 0;
    } else {
        // matrix(a, b, c, d, tx, ty) formatını parse et
        const values = transform.match(/matrix.*\((.+)\)/)[1].split(', ');
        initialTranslateX = parseFloat(values[4]);
        initialTranslateY = parseFloat(values[5]);
    }

    // Sürükleme anında animasyon gecikmesi olmaması için transition'ı kapat
    draggedItem.style.transition = 'none';
    draggedItem.style.cursor = 'grabbing';
    draggedItem.style.zIndex = 1000;
}

function dragMove(e) {
    if (!draggedItem) return;
    
    // Mobilde sayfa kaydırmayı engelle (scroll vs drag çatışması)
    e.preventDefault(); 

    let clientX, clientY;
    if (e.type.includes('touch')) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }

    const deltaX = clientX - startX;
    const deltaY = clientY - startY;

    // Yeni pozisyonu hesapla
    const currentX = initialTranslateX + deltaX;
    const currentY = initialTranslateY + deltaY;

    draggedItem.style.transform = `translate(${currentX}px, ${currentY}px)`;
    checkHover(draggedItem);
}

function dragEnd(e) {
    if (!draggedItem) return;
    
    const droppedVal = parseInt(draggedItem.dataset.value);
    
    draggedItem.style.cursor = 'grab';
    draggedItem.style.zIndex = 100;

    // Hedefe bırakıldı mı?
    if (checkCollision(draggedItem, dropZone)) {
        dropZone.classList.remove('hovered');
        
        if (droppedVal === state.currentCorrectNumber) {
            // DOĞRU
            draggedItem.style.opacity = '0'; // Kaybolma efekti
            handleSuccess();
        } else {
            // YANLIŞ
            let diff = Math.abs(droppedVal - state.currentCorrectNumber);
            if (diff === 1) {
                showFeedback("Yaklaştın ama yanlış, tekrar dene.", "error");
                playSound('closeCall');
            } else {
                showFeedback("Yanlış cevap, tekrar dene.", "error");
                playSound('tryAgain');
            }
            snapBack(draggedItem);
        }
    } else {
        // BOŞLUĞA BIRAKILDI
        dropZone.classList.remove('hovered');
        snapBack(draggedItem);
    }
    draggedItem = null;
}

function snapBack(el) {
    // Geri dönerken yumuşak bir animasyon ekle
    el.style.transition = 'transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    el.style.transform = 'translate(0px, 0px)';
}

function checkCollision(dragEl, dropEl) {
    const dragRect = dragEl.getBoundingClientRect();
    const dropRect = dropEl.getBoundingClientRect();
    return !(dragRect.right < dropRect.left || 
             dragRect.left > dropRect.right || 
             dragRect.bottom < dropRect.top || 
             dragRect.top > dropRect.bottom);
}

function checkHover(el) {
    if (checkCollision(el, dropZone)) dropZone.classList.add('hovered');
    else dropZone.classList.remove('hovered');
}