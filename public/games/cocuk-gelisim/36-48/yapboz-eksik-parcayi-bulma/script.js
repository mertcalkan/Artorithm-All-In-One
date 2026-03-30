document.addEventListener('DOMContentLoaded', () => {
    // --- Veri Yapısı ---
    // Dosya yolları "./assets/" klasörüne göre ayarlandı.
    const gameData = [
        {
            id: 1,
            // Soru görseli (Eksik parçalı hali)
            mainImageSrc: './assets/soru_a.png',
            holeStyle: { top: '0%', left: '0%', width: '0%', height: '0%', opacity: '0' },
            options: [
                { imgSrc: './assets/secenek_a_1.png', isCorrect: false },
                { imgSrc: './assets/secenek_a_2.png', isCorrect: false },
                { imgSrc: './assets/cevap_a.png', isCorrect: true } // Doğru Cevap
            ],
            // Renk sırası
            optionColors: ['wrapper-blue', 'wrapper-orange', 'wrapper-purple']
        },
        {
            id: 2,
            mainImageSrc: './assets/soru_b.png',
            holeStyle: { top: '0%', left: '0%', width: '0%', height: '0%', opacity: '0' },
            options: [
                { imgSrc: './assets/secenek_b_1.png', isCorrect: false },
                { imgSrc: './assets/cevap_b.png', isCorrect: true }, // Doğru Cevap
                { imgSrc: './assets/secenek_b_3.png', isCorrect: false }
            ],
            optionColors: ['wrapper-purple', 'wrapper-blue', 'wrapper-orange']
        }
    ];

    // --- Durum Değişkenleri ---
    let currentQuestionIndex = 0;
    let isSoundOn = true;
    let volumeLevel = 0.5;
    let isTransitioning = false;

    // --- DOM Elementleri ---
    const mainMenu = document.getElementById('main-menu');
    const gameScreen = document.getElementById('game-screen');
    const startBtn = document.getElementById('start-game-btn');
    const backBtn = document.getElementById('back-to-menu-btn');
    
    const soundToggleBtn = document.getElementById('sound-toggle-btn');
    const soundIcon = document.getElementById('sound-icon');
    const volumeSlider = document.getElementById('volume-slider');
    
    const currentMainImage = document.getElementById('current-main-image');
    const missingPieceHole = document.getElementById('missing-piece-hole');
    const optionsContainer = document.getElementById('options-container');
    const feedbackText = document.getElementById('feedback-text'); // YENİ
    
    const successPopup = document.getElementById('success-popup');
    const repeatBtn = document.getElementById('repeat-btn');
    const nextQuestionBtn = document.getElementById('next-question-btn');

    const audioSoru = document.getElementById('audio-soru');
    const audioAferin = document.getElementById('audio-aferin');
    const audioTebrikler = document.getElementById('audio-tebrikler');
    const audioTryAgain = document.getElementById('audio-try-again'); // YENİ

    const successAudios = [audioAferin, audioTebrikler];
    const allAudios = [audioSoru, audioAferin, audioTebrikler, audioTryAgain]; // YENİ: Ses kontrol listesi

    // --- Ses Kontrol Fonksiyonları ---
    function updateSoundControls() {
        if (isSoundOn) {
            soundIcon.className = volumeLevel > 0 ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
            volumeSlider.classList.remove('hidden');
        } else {
            soundIcon.className = 'fa-solid fa-volume-off';
            volumeSlider.classList.add('hidden');
            stopAllAudio();
        }
        
        allAudios.forEach(audio => {
            audio.volume = isSoundOn ? volumeLevel : 0;
        });
    }

    function stopAllAudio() {
        allAudios.forEach(audio => {
            audio.pause();
            audio.currentTime = 0;
        });
    }

    function playQuestionAudio() {
        if (isSoundOn && volumeLevel > 0) {
            stopAllAudio();
            audioSoru.play().catch(e => console.log("Otomatik oynatma engellendi:", e));
        }
    }

    function playSuccessAudio() {
        if (isSoundOn && volumeLevel > 0) {
             stopAllAudio();
            const randomAudio = successAudios[Math.floor(Math.random() * successAudios.length)];
            randomAudio.play().catch(e => console.log("Ses çalma hatası:", e));
        }
    }

    // YENİ: Yanlış cevap sesi çalma (Çakışmayı önleyen mantık)
    function playTryAgainAudio() {
        if (isSoundOn && volumeLevel > 0) {
            // Sesi başa sarıp tekrar oynatıyoruz, böylece hızlı tıklamalarda takılmaz
            audioTryAgain.currentTime = 0; 
            audioTryAgain.play().catch(e => console.log("Hata sesi çalınamadı:", e));
        }
    }

    // --- Oyun Mantığı ---

    function loadQuestion(index) {
        isTransitioning = false;
        const data = gameData[index];

        // Yeni soru yüklenince geri bildirimi gizle
        feedbackText.classList.add('hidden'); 

        // Ana resmi ayarla
        currentMainImage.style.backgroundImage = `url('${data.mainImageSrc}')`;

        // Deliği ayarla
        Object.assign(missingPieceHole.style, data.holeStyle);

        optionsContainer.innerHTML = '';
        
        // Seçenekleri oluştur
        data.options.forEach((option, i) => {
            // 1. Dış sarıcı (Wrapper)
            const wrapperElement = document.createElement('div');
            wrapperElement.classList.add('option-wrapper');

            // 2. Parça Görseli
            const optionPiece = document.createElement('div');
            optionPiece.classList.add('option-piece');
            optionPiece.style.backgroundImage = `url('${option.imgSrc}')`;
            
            wrapperElement.appendChild(optionPiece);

            // 3. Tıklama Olayı
            wrapperElement.addEventListener('click', () => checkAnswer(option.isCorrect));
            
            optionsContainer.appendChild(wrapperElement);
        });

        playQuestionAudio();
    }

    function checkAnswer(isCorrect) {
        if (isTransitioning) return;

        if (isCorrect) {
            // Doğru cevapta hata mesajını gizle
            feedbackText.classList.add('hidden');
            handleCorrectAnswer();
        } else {
            // YENİ: Yanlış cevap davranışı
            feedbackText.classList.remove('hidden'); // Yazıyı göster
            playTryAgainAudio(); // Sesi çal
        }
    }

    function handleCorrectAnswer() {
        successPopup.classList.remove('hidden');
        playSuccessAudio();
    }

    function nextQuestionTransition() {
        if(isTransitioning) return;
        isTransitioning = true;

        const originalBtnText = nextQuestionBtn.innerHTML;
        nextQuestionBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Yükleniyor...';
        nextQuestionBtn.disabled = true;

        setTimeout(() => {
            successPopup.classList.add('hidden');
            currentQuestionIndex = (currentQuestionIndex + 1) % gameData.length;
            
            gameScreen.style.opacity = '0';
            setTimeout(() => {
                loadQuestion(currentQuestionIndex);
                gameScreen.style.opacity = '1';
                nextQuestionBtn.innerHTML = originalBtnText;
                nextQuestionBtn.disabled = false;
            }, 300);

        }, 1000);
    }

    // --- Event Listeners ---
    startBtn.addEventListener('click', () => {
        mainMenu.classList.remove('active');
        mainMenu.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        gameScreen.classList.add('active');
        currentQuestionIndex = 0;
        loadQuestion(currentQuestionIndex);
        updateSoundControls();
    });

    backBtn.addEventListener('click', () => {
        gameScreen.classList.remove('active');
        gameScreen.classList.add('hidden');
        mainMenu.classList.remove('hidden');
        mainMenu.classList.add('active');
        stopAllAudio();
        successPopup.classList.add('hidden');
    });

    soundToggleBtn.addEventListener('click', () => {
        isSoundOn = !isSoundOn;
        updateSoundControls();
    });

    volumeSlider.addEventListener('input', (e) => {
        volumeLevel = parseFloat(e.target.value);
        if (volumeLevel > 0 && !isSoundOn) isSoundOn = true;
        updateSoundControls();
    });

    repeatBtn.addEventListener('click', () => {
        successPopup.classList.add('hidden');
        loadQuestion(currentQuestionIndex);
    });

    nextQuestionBtn.addEventListener('click', nextQuestionTransition);

    updateSoundControls();
});