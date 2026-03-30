/* Artorithm Edu - Şekil Oyunu v4.4 (Ordered Sections) */

// --- GLOBAL VARIABLES ---
let gameQuestions = []; 
let currentQuestionIndex = 0;
let score = 0;
let isLocked = false; 

// --- DOM ELEMENTS ---
const startScreen = document.getElementById('start-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');
const questionText = document.getElementById('question-text');
const questionImage = document.getElementById('question-image');
const optionsContainer = document.getElementById('options-container');
const scoreDisplay = document.getElementById('score');
const finalScoreDisplay = document.getElementById('final-score');
const progressBar = document.getElementById('progress-bar');
const correctSound = document.getElementById('correct-sound');

// --- HELPER FUNCTIONS ---

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// --- INITIALIZATION & STATE MANAGEMENT ---

window.addEventListener('DOMContentLoaded', () => {
    checkUrlState();
});

window.addEventListener('hashchange', () => {
    checkUrlState();
});

function checkUrlState() {
    const hash = window.location.hash; 

    if (hash.startsWith('#q=')) {
        const index = parseInt(hash.replace('#q=', ''), 10);
        
        const storedQuestions = sessionStorage.getItem('artorithm_game_questions');
        const storedScore = sessionStorage.getItem('artorithm_game_score');

        if (storedQuestions && !isNaN(index)) {
            gameQuestions = JSON.parse(storedQuestions);
            score = storedScore ? parseInt(storedScore, 10) : 0;
            currentQuestionIndex = index;

            if (currentQuestionIndex < gameQuestions.length) {
                showScreen('quiz');
                loadQuestion();
                updateScore();
            } else {
                showScreen('result');
                finalScoreDisplay.textContent = score;
            }
        } else {
            goToHome();
        }
    } else if (hash === '#result') {
        showScreen('result');
    } else {
        showScreen('start');
    }
}

// --- GAME LOGIC ---

function initNewGame() {
    // 1. Her bölümü KENDİ İÇİNDE karıştır
    const section1 = shuffleArray([...level1Questions]);       // Emojiler
    const section2 = shuffleArray([...realLifeQuestions]);     // Gerçek Hayat
    const section3 = shuffleArray([...abstractQuestions]);     // Şekil Tanıma
    const section4 = shuffleArray([...visualOptionQuestions]); // Görsel Şıklar

    // 2. Bölümleri sırayla birleştir (Karışmadan)
    gameQuestions = [...section1, ...section2, ...section3, ...section4];

    currentQuestionIndex = 0;
    score = 0;

    saveGameState();
    updateUrl(0);
}

function saveGameState() {
    sessionStorage.setItem('artorithm_game_questions', JSON.stringify(gameQuestions));
    sessionStorage.setItem('artorithm_game_score', score);
}

function updateUrl(index) {
    window.location.hash = `q=${index}`;
}

function loadQuestion() {
    isLocked = false;
    const currentQ = gameQuestions[currentQuestionIndex];
    
    // Progress bar
    const progress = ((currentQuestionIndex) / gameQuestions.length) * 100;
    progressBar.style.width = `${progress}%`;

    // Metin
    questionText.textContent = currentQ.text;

    // Görsel Kontrolü
    if (currentQ.image) {
        questionImage.src = currentQ.image;
        questionImage.classList.remove('hidden-img');
    } else {
        questionImage.classList.add('hidden-img');
    }

    optionsContainer.innerHTML = '';
    
    // Renderda seçenekleri karıştır
    const shuffledOptions = shuffleArray([...currentQ.options]);

    shuffledOptions.forEach(opt => {
        const btn = document.createElement('div');
        btn.className = 'option-card';
        btn.innerHTML = opt.content; 
        
        // --- LOGIC TO DETECT IMAGES AND STYLE THEM ---
        if (opt.content.includes('<img')) {
            btn.classList.add('image-option');
        }

        // --- FIXED LOGIC: Metin algılama ---
        if (!opt.content.includes('<img') && !isEmoji(opt.content)) {
            btn.classList.add('text-option');
        }

        btn.onclick = () => checkAnswer(btn, opt.isCorrect);
        optionsContainer.appendChild(btn);
    });
}

function isEmoji(str) {
    const regex = /\p{Extended_Pictographic}/u;
    return regex.test(str) && str.length < 5;
}

function checkAnswer(btnElement, isCorrect) {
    if (isLocked) return;

    if (isCorrect) {
        isLocked = true;
        score += 10;
        updateScore();
        saveGameState();
        
        correctSound.currentTime = 0;
        correctSound.play().catch(e => console.log("Ses:", e));

        btnElement.classList.add('correct');
        const checkmark = document.createElement('div');
        checkmark.className = 'checkmark-overlay';
        checkmark.innerHTML = '<div class="checkmark-icon">✓</div>';
        btnElement.appendChild(checkmark);

        setTimeout(() => {
            currentQuestionIndex++;
            if (currentQuestionIndex < gameQuestions.length) {
                updateUrl(currentQuestionIndex);
            } else {
                finishGame();
            }
        }, 1500);

    } else {
        btnElement.classList.add('wrong');
    }
}

function finishGame() {
    window.location.hash = 'result';
}

function updateScore() {
    scoreDisplay.textContent = score;
}

function goToHome() {
    sessionStorage.removeItem('artorithm_game_questions');
    sessionStorage.removeItem('artorithm_game_score');
    
    history.pushState("", document.title, window.location.pathname + window.location.search);
    showScreen('start');
}

function showScreen(screenName) {
    startScreen.classList.add('hidden');
    quizScreen.classList.add('hidden');
    resultScreen.classList.add('hidden');

    if (screenName === 'start') startScreen.classList.remove('hidden');
    if (screenName === 'quiz') quizScreen.classList.remove('hidden');
    if (screenName === 'result') {
        resultScreen.classList.remove('hidden');
        finalScoreDisplay.textContent = score;
        progressBar.style.width = '100%';
    }
}