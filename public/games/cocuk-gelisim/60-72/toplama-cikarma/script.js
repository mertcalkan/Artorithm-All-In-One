// Game State
let currentMode = 'addition';
let currentQuestion = {};
let questionCounter = 1;

// Audio State
let currentAudio = null;
let effectAudio = null;
let isMuted = false;
let volumeLevel = 1.0;

// Mapping for numbers to file names
const numberNames = {
    0: 'sifir',
    1: 'bir',
    2: 'iki',
    3: 'üc',
    4: 'dort',
    5: 'bes',
    6: 'alti',
    7: 'yedi',
    8: 'sekiz',
    9: 'dokuz',
    10: 'on'
};

const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const visualEquationEl = document.getElementById('visual-equation');
const textEquationEl = document.getElementById('text-equation');
const optionsContainer = document.getElementById('options-container');
const feedbackModal = document.getElementById('feedback-modal');
const questionCountEl = document.getElementById('question-count');
const audioToggleBtn = document.getElementById('audio-toggle-btn');
const modalMessageEl = document.getElementById('modal-message');

const objects = ['🍎', '🍌', '🚗', '🐱', '⭐️', '🍪'];

function startGame(mode) {
    currentMode = mode;
    questionCounter = 1;
    questionCountEl.innerText = questionCounter;
    menuScreen.classList.replace('active', 'hidden');
    gameScreen.classList.replace('hidden', 'active');
    generateQuestion();
}

function goHome() {
    stopAllAudio();
    gameScreen.classList.replace('active', 'hidden');
    menuScreen.classList.replace('hidden', 'active');
}

function generateQuestion() {
    let num1, num2, answer, operator;
    const objectEmoji = objects[Math.floor(Math.random() * objects.length)];

    do {
        if (currentMode === 'addition') {
            answer = Math.floor(Math.random() * 11);
            num1 = Math.floor(Math.random() * (answer + 1));
            num2 = answer - num1;
            operator = '+';
        } else {
            num1 = Math.floor(Math.random() * 11);
            num2 = Math.floor(Math.random() * (num1 + 1));
            answer = num1 - num2;
            operator = '-';
        }
    } while (num1 === 0 && num2 === 0);

    currentQuestion = {
        num1,
        num2,
        answer,
        operator,
        objectEmoji
    };
    renderQuestion();
    playQuestionAudio();
}

function renderQuestion() {
    const {
        num1,
        num2,
        operator,
        objectEmoji
    } = currentQuestion;

    // Select the question area and reset the animation class
    const questionArea = document.querySelector('.question-area');
    questionArea.classList.remove('animate-pop');

    // Force a reflow to allow the animation to restart
    void questionArea.offsetWidth;
    questionArea.classList.add('animate-pop');

    textEquationEl.innerHTML = `${num1} ${operator} ${num2} = ?`;

    let html = '<div class="emoji-group">';
    for (let i = 0; i < num1; i++) html += `<span>${objectEmoji}</span>`;
    html += '</div>';
    html += `<span class="operator-display">${operator}</span>`;
    html += '<div class="emoji-group">';
    for (let i = 0; i < num2; i++) html += `<span>${objectEmoji}</span>`;
    html += '</div>';

    visualEquationEl.innerHTML = html;
    generateOptions(currentQuestion.answer); //
}

function generateOptions(correctAnswer) {
    optionsContainer.innerHTML = '';
    let options = new Set([correctAnswer]);
    while (options.size < 4) {
        options.add(Math.floor(Math.random() * 11));
    }
    Array.from(options).sort(() => Math.random() - 0.5).forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerText = opt;
        btn.onclick = () => checkAnswer(opt);
        optionsContainer.appendChild(btn);
    });
}

function checkAnswer(selectedAnswer) {
    if (selectedAnswer === currentQuestion.answer) {
        playSuccessSound();
        showFeedback();
    } else {
        playErrorSound();
    }
}

function showFeedback() {
    modalMessageEl.innerText = "Harika! Doğru Bildin";
    feedbackModal.classList.remove('hidden');
}

function nextQuestion() {
    const nextBtn = document.getElementById('next-btn');
    const originalText = 'İleri <i class="fa-solid fa-arrow-right"></i>';

    // 1. Update button text to show loading state
    nextBtn.innerHTML = "Yükleniyor...";
    nextBtn.disabled = true; // Prevent double-clicks during the delay

    // 2. Wait for 1 second
    setTimeout(() => {
        feedbackModal.classList.add('hidden'); //

        // 3. Reset button for the next time it appears
        nextBtn.innerHTML = originalText;
        nextBtn.disabled = false;

        // 4. Load the next question
        questionCounter++;
        questionCountEl.innerText = questionCounter;
        generateQuestion();
    }, 1000);
}

function closeModalAndRepeat() {
    feedbackModal.classList.add('hidden'); //

    // Re-render the same question to trigger the animation
    renderQuestion();
    playQuestionAudio(); //
}

/* --- SEQUENTIAL AUDIO LOGIC --- */

function playQuestionAudio() {
    if (isMuted) return;
    stopAllAudio();

    const {
        num1,
        num2,
        operator
    } = currentQuestion;
    const opFile = (operator === '+') ? 'arti.mp3' : 'eksi.mp3';

    // Create sequence of file paths
    const playlist = [
        `./assets/sounds/sayilar/${numberNames[num1]}.mp3`,
        `./assets/sounds/${opFile}`,
        `./assets/sounds/sayilar/${numberNames[num2]}.mp3`
    ];

    let currentTrack = 0;

    const playNext = () => {
        if (currentTrack < playlist.length) {
            currentAudio = new Audio(playlist[currentTrack]);
            currentAudio.volume = volumeLevel;
            currentAudio.play().catch(e => console.warn("Audio missing:", playlist[currentTrack]));
            currentAudio.onended = () => {
                currentTrack++;
                playNext();
            };
        }
    };

    playNext();
}

function stopAllAudio() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.onended = null;
        currentAudio = null;
    }
    if (effectAudio) {
        effectAudio.pause();
        effectAudio = null;
    }
}

function playSuccessSound() {
    if (isMuted) return;
    const sounds = ['./assets/sounds/super.mp3', './assets/sounds/aferin.mp3'];
    playEffect(sounds[Math.floor(Math.random() * sounds.length)]);
}

function playErrorSound() {
    if (isMuted) return;
    playEffect('./assets/sounds/tryAgain.mp3');
}

function playEffect(path) {
    if (effectAudio) {
        effectAudio.pause();
    }
    effectAudio = new Audio(path);
    effectAudio.volume = volumeLevel;
    effectAudio.play();
}

function toggleAudio() {
    isMuted = !isMuted;
    const icon = audioToggleBtn.querySelector('i');
    if (isMuted) {
        icon.classList.replace('fa-volume-high', 'fa-volume-xmark');
        stopAllAudio();
    } else {
        icon.classList.replace('fa-volume-xmark', 'fa-volume-high');
        if (feedbackModal.classList.contains('hidden')) playQuestionAudio();
    }
}

function updateVolume(val) {
    volumeLevel = parseFloat(val);
    if (currentAudio) currentAudio.volume = volumeLevel;
    if (effectAudio) effectAudio.volume = volumeLevel;
}