// --- OYUN VERİLERİ VE DURUM YÖNETİMİ ---

let gameState = {
    isPlaying: false,
    isMuted: false,
    level: 1,
    currentQuestion: null
};

const objects = ['🍎', '🍌', '⭐', '⚽', '🚗', '🐱', '🍪'];

// --- SES YÖNETİMİ ---
const audioFiles = {
    more: new Audio('./assets/fazla.mp3'),
    less: new Audio('./assets/az.mp3'),
    match: new Audio('./assets/esit.mp3'),
    wrong: new Audio('./assets/tryAgain.mp3'),
    correct: new Audio('./assets/tebrikler.mp3')
};

// Cızırtıyı önlemek için o an çalan sesi takip ediyoruz
let currentPlayingAudio = null;

function playSound(name) {
    if (gameState.isMuted) return;

    // Eğer şu an çalan bir ses varsa, onu durdur ve başa sar
    if (currentPlayingAudio) {
        currentPlayingAudio.pause();
        currentPlayingAudio.currentTime = 0;
    }

    // Hangi sesin çalınacağını belirle
    let soundName = name;
    if (name === 'match-equal') soundName = 'match';
    if (name === 'match-more') soundName = 'more';
    if (name === 'match-less') soundName = 'less';

    const sound = audioFiles[soundName];
    
    if (sound) {
        currentPlayingAudio = sound; // Yeni sesi aktif ses olarak işaretle
        
        // Promise yapısı ile hatasız oynatma girişimi
        const playPromise = sound.play();
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                console.warn("Ses oynatma engellendi (Kullanıcı etkileşimi bekleniyor):", error);
            });
        }
    }
}

function toggleMute() {
    gameState.isMuted = !gameState.isMuted;
    updateAudioUI();
    saveState();
    
    // Sessize alındıysa çalan sesi sustur
    if (gameState.isMuted && currentPlayingAudio) {
        currentPlayingAudio.pause();
    }
}

function playCurrentQuestionAudio() {
    if (gameState.isMuted) return;
    if (!gameState.currentQuestion) return;
    
    // Küçük bir gecikme ile seslerin karışmasını/cızırtıyı önle
    setTimeout(() => {
        playSound(gameState.currentQuestion.type);
    }, 100);
}

function updateAudioUI() {
    const btn = document.getElementById('btn-sound');
    if (gameState.isMuted) {
        btn.innerText = '🔇';
        btn.classList.add('muted');
    } else {
        btn.innerText = '🔊';
        btn.classList.remove('muted');
    }
}

// --- BAŞLANGIÇ ---

document.addEventListener('DOMContentLoaded', () => {
    loadState();
});

function loadState() {
    const savedState = localStorage.getItem('artorithmGameData_v4'); // v4'e güncellendi
    if (savedState) {
        gameState = JSON.parse(savedState);
    }
    updateAudioUI();

    if (gameState.isPlaying) {
        showScreen('game-screen');
        if (!gameState.currentQuestion) {
            generateLevel();
        } else {
            renderLevel(false); 
        }
    } else {
        showScreen('menu-screen');
    }
}

