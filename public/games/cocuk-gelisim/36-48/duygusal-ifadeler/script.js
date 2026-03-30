// --- Configuration & Data ---
const assetsPath = "./assets/";

// Helper to build paths
const getPath = (filename) => assetsPath + filename;

const emotions = {
    happy: { label: "Mutlu", icon: "😊" },
    sad: { label: "Üzgün", icon: "😢" },
    angry: { label: "Kızgın", icon: "😠" },
    surprised: { label: "Şaşkın", icon: "😲" },
    scared: { label: "Korkmuş", icon: "😨" },
    bored: { label: "Sıkılmış", icon: "😴" }
};

/**
 * Question Types:
 * 1. 'identify-emoji': Center is Image, Options are Emojis.
 * 2. 'find-image': Center is Emoji, Options are Images.
 */
const questions = [
    // --- TYPE 1: Show Image, Pick Emoji ---
    {
        id: 1,
        type: 'identify-emoji',
        correctEmotion: 'happy',
        questionVisual: getPath('mutlu-kiz.jpg'), // Center Image
        options: ['happy', 'angry', 'sad', 'scared'] // Emoji keys
    },
    {
        id: 2,
        type: 'identify-emoji',
        correctEmotion: 'angry',
        questionVisual: getPath('ofkeli-cocuk-2.jpg'),
        options: ['happy', 'surprised', 'angry', 'bored']
    },
    {
        id: 3,
        type: 'identify-emoji',
        correctEmotion: 'sad',
        questionVisual: getPath('uzgun-cocuk.png'),
        options: ['happy', 'sad', 'surprised', 'angry']
    },
    {
        id: 4,
        type: 'identify-emoji',
        correctEmotion: 'surprised',
        questionVisual: getPath('saskin-cocuk.png'),
        options: ['bored', 'surprised', 'sad', 'scared']
    },
    {
        id: 5,
        type: 'identify-emoji',
        correctEmotion: 'scared',
        questionVisual: getPath('korkmus-cocuk.png'),
        options: ['happy', 'scared', 'bored', 'sad']
    },
    {
        id: 6,
        type: 'identify-emoji',
        correctEmotion: 'bored',
        questionVisual: getPath('bored-kid.jpg'),
        options: ['bored', 'angry', 'surprised', 'happy']
    },

    // --- TYPE 2: Show Emoji, Pick Image (Who is X?) ---
    {
        id: 7,
        type: 'find-image',
        correctEmotion: 'angry', // Question is "Which one is Angry?" (Shows Angry Icon)
        questionVisual: emotions.angry.icon, 
        options: [
            { emotion: 'angry', img: getPath('ofkeli-cocuk.jpg') },
            { emotion: 'happy', img: getPath('mutlu-kiz.jpg') },
            { emotion: 'sad', img: getPath('uzgun-cocuk-2.jpg') },
            { emotion: 'surprised', img: getPath('korkmus-saskin-cocuk.png') }
        ]
    },
    {
        id: 8,
        type: 'find-image',
        correctEmotion: 'happy',
        questionVisual: emotions.happy.icon,
        options: [
            { emotion: 'happy', img: getPath('mutlu-kiz.jpg') },
            { emotion: 'bored', img: getPath('bored-kid.jpg') },
            { emotion: 'scared', img: getPath('korkmus-cocuk.png') },
            { emotion: 'angry', img: getPath('ofkeli-cocuk-2.jpg') }
        ]
    },
    {
        id: 9,
        type: 'find-image',
        correctEmotion: 'sad',
        questionVisual: emotions.sad.icon,
        options: [
            { emotion: 'surprised', img: getPath('saskin-cocuk.png') },
            { emotion: 'happy', img: getPath('mutlu-kiz.jpg') },
            { emotion: 'sad', img: getPath('uzgun-cocuk.png') },
            { emotion: 'angry', img: getPath('ofkeli-cocuk.jpg') }
        ]
    }
];

let currentQuestionIndex = 0;
let isTransitioning = false;

// DOM Elements
const mainScreen = document.getElementById('main-screen');
const gameScreen = document.getElementById('game-screen');
const modal = document.getElementById('success-modal');
const questionVisualContainer = document.getElementById('emotion-image'); // Reusing ID but logic changes
const optionsContainer = document.getElementById('options-container');
const nextBtn = document.getElementById('next-btn');
const gameContentArea = document.getElementById('game-content-area');
const questionText = document.querySelector('.question-text');

// Navigation Functions
function startGame() {
    mainScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    loadQuestion(0);
}

function goHome() {
    gameScreen.classList.add('hidden');
    mainScreen.classList.remove('hidden');
    closeModal();
    currentQuestionIndex = 0;
}

function closeModal() {
    modal.classList.remove('active');
}

// Game Logic
function loadQuestion(index) {
    gameContentArea.classList.remove('fade-out');
    gameContentArea.classList.add('fade-in');
    
    if (index >= questions.length) {
        currentQuestionIndex = 0;
        index = 0;
    } else {
        currentQuestionIndex = index;
    }

    const data = questions[index];
    
    // 1. Setup the Question Visual (Center)
    questionVisualContainer.innerHTML = '';
    questionVisualContainer.className = 'image-container'; // reset class
    
    if (data.type === 'identify-emoji') {
        // Center is a Photo
        const img = document.createElement('img');
        img.src = data.questionVisual;
        img.className = 'center-question-img';
        questionVisualContainer.appendChild(img);
        questionText.innerText = "Bu yüz nasıl hissediyor?";
    } else {
        // Center is an Emoji
        questionVisualContainer.innerText = data.questionVisual;
        questionVisualContainer.classList.add('emoji-center');
        questionText.innerText = "Hangisi bu duygu?";
    }
    
    // 2. Setup Options
    optionsContainer.innerHTML = '';
    
    // Shuffle options
    let shuffledOptions = [...data.options].sort(() => Math.random() - 0.5); 
    
    shuffledOptions.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        
        if (data.type === 'identify-emoji') {
            // Options are Emojis (opt is string key like 'happy')
            btn.innerText = emotions[opt].icon;
            btn.classList.add('emoji-btn');
            btn.onclick = () => checkAnswer(opt, data.correctEmotion, btn);
        } else {
            // Options are Images (opt is object {emotion, img})
            const optImg = document.createElement('img');
            optImg.src = opt.img;
            optImg.className = 'option-image';
            btn.appendChild(optImg);
            btn.classList.add('image-btn');
            btn.onclick = () => checkAnswer(opt.emotion, data.correctEmotion, btn);
        }
        
        optionsContainer.appendChild(btn);
    });
}

function checkAnswer(selectedEmotion, correctEmotion, btnElement) {
    if (selectedEmotion === correctEmotion) {
        showSuccessModal();
    } else {
        // Shake animation
        btnElement.style.animation = 'shake 0.5s';
        setTimeout(() => {
            btnElement.style.animation = 'none';
        }, 500);
    }
}

function showSuccessModal() {
    modal.classList.add('active');
    nextBtn.innerText = "Sıradaki Soru";
}

function nextQuestion() {
    if (isTransitioning) return;
    isTransitioning = true;

    nextBtn.innerText = "Yükleniyor...";
    
    setTimeout(() => {
        closeModal();
        gameContentArea.classList.remove('fade-in');
        gameContentArea.classList.add('fade-out');

        setTimeout(() => {
            loadQuestion(currentQuestionIndex + 1);
            isTransitioning = false;
        }, 500);

    }, 800);
}