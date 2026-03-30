// --- OYUN VERİLERİ ---
// (Verilerdeki emojiler aynı olsa da, JavaScript'teki görsel ölçeklendirme 
// mantığı sayesinde ekranda biri büyük biri küçük görünecektir.)
const gameData = {
    length: [
        { emojis: ['🦒', '🦒'], correct: 0, text: 'Hangisi daha uzun?' },
        { emojis: ['📏', '📏'], correct: 1, text: 'Hangisi daha kısa?' },
        { emojis: ['🐍', '🐍'], correct: 0, text: 'Hangisi daha uzun?' },
        { emojis: ['✏️', '✏️'], correct: 1, text: 'Hangisi daha kısa?' }
    ],
    size: [
        { emojis: ['🐘', '🐘'], correct: 0, text: 'Hangisi daha büyük?' },
        { emojis: ['🐭', '🐭'], correct: 1, text: 'Hangisi daha küçük?' },
        { emojis: ['🍎', '🍎'], correct: 0, text: 'Hangisi daha büyük?' },
        { emojis: ['🐜', '🐜'], correct: 1, text: 'Hangisi daha küçük?' }
    ]
};

let currentQuestions = [];
let currentIndex = 0;
let isMuted = false;

// --- HTML ELEMENTLERİ ---
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const popupSuccess = document.getElementById('popup-overlay');
const popupFail = document.getElementById('popup-fail');
const loaderScreen = document.getElementById('loader-screen');
const soundBtn = document.querySelector('.game-sound');

// --- OYUN AKIŞ FONKSİYONLARI ---

function startGame(category) {
    if (category === 'mixed') {
        currentQuestions = shuffle([...gameData.length, ...gameData.size]);
    } else {
        currentQuestions = shuffle([...gameData[category]]);
    }
    
    currentIndex = 0;
    menuScreen.classList.remove('active');
    gameScreen.classList.add('active');
    
    renderQuestion();
}

function goHome() {
    gameScreen.classList.remove('active');
    menuScreen.classList.add('active');
    // Oyun ekranından çıkarken popupları gizle
    popupSuccess.classList.add('hidden');
    popupFail.classList.add('hidden');
}

function renderQuestion() {
    if (currentIndex >= currentQuestions.length) {
        // Tüm sorular bittiğinde ana menüye döndür
        goHome();
        return;
    }

    const task = currentQuestions[currentIndex];
    questionText.innerText = task.text;
    optionsContainer.innerHTML = '';

    // Emojileri ve doğru cevap durumunu eşleştirerek bir dizi oluşturuyoruz.
    // originalIndex, ekranda yerleri değişse bile hangisinin büyük/küçük 
    // olacağını belirlemek için kullanılıyor.
    let optionsWithMeta = [
        { emoji: task.emojis[0], isCorrect: task.correct === 0, originalIndex: 0 },
        { emoji: task.emojis[1], isCorrect: task.correct === 1, originalIndex: 1 }
    ];

    // Seçenekleri ekranda rastgele sırayla göstermek için karıştırıyoruz
    optionsWithMeta = shuffle(optionsWithMeta);

    optionsWithMeta.forEach((option) => {
        const btn = document.createElement('div');
        btn.classList.add('option-btn');

        // GÖRSEL ÖLÇEKLENDİRME MANTIĞI
        // İlk sıradaki nesne (originalIndex === 0) her zaman CSS ile büyütülür,
        // diğeri küçültülür. Bu sayede kullanıcı görsel bir fark görür
        // fakat JavaScript'in doğru/yanlış oyun mantığı hiç bozulmaz.
        if (option.originalIndex === 0) {
            btn.classList.add('option-large');
        } else {
            btn.classList.add('option-small');
        }

        // Emojiyi, CSS'te scale edebilmek için span içine alıyoruz
        btn.innerHTML = `<span class="emoji">${option.emoji}</span>`;
        
        btn.addEventListener('click', () => checkAnswer(option.isCorrect));
        optionsContainer.appendChild(btn);
    });
}

function checkAnswer(isCorrect) {
    if (isCorrect) {
        // Doğru cevap
        popupSuccess.classList.remove('hidden');
    } else {
        // Yanlış cevap
        popupFail.classList.remove('hidden');
    }
}

function handleNextClick() {
    popupSuccess.classList.add('hidden');
    currentIndex++;
    
    // Soru geçişi sırasında loader ekranı göster
    loaderScreen.classList.remove('hidden');
    setTimeout(() => {
        loaderScreen.classList.add('hidden');
        renderQuestion();
    }, 800);
}

function closeFailPopup() {
    popupFail.classList.add('hidden');
}

function repeatQuestion() {
    popupSuccess.classList.add('hidden');
    // Eğer ileride Text-to-Speech (sesli okuma) eklersen, okutma fonksiyonunu buraya çağırabilirsin.
}

function toggleMute() {
    isMuted = !isMuted;
    soundBtn.innerText = isMuted ? '🔇' : '🔊';
    // Gerçek ses efektleri eklendiğinde sesi açıp kapatma mantığı buraya entegre edilir.
}

// --- YARDIMCI FONKSİYONLAR ---

// Diziyi rastgele karıştıran Fisher-Yates algoritması
function shuffle(array) {
    let currentIndex = array.length, randomIndex;
    while (currentIndex != 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
    }
    return array;
}