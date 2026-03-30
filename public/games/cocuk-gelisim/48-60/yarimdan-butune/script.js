// OYUN VERİLERİ
const levels = [
    {
        type: 'daire',
        name: 'Daire',
        targetClass: 'target-circle',
        parts: [
            { class: 'circle-left', id: 'p1', correctX: -50 },
            { class: 'circle-right', id: 'p2', correctX: 50 }
        ]
    },
    {
        type: 'kare',
        name: 'Kare',
        targetClass: 'target-square',
        parts: [
            { class: 'square-left', id: 'p3', correctX: -50 },
            { class: 'square-right', id: 'p4', correctX: 50 }
        ]
    },
    {
        type: 'ucgen',
        name: 'Üçgen',
        targetClass: 'target-triangle',
        parts: [
            { class: 'triangle-left', id: 'p5', correctX: -50 },
            { class: 'triangle-right', id: 'p6', correctX: 50 }
        ]
    },
    {
        type: 'dikdortgen',
        name: 'Dikdörtgen',
        targetClass: 'target-rect',
        parts: [
            { class: 'rect-left', id: 'p7', correctX: -70 },
            { class: 'rect-right', id: 'p8', correctX: 70 }
        ]
    },
 
    {
        type: 'yamuk',
        name: 'Yamuk',
        targetClass: 'target-trapezoid',
        parts: [
            { class: 'trapezoid-left', id: 'p13', correctX: -60 },
            { class: 'trapezoid-right', id: 'p14', correctX: 60 }
        ]
    },
    {
        type: 'altigen',
        name: 'Altıgen',
        targetClass: 'target-hexagon',
        parts: [
            { class: 'hexagon-left', id: 'p15', correctX: -50 },
            { class: 'hexagon-right', id: 'p16', correctX: 50 }
        ]
    },
    {
        type: 'x',
        name: 'X',
        targetClass: 'target-X',
        parts: [
            { class: 'x-left', id: 'p17', correctX: -50 },
            { class: 'x-right', id: 'p18', correctX: 50 }
        ]
    }
];
// DEĞİŞKENLER
let currentLevelIndex = 0;
let placedPieces = 0;
let isMuted = false;
let volume = 0.5;

// DOM ELEMENTLERİ
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const startBtn = document.getElementById('start-btn');
const homeBtn = document.getElementById('home-btn');
const soundBtn = document.getElementById('sound-btn');
const volumeSlider = document.getElementById('volume-slider');
const piecesContainer = document.getElementById('pieces-container');
const targetShape = document.getElementById('target-shape');
const questionText = document.getElementById('question-text');
const successPopup = document.getElementById('success-popup');
const nextBtn = document.getElementById('next-btn');
const repeatBtn = document.getElementById('repeat-btn');
const transitionOverlay = document.getElementById('transition-overlay');

// BAŞLANGIÇ
document.addEventListener('DOMContentLoaded', () => {
    startBtn.addEventListener('click', startGame);
    homeBtn.addEventListener('click', goHome);

    // Ses Kontrolleri
    soundBtn.addEventListener('click', toggleMute);
    volumeSlider.addEventListener('input', (e) => {
        volume = e.target.value;
        if (volume > 0 && isMuted) toggleMute();
        if (volume == 0) isMuted = true;
        updateSoundIcon();
    });

    nextBtn.addEventListener('click', loadNextQuestionWithAnimation);
    repeatBtn.addEventListener('click', () => {
        successPopup.classList.add('hidden');
        loadLevel(currentLevelIndex);
    });
});

// EKRAN YÖNETİMİ
function startGame() {
    menuScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    currentLevelIndex = 0;
    loadLevel(0);
}

function goHome() {
    gameScreen.classList.add('hidden');
    menuScreen.classList.remove('hidden');
    successPopup.classList.add('hidden');
}

// SEVİYE YÜKLEME
function loadLevel(index) {
    const level = levels[index];
    placedPieces = 0;
    
    questionText.textContent = "Hadi " + level.name + " yapalım!";
    targetShape.className = level.targetClass;
    
    // FIX: Clear the target shape to remove pieces from the previous level
    targetShape.innerHTML = ''; 
    
    // Clear the bottom container
    piecesContainer.innerHTML = '';
    
    // Shuffle and create new parts
    const parts = [...level.parts].sort(() => Math.random() - 0.5);

    parts.forEach(part => {
        const el = document.createElement('div');
        el.className = `shape-piece ${part.class}`;
        el.id = part.id;
        el.dataset.correctX = part.correctX;
        
        piecesContainer.appendChild(el);
        makeDraggable(el);
    });
}

