// --- AYARLAR ---
const PARTS_CONFIG = ['head', 'torso', 'feet'];

const LEVELS = [
    { id: 'astronaut', name: 'Astronot', image: 'assets/astranoıut.jpg' },
    { id: 'athlete', name: 'Atlet', image: 'assets/athlete.jpg' },
    { id: 'baby', name: 'Bebek', image: 'assets/baby_full.png' },
    { id: 'baker', name: 'Fırıncı', image: 'assets/baker.jpg' },
    { id: 'scientist', name: 'Bilim Adamı', image: 'assets/bilimadami.jpg' },
    { id: 'chef', name: 'Aşçı', image: 'assets/chef.jpg' },
    { id: 'cleaner', name: 'Temizlikçi', image: 'assets/cleaner.jpg' },
    { id: 'detective', name: 'Dedektif', image: 'assets/detective.jpg' },
    { id: 'doctor', name: 'Doktor', image: 'assets/doktor.jpg' },
    { id: 'farmer', name: 'Çiftçi', image: 'assets/farmer.jpg' },
    { id: 'gardener', name: 'Bahçıvan', image: 'assets/gardener.jpg' },
    { id: 'hairdresser', name: 'Kuaför', image: 'assets/hairdresser.jpg' },
    { id: 'firefighter', name: 'İtfaiyeci', image: 'assets/itfaiyeci.jpg' },
    { id: 'woman', name: 'Kadın', image: 'assets/kadın.jpg' },
    { id: 'lawyer', name: 'Avukat', image: 'assets/lawyer.jpg' },
    { id: 'man', name: 'Adam', image: 'assets/man-image.png' },
    { id: 'teacher', name: 'Öğretmen', image: 'assets/ogretmen.jpg' }
];

let currentLevelIndex = 0;
let filledSlots = 0;

// --- DOM ELEMENTLERİ ---
const mainMenu = document.getElementById('main-menu');
const gameScreen = document.getElementById('game-screen');
const startBtn = document.getElementById('start-btn');
const returnBtn = document.getElementById('return-btn');
const sourceContainer = document.getElementById('source-container');
const targetContainer = document.getElementById('character-outline');
const questionTitle = document.getElementById('question-title');
const levelIndicator = document.getElementById('current-level');
const totalLevelsIndicator = document.getElementById('total-levels');

// Modal Elements
const successModal = document.getElementById('success-modal');
const modalMessageText = document.getElementById('modal-message-text');
const modalHomeBtn = document.getElementById('modal-home-btn');
const modalRetryBtn = document.getElementById('modal-retry-btn');
const modalNextBtn = document.getElementById('modal-next-btn');

// --- SAYFA YÜKLENDİĞİNDE (KAYIT KONTROLÜ) ---
window.addEventListener('load', () => {
    // Daha önce kaydedilmiş bir oyun var mı kontrol et
    const savedActive = localStorage.getItem('puzzle_game_active');
    
    if (savedActive === 'true') {
        const savedIndex = parseInt(localStorage.getItem('puzzle_game_index'));
        const savedLevels = JSON.parse(localStorage.getItem('puzzle_game_levels'));

        if (!isNaN(savedIndex) && savedLevels) {
            // 1. Sıralamayı geri yükle (Artık const LEVELS'in içini güncelliyoruz)
            LEVELS.length = 0;
            savedLevels.forEach(lvl => LEVELS.push(lvl));

            // 2. İndeksi ayarla
            currentLevelIndex = savedIndex;

            // 3. Arayüzü oyun ekranına getir
            mainMenu.classList.add('hidden');
            gameScreen.classList.remove('hidden');
            totalLevelsIndicator.innerText = LEVELS.length;

            // 4. Kaldığı yerden devam et
            loadLevel(currentLevelIndex);
        }
    }
});

// --- SAVE / LOAD YARDIMCI FONKSİYONLAR ---
function saveProgress() {
    localStorage.setItem('puzzle_game_active', 'true');
    localStorage.setItem('puzzle_game_index', currentLevelIndex);
    // Dizinin şu anki (karıştırılmış) halini kaydet
    localStorage.setItem('puzzle_game_levels', JSON.stringify(LEVELS));
}

