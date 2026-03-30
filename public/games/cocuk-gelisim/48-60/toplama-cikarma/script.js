// Game State
let currentMode = 'addition'; 
let currentQuestion = {};
let questionCounter = 1;

// Audio State
let currentAudio = null; // For the question voice
let effectAudio = null;  // For sound effects (correct/wrong)
let isMuted = false;
let volumeLevel = 1.0;

// DOM Elements
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const visualEquationEl = document.getElementById('visual-equation');
const textEquationEl = document.getElementById('text-equation');
const optionsContainer = document.getElementById('options-container');
const feedbackModal = document.getElementById('feedback-modal');
const questionCountEl = document.getElementById('question-count');
const audioToggleBtn = document.getElementById('audio-toggle-btn');
const modalMessageEl = document.getElementById('modal-message');

// Object emojis
const objects = ['🍎', '🍌', '🚗', '🐱', '⭐️', '🍪'];

function startGame(mode) {
    currentMode = mode;
    questionCounter = 1;
    questionCountEl.innerText = questionCounter;
    
    menuScreen.classList.remove('active');
    menuScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    gameScreen.classList.add('active');

    generateQuestion();
}

function goHome() {
    stopAllAudio();
    gameScreen.classList.remove('active');
    gameScreen.classList.add('hidden');
    menuScreen.classList.remove('hidden');
    menuScreen.classList.add('active');
}

function generateQuestion() {
    let num1, num2, answer, operator;
    const objectEmoji = objects[Math.floor(Math.random() * objects.length)];

    // Loop until we get a question that IS NOT 0+0 or 0-0
    do {
        if (currentMode === 'addition') {
            answer = Math.floor(Math.random() * 6); // 0-5
            num1 = Math.floor(Math.random() * (answer + 1));
            num2 = answer - num1;
            operator = '+';
        } else {
            num1 = Math.floor(Math.random() * 6); 
            num2 = Math.floor(Math.random() * (num1 + 1)); 
            answer = num1 - num2;
            operator = '-';
        }
    } while (num1 === 0 && num2 === 0);

    currentQuestion = { num1, num2, answer, operator, objectEmoji };

    renderQuestion();
    playQuestionAudio();
}

function renderQuestion() {
    const { num1, num2, operator, objectEmoji } = currentQuestion;

    // Render Text Equation
    textEquationEl.innerHTML = `${num1} ${operator} ${num2} = ?`;

    // Render Visuals
    let html = '';
    
    for(let i=0; i<num1; i++) html += `<span>${objectEmoji}</span>`;
    
    html += `<span class="operator-display">${operator}</span>`;
    
    for(let i=0; i<num2; i++) html += `<span>${objectEmoji}</span>`;

    visualEquationEl.innerHTML = html;
    
    generateOptions(currentQuestion.answer);
}

function generateOptions(correctAnswer) {
    optionsContainer.innerHTML = '';
    
    let options = new Set();
    options.add(correctAnswer);

    while(options.size < 4) {
        let wrong = Math.floor(Math.random() * 6);
        if(wrong !== correctAnswer) options.add(wrong);
    }

    let optionsArray = Array.from(options).sort(() => Math.random() - 0.5);

    optionsArray.forEach(opt => {
        const btn = document.createElement('button');
        btn.classList.add('option-btn');
        btn.innerText = opt;
        btn.onclick = () => checkAnswer(opt);
        optionsContainer.appendChild(btn);
    });
}

function checkAnswer(selectedAnswer) {
    if (selectedAnswer === currentQuestion.answer) {
        playSuccessSound();
        showFeedback(true);
    } else {
        playErrorSound();
    }
}

function showFeedback(isCorrect) {
    if (isCorrect) {
        modalMessageEl.innerText = "Harika! Doğru Bildin";
        feedbackModal.classList.remove('hidden');
    }
}

function nextQuestion() {
    const nextBtn = document.getElementById('next-btn');
    // Save original text
    const originalContent = 'İleri <i class="fa-solid fa-arrow-right"></i>';
    
    // Change button to loading state
    nextBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Yükleniyor...';
    nextBtn.disabled = true; // Prevent double clicking
    
    setTimeout(() => {
        // Reset button state
        nextBtn.innerHTML = originalContent;
        nextBtn.disabled = false;
        
        // Logic to move to next question
        feedbackModal.classList.add('hidden');
        questionCounter++;
        questionCountEl.innerText = questionCounter;
        generateQuestion();
    }, 1000);
}

function closeModalAndRepeat() {
    feedbackModal.classList.add('hidden');
    playQuestionAudio();
}

/* --- AUDIO LOGIC --- */

function stopAllAudio() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    if (effectAudio) {
        effectAudio.pause();
        effectAudio = null;
    }
}

function playSuccessSound() {
    if (isMuted) return;

    const sounds = [
        'assets/sounds/super.mp3',
        'assets/sounds/aferin.mp3'
    ];
    const randomSound = sounds[Math.floor(Math.random() * sounds.length)];

    playEffect(randomSound);
}

function playErrorSound() {
    if (isMuted) return;
    playEffect('assets/sounds/tryAgain.mp3');
}

function playEffect(path) {
    if (effectAudio) {
        effectAudio.pause();
        effectAudio.currentTime = 0;
    }
    effectAudio = new Audio(path);
    effectAudio.volume = volumeLevel;
    effectAudio.play().catch(e => console.log("Effect play failed:", e));
}

function playQuestionAudio() {
    if (isMuted) return;

    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }

    const { num1, num2, operator } = currentQuestion;

    // Safety check (even though we removed 0+0 generation, good to keep)
    if (num1 === 0 && num2 === 0) return;

    const folderName = (operator === '+') ? 'toplama' : 'cikarma';
    const opName = (operator === '+') ? 'plus' : 'minus';
    const filePath = `assets/sounds/${folderName}/${num1}_${opName}_${num2}.mp3`;

    currentAudio = new Audio(filePath);
    currentAudio.volume = volumeLevel;
    
    currentAudio.play().catch(error => {
        console.warn("Question audio play failed:", error);
    });
}

function toggleAudio() {
    isMuted = !isMuted;
    const icon = audioToggleBtn.querySelector('i');
    
    if (isMuted) {
        icon.classList.remove('fa-volume-high');
        icon.classList.add('fa-volume-xmark');
        stopAllAudio();
    } else {
        icon.classList.remove('fa-volume-xmark');
        icon.classList.add('fa-volume-high');
        if(feedbackModal.classList.contains('hidden')) {
            playQuestionAudio();
        }
    }
}

function updateVolume(val) {
    volumeLevel = parseFloat(val);
    if(currentAudio) currentAudio.volume = volumeLevel;
    if(effectAudio) effectAudio.volume = volumeLevel;
    
    if (isMuted && volumeLevel > 0) toggleAudio();
}