// SÜRÜKLE BIRAK MANTIĞI
function makeDraggable(element) {
    let startX, startY;
    let isDragging = false;

    const startDrag = (e) => {
        if (element.classList.contains('placed')) return;

        isDragging = true;
        element.classList.add('dragging');

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        const rect = element.getBoundingClientRect();

        // Elementi 'fixed' pozisyona geçiriyoruz ki serbestçe sürüklensin
        startX = clientX - rect.left;
        startY = clientY - rect.top;

        element.style.position = 'fixed';
        element.style.left = rect.left + 'px';
        element.style.top = rect.top + 'px';
        element.style.zIndex = 1000;

        // Marginleri sıfırla ki pozisyon kaymasın
        element.style.margin = 0;
    };

    const moveDrag = (e) => {
        if (!isDragging) return;
        e.preventDefault();

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        element.style.left = (clientX - startX) + 'px';
        element.style.top = (clientY - startY) + 'px';
    };

    const endDrag = (e) => {
        if (!isDragging) return;
        isDragging = false;
        element.classList.remove('dragging');
        element.style.zIndex = '';

        checkDrop(element);
    };

    element.addEventListener('mousedown', startDrag);
    element.addEventListener('touchstart', startDrag, {
        passive: false
    });

    window.addEventListener('mousemove', moveDrag);
    window.addEventListener('touchmove', moveDrag, {
        passive: false
    });

    window.addEventListener('mouseup', endDrag);
    window.addEventListener('touchend', endDrag);
}

function checkDrop(element) {
    const targetRect = targetShape.getBoundingClientRect();
    const elemRect = element.getBoundingClientRect();
    const elemCenter = {
        x: elemRect.left + elemRect.width / 2,
        y: elemRect.top + elemRect.height / 2
    };

    const targetCenter = {
        x: targetRect.left + targetRect.width / 2,
        y: targetRect.top + targetRect.height / 2
    };

    // Yakınlık kontrolü (100px)
    const distance = Math.hypot(elemCenter.x - targetCenter.x, elemCenter.y - targetCenter.y);

    if (distance < 100) {
        snapToTarget(element, targetCenter);
    } else {
        resetPosition(element);
    }
}

function snapToTarget(element, targetCenter) {
    const correctOffsetX = parseInt(element.dataset.correctX);

    // 1. Move the piece INSIDE the target container in the DOM
    targetShape.appendChild(element);

    // 2. Set position to Absolute so it snaps relative to the box, not the screen
    element.style.position = 'absolute';

    // 3. Align vertically to cover the top border (-3px assumes 3px border)
    element.style.top = '-3px';

    // 4. Align horizontally based on whether it's the Left or Right piece
    if (correctOffsetX < 0) {
        // Left Piece
        element.style.left = '-3px';
        element.style.right = 'auto'; // Clear any conflicting styles
    } else {
        // Right Piece
        element.style.right = '-3px';
        element.style.left = 'auto'; // Clear any conflicting styles
    }

    // 5. Finalize
    element.classList.add('placed');
    element.style.transform = 'none'; // Ensure no scaling remains
    element.style.margin = '0';

    playSound('snap');
    placedPieces++;

    if (placedPieces === 2) {
        setTimeout(showSuccess, 500);
    }
}

function resetPosition(element) {
    // Parçalar kutusuna (Flexbox akışına) geri döndür
    element.style.position = 'relative';
    element.style.left = 'auto';
    element.style.top = 'auto';
    element.style.margin = ''; // Margin varsa temizle
    // DOM'da en sona atarak sırayı bozmamak için append yerine sadece stil resetliyoruz
    // Ancak flex order karışmaması için appendChild yapmıyoruz, zaten yeri orası.
}

// OYUN AKIŞI
function showSuccess() {
    playSound('win');
    successPopup.classList.remove('hidden');
    if (currentLevelIndex === levels.length - 1) {
        nextBtn.textContent = "Başa Dön";
    } else {
        nextBtn.textContent = "Sonraki Soru";
    }
}

function loadNextQuestionWithAnimation() {
    const originalText = nextBtn.textContent;
    nextBtn.textContent = "Yükleniyor...";
    nextBtn.disabled = true;

    setTimeout(() => {
        successPopup.classList.add('hidden');
        nextBtn.textContent = originalText;
        nextBtn.disabled = false;

        transitionOverlay.classList.add('active');

        setTimeout(() => {
            if (currentLevelIndex < levels.length - 1) {
                currentLevelIndex++;
            } else {
                currentLevelIndex = 0;
            }
            loadLevel(currentLevelIndex);

            setTimeout(() => {
                transitionOverlay.classList.remove('active');
            }, 100);

        }, 500);

    }, 1000);
}

// SES YÖNETİMİ
function toggleMute() {
    isMuted = !isMuted;
    updateSoundIcon();
}

function updateSoundIcon() {
    const icon = soundBtn.querySelector('i');
    if (isMuted || volume == 0) {
        icon.className = 'fa-solid fa-volume-xmark';
    } else {
        icon.className = 'fa-solid fa-volume-high';
    }
}

function playSound(type) {
    if (isMuted || volume <= 0) return;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    if (type === 'snap') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(volume * 0.5, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'win') {
        osc.type = 'triangle';
        const now = ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.frequency.value = freq;
            osc2.start(now + i * 0.1);
            gain2.gain.setValueAtTime(volume * 0.3, now + i * 0.1);
            gain2.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);
            osc2.stop(now + i * 0.1 + 0.3);
        });
    }
}