function clearProgress() {
    localStorage.removeItem('puzzle_game_active');
    localStorage.removeItem('puzzle_game_index');
    localStorage.removeItem('puzzle_game_levels');
}

// --- BAŞLATMA VE NAVİGASYON ---
startBtn.addEventListener('click', () => {
    mainMenu.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    startGame();
});

returnBtn.addEventListener('click', goHome);

// Modal Button Actions
modalHomeBtn.addEventListener('click', () => {
    successModal.classList.add('hidden');
    goHome();
});

modalRetryBtn.addEventListener('click', () => {
    loadLevel(currentLevelIndex);
});

modalNextBtn.addEventListener('click', () => {
    loadNextLevel();
});

function goHome() {
    gameScreen.classList.add('hidden');
    mainMenu.classList.remove('hidden');
    successModal.classList.add('hidden');
    
    // Ana menüye dönüldüğünde kaydı sil (Yeni oyun sıfırdan başlasın)
    clearProgress();
}

function startGame() {
    LEVELS.sort(() => Math.random() - 0.5);

    currentLevelIndex = 0;
    totalLevelsIndicator.innerText = LEVELS.length;
    
    // Oyuna başlarken kaydet
    saveProgress();
    
    loadLevel(currentLevelIndex);
}

function loadNextLevel() {
    currentLevelIndex++;
    
    // Her seviye atlandığında kaydet
    saveProgress();
    
    loadLevel(currentLevelIndex);
}

function loadLevel(index) {
    filledSlots = 0;
    sourceContainer.innerHTML = '';
    targetContainer.innerHTML = '';
    
    // Hide Modal if open
    successModal.classList.add('hidden');
    
    // Reset Container Styles (Important for next level positioning)
    targetContainer.style = ''; 
    
    if (index >= LEVELS.length) {
        // End of game scenario
        questionTitle.innerText = "Tebrikler!";
        clearProgress(); // Oyun bittiğinde kaydı temizle
        return;
    }

    const currentCharacter = LEVELS[index];
    levelIndicator.innerText = index + 1;
    questionTitle.innerText = currentCharacter.name;

    // 1. Hedef Alanlarını Oluştur
    PARTS_CONFIG.forEach(partKey => {
        const slot = document.createElement('div');
        slot.classList.add('slot');
        slot.dataset.type = partKey; 
        
        slot.addEventListener('dragover', handleDragOver);
        slot.addEventListener('dragleave', handleDragLeave);
        slot.addEventListener('drop', handleDrop);

        targetContainer.appendChild(slot);
    });

    // 2. Parçaları Oluştur
    let pieces = [];
    PARTS_CONFIG.forEach(partKey => {
        const piece = document.createElement('div');
        piece.classList.add('piece');
        piece.draggable = true;
        piece.dataset.type = partKey;
        piece.dataset.imgSrc = currentCharacter.image; 
        piece.style.backgroundImage = `url('${currentCharacter.image}')`;

        piece.addEventListener('dragstart', handleDragStart);
        piece.addEventListener('touchstart', handleTouchStart, {passive: false});
        piece.addEventListener('touchmove', handleTouchMove, {passive: false});
        piece.addEventListener('touchend', handleTouchEnd);

        pieces.push(piece);
    });

    pieces.sort(() => Math.random() - 0.5);
    pieces.forEach(p => sourceContainer.appendChild(p));
}