function saveState() {
    localStorage.setItem('artorithmGameData_v4', JSON.stringify(gameState));
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// --- OYUN MANTIĞI ---

function startGame() {
    gameState.isPlaying = true;
    gameState.level = 1;
    gameState.currentQuestion = null;
    saveState();
    showScreen('game-screen');
    generateLevel();
}

function goHome() {
    gameState.isPlaying = false;
    saveState();
    showScreen('menu-screen');
}

// YENİ SEVİYE OLUŞTURMA ALGORİTMASI (Pedagojik Zorluk Ayarlı)
function generateLevel() {
    const object = objects[Math.floor(Math.random() * objects.length)];
    
    const rand = Math.random();
    let qData = {};

    // Nesne sayısı her zaman 1 ile 5 arasında olacak
    const MIN_COUNT = 1;
    const MAX_COUNT = 5;

    if (rand < 0.6) {
        // --- KLASİK SEÇMELİ (AZ / ÇOK) ---
        const type = rand < 0.3 ? 'more' : 'less';
        
        // Zorluk Seviyesine Göre Fark Ayarı (Difficulty Scaling)
        // Seviye düşükse fark BÜYÜK (Kolay), seviye yüksekse fark KÜÇÜK (Zor)
        let minDiff;
        if (gameState.level <= 3) minDiff = 3;      // Çok Kolay (Fark en az 3)
        else if (gameState.level <= 7) minDiff = 2; // Orta (Fark en az 2)
        else minDiff = 1;                           // Zor (Fark 1 olabilir)

        let count1, count2;
        let valid = false;
        let attempts = 0;

        // Uygun farkı bulana kadar dene
        while (!valid && attempts < 100) {
            count1 = Math.floor(Math.random() * MAX_COUNT) + MIN_COUNT;
            count2 = Math.floor(Math.random() * MAX_COUNT) + MIN_COUNT;
            
            const diff = Math.abs(count1 - count2);
            
            // Eşit olmasın VE belirlenen minDiff kuralına uysun
            if (count1 !== count2 && diff >= minDiff) {
                valid = true;
            }
            attempts++;
        }
        
        // Eğer döngüde uygun sayı bulunamazsa (çok nadir), varsayılan ata
        if (!valid) { count1 = 1; count2 = 4; }

        qData = { type: type, object: object, leftCount: count1, rightCount: count2 };

    } else {
        // --- SÜRÜKLE BIRAK (MATCH) ---
        
        // Soru tipini belirle
        let subType = 'match-equal';
        const matchRand = Math.random();
        if (matchRand > 0.4 && matchRand < 0.75) subType = 'match-more';
        if (matchRand >= 0.75) subType = 'match-less';

        // Hedef sayıyı belirle (1-5 arası)
        // Soru tipine göre mantıksız hedefleri engelle
        // Örn: "Daha azı bul" sorusu için hedef 1 olamaz (1'den az nesne yok)
        let targetCount;
        
        if (subType === 'match-equal') {
            targetCount = Math.floor(Math.random() * MAX_COUNT) + MIN_COUNT; // 1-5
        } else if (subType === 'match-more') {
            targetCount = Math.floor(Math.random() * (MAX_COUNT - 1)) + MIN_COUNT; // 1-4 (5 olamaz çünkü 5'ten fazla yok)
        } else if (subType === 'match-less') {
            targetCount = Math.floor(Math.random() * (MAX_COUNT - 1)) + 2; // 2-5 (1 olamaz çünkü 1'den az yok)
        }

        let correctOption, wrongOption1, wrongOption2;

        // Seçenekleri Türet
        if (subType === 'match-equal') {
            correctOption = targetCount;
            wrongOption1 = generateWrongOption(targetCount, [], MAX_COUNT);
            wrongOption2 = generateWrongOption(targetCount, [wrongOption1], MAX_COUNT);
        } 
        else if (subType === 'match-more') {
            // Hedeften büyük bir sayı (Doğru)
            correctOption = randomInt(targetCount + 1, MAX_COUNT);
            // Hedeften küçük veya eşit sayılar (Yanlış)
            wrongOption1 = randomInt(MIN_COUNT, targetCount);
            wrongOption2 = randomInt(MIN_COUNT, targetCount);
            // Yanlışlar aynı olmasın
            while(wrongOption2 === wrongOption1) wrongOption2 = randomInt(MIN_COUNT, targetCount);
        } 
        else if (subType === 'match-less') {
            // Hedeften küçük bir sayı (Doğru)
            correctOption = randomInt(MIN_COUNT, targetCount - 1);
            // Hedeften büyük veya eşit sayılar (Yanlış)
            wrongOption1 = randomInt(targetCount, MAX_COUNT);
            wrongOption2 = randomInt(targetCount, MAX_COUNT);
            while(wrongOption2 === wrongOption1) wrongOption2 = randomInt(targetCount, MAX_COUNT);
        }

        let options = [correctOption, wrongOption1, wrongOption2].sort(() => Math.random() - 0.5);

        qData = {
            type: subType,
            object: object,
            targetCount: targetCount,
            options: options
        };
    }

    gameState.currentQuestion = qData;
    saveState();
    renderLevel(true);
}

// Yardımcı Fonksiyonlar
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateWrongOption(target, excludes, max) {
    let opt;
    do {
        opt = Math.floor(Math.random() * max) + 1;
    } while (opt === target || excludes.includes(opt));
    return opt;
}

function renderLevel(shouldPlaySound = true) {
    const q = gameState.currentQuestion;
    const contentDiv = document.getElementById('game-content');
    const questionText = document.getElementById('question-text');
    document.getElementById('level-indicator').innerText = gameState.level;

    contentDiv.innerHTML = '';
    document.getElementById('success-modal').classList.remove('active');

    if (shouldPlaySound) playCurrentQuestionAudio();

    // MATCH TİPLERİ (Sürükle Bırak)
    if (q.type.startsWith('match')) {
        let textHTML = "";
        
        if (q.type === 'match-equal') 
            textHTML = `Bu gruba <span style="color:#2ECC71">EŞİT</span> olanı kutuya taşı!`;
        else if (q.type === 'match-more')
            textHTML = `Bu gruptan daha <span style="color:#FF9F43">FAZLA</span> olanı kutuya taşı!`;
        else if (q.type === 'match-less')
            textHTML = `Bu gruptan daha <span style="color:#74B9FF">AZ</span> olanı kutuya taşı!`;

        questionText.innerHTML = textHTML;

        let optionsHTML = '';
        q.options.forEach((optCount, index) => {
            let objHtml = '';
            // Grid yapısını sayıya göre dinamik ayarlayabiliriz ama 1-5 arası için standart yeterli
            for(let i=0; i<optCount; i++) objHtml += `<div>${q.object}</div>`;
            
            optionsHTML += `
                <div class="draggable-card" draggable="true" id="drag-${index}" 
                     data-count="${optCount}" 
                     ondragstart="drag(event)">
                     <div class="objects-grid" style="font-size:1.8rem; gap:4px;">${objHtml}</div>
                </div>
            `;
        });

        let targetObjHtml = '';
        for(let i=0; i<q.targetCount; i++) targetObjHtml += `<div>${q.object}</div>`;

        contentDiv.innerHTML = `
            <div class="match-container">
                <div class="drop-zone" ondrop="drop(event)" ondragover="allowDrop(event)">
                    <div class="target-objects" style="font-size:1.8rem; display:flex; gap:5px; flex-wrap:wrap; justify-content:center;">${targetObjHtml}</div>
                    <div style="margin-top:10px; font-size:0.9rem; color:#888; font-weight:bold;">Buraya bırak</div>
                </div>
                <div class="draggable-options">
                    ${optionsHTML}
                </div>
            </div>
        `;

    } 
    // SEÇMELİ TİPLER (Tıklama)
    else {
        const color = q.type === 'more' ? '#FF9F43' : '#74B9FF';
        const word = q.type === 'more' ? 'FAZLA' : 'AZ';
        questionText.innerHTML = `Hangisinde daha <span style="color:${color}">${word}</span> var?`;

        let leftHtml = '', rightHtml = '';
        for(let i=0; i<q.leftCount; i++) leftHtml += `<div class="object-item">${q.object}</div>`;
        for(let i=0; i<q.rightCount; i++) rightHtml += `<div class="object-item">${q.object}</div>`;

        contentDiv.innerHTML = `
            <div class="options-container" style="display:flex; gap:15px; height:100%; width:100%;">
                <div class="option-card" onclick="checkClickAnswer('left', this)">
                    <div class="objects-grid">${leftHtml}</div>
                </div>
                <div class="option-card" onclick="checkClickAnswer('right', this)">
                    <div class="objects-grid">${rightHtml}</div>
                </div>
            </div>
        `;
    }
}

// --- KONTROLLER (Aynı kaldı, sadece PlaySound çağrıları güncellendi) ---

function checkClickAnswer(side, element) {
    const q = gameState.currentQuestion;
    let isCorrect = false;

    if (q.type === 'more') {
        if ((side === 'left' && q.leftCount > q.rightCount) || (side === 'right' && q.rightCount > q.leftCount)) isCorrect = true;
    } else if (q.type === 'less') {
        if ((side === 'left' && q.leftCount < q.rightCount) || (side === 'right' && q.rightCount < q.leftCount)) isCorrect = true;
    }

    handleResult(isCorrect, element);
}

function allowDrop(ev) {
    ev.preventDefault();
    ev.currentTarget.classList.add('drag-over');
}

function drag(ev) {
    ev.dataTransfer.setData("text", ev.target.id);
    ev.dataTransfer.setData("count", ev.target.dataset.count);
    ev.target.classList.add('dragging');
}

function drop(ev) {
    ev.preventDefault();
    const dropZone = ev.currentTarget;
    dropZone.classList.remove('drag-over');
    
    const draggedId = ev.dataTransfer.getData("text");
    const draggedCount = parseInt(ev.dataTransfer.getData("count"));
    const draggedElement = document.getElementById(draggedId);

    if (draggedElement) draggedElement.classList.remove('dragging');

    const q = gameState.currentQuestion;
    const target = q.targetCount;
    let isCorrect = false;

    if (q.type === 'match-equal') {
        if (draggedCount === target) isCorrect = true;
    } 
    else if (q.type === 'match-more') {
        if (draggedCount > target) isCorrect = true;
    } 
    else if (q.type === 'match-less') {
        if (draggedCount < target) isCorrect = true;
    }

    if (isCorrect) {
        dropZone.innerHTML = ''; 
        dropZone.appendChild(draggedElement);
        draggedElement.style.boxShadow = 'none';
        draggedElement.style.border = 'none';
        handleResult(true, null);
    } else {
        handleResult(false, draggedElement);
    }
}

function handleResult(isCorrect, element) {
    if (isCorrect) {
        setTimeout(() => {
            playSound('correct');
            document.getElementById('success-modal').classList.add('active');
        }, 300);
    } else {
        playSound('wrong');
        if (element) {
            element.classList.add('error');
            setTimeout(() => {
                element.classList.remove('error');
            }, 1000);
        }
    }
}

function replayLevel() {
    document.getElementById('success-modal').classList.remove('active');
    renderLevel(true);
}

function nextLevel() {
    document.getElementById('success-modal').classList.remove('active');
    gameState.level++;
    generateLevel();
}