// --- DRAG & DROP ---
function handleDragStart(e) {
    e.dataTransfer.setData('text/plain', e.target.dataset.type);
    e.dataTransfer.setData('img-src', e.target.dataset.imgSrc);
    e.target.id = 'dragging-element'; 
    e.target.classList.add('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    e.target.closest('.slot').classList.add('hovered');
}

function handleDragLeave(e) {
    e.target.closest('.slot').classList.remove('hovered');
}

function handleDrop(e) {
    e.preventDefault();
    const slot = e.target.closest('.slot');
    if(slot) slot.classList.remove('hovered');
    const draggedType = e.dataTransfer.getData('text/plain');
    const imgSrc = e.dataTransfer.getData('img-src');
    const draggedElement = document.getElementById('dragging-element');
    processMatch(slot, draggedType, imgSrc, draggedElement);
}

// --- TOUCH ---
let touchElement = null;
let touchClone = null;

function handleTouchStart(e) {
    e.preventDefault();
    touchElement = e.target;
    const touch = e.touches[0];
    touchClone = touchElement.cloneNode(true);
    touchClone.style.position = 'fixed';
    touchClone.style.width = '80px'; 
    touchClone.style.height = '80px';
    touchClone.style.opacity = '0.8';
    touchClone.style.zIndex = '1000';
    touchClone.style.pointerEvents = 'none';
    document.body.appendChild(touchClone);
    moveClone(touch.clientX, touch.clientY);
}

function handleTouchMove(e) {
    e.preventDefault();
    const touch = e.touches[0];
    moveClone(touch.clientX, touch.clientY);
}

function moveClone(x, y) {
    if (touchClone) {
        touchClone.style.left = (x - 40) + 'px';
        touchClone.style.top = (y - 40) + 'px';
    }
}

function handleTouchEnd(e) {
    e.preventDefault();
    if (touchClone) {
        touchClone.remove();
        touchClone = null;
    }
    const touch = e.changedTouches[0];
    const elementBelow = document.elementFromPoint(touch.clientX, touch.clientY);
    const slot = elementBelow ? elementBelow.closest('.slot') : null;
    if (slot && touchElement) {
        processMatch(slot, touchElement.dataset.type, touchElement.dataset.imgSrc, touchElement);
    }
    touchElement = null;
}

// --- EŞLEŞTİRME VE ANİMASYON ---
function processMatch(slot, type, imgSrc, element) {
    if (!slot || slot.classList.contains('filled')) return;

    if (type === slot.dataset.type) {
        slot.style.backgroundImage = `url('${imgSrc}')`;
        slot.classList.add('filled');
        if(element) element.remove();
        filledSlots++;
        checkLevelCompletion();
    } else {
        slot.style.backgroundColor = 'rgba(255, 0, 0, 0.2)';
        setTimeout(() => slot.style.backgroundColor = 'transparent', 500);
        if(element) {
            element.classList.remove('dragging');
            element.removeAttribute('id');
        }
    }
}

function checkLevelCompletion() {
    if (filledSlots === PARTS_CONFIG.length) {
        const charName = LEVELS[currentLevelIndex].name;
        
        // --- CENTER ANIMATION LOGIC ---
        // 1. Get current position
        const rect = targetContainer.getBoundingClientRect();
        
        // 2. Set strict inline styles to freeze it exactly where it is visually
        targetContainer.style.position = 'fixed';
        targetContainer.style.top = rect.top + 'px';
        targetContainer.style.left = rect.left + 'px';
        targetContainer.style.width = rect.width + 'px';
        targetContainer.style.height = rect.height + 'px';
        targetContainer.style.zIndex = '1000'; 
        targetContainer.style.margin = '0'; 
        
        // 3. Define transition
        targetContainer.style.transition = 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)'; 

        // 4. Trigger the move to center
        requestAnimationFrame(() => {
            // Navbar'a çarpmaması için top değerini biraz aşağı çekiyoruz
            targetContainer.style.top = '53%'; 
            targetContainer.style.left = '50%';
            
            // Scale değerini ayarla
            targetContainer.style.transform = 'translate(-50%, -50%) scale(1.05)';
            targetContainer.style.boxShadow = '0 20px 50px rgba(0,0,0,0.3)';
        });

        // 5. WAIT 2 SECONDS THEN SHOW POPUP
        setTimeout(() => {
            // Update Text
            modalMessageText.innerText = `Harika! ${charName} tamamlandı.`; 
            
            // Handle Next Button visibility for last level
            if (currentLevelIndex >= LEVELS.length - 1) {
                modalNextBtn.style.display = 'none';
            } else {
                modalNextBtn.style.display = 'inline-block';
            }

            // Show Modal
            successModal.classList.remove('hidden');
        }, 1500); 
    }
}