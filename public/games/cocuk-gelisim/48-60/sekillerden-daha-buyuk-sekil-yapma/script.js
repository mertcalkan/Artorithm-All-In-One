// --- Değişkenler ---
let currentLevelIndex = 0;
let currentVolume = 1.0;
let placedShapesCount = 0;
let totalShapesNeeded = 0;
let activeAudio = null;

// Oyun Verisi (Seviyeler)
const levels = [
    // 🚗 ARABA
    {
        id: 'car',
        introAudio: 'audio-intro-car',
        targets: [{
                type: 'square',
                top: '100px',
                left: '50px',
                width: '200px',
                height: '200px'
            },
            {
                type: 'rectangle',
                top: '300px',
                left: '50px',
                width: '375px',
                height: '50px'
            },
            {
                type: 'rectangle',
                top: '200px',
                left: '250px',
                width: '175px',
                height: '100px'
            },
            {
                type: 'square',
                top: '100px',
                left: '250px',
                width: '100px',
                height: '100px'
            },
            {
                type: 'triangle-right',
                top: '100px',
                left: '350px',
                width: '75px',
                height: '100px'
            },
            {
                type: 'circle',
                top: '315px',
                left: '65px',
                width: '70px',
                height: '70px'
            },
            {
                type: 'circle',
                top: '315px',
                left: '140px',
                width: '70px',
                height: '70px'
            },
            {
                type: 'circle',
                top: '315px',
                left: '335px',
                width: '70px',
                height: '70px'
            }
        ]
    },
    // 🏠 EV
    {
        id: 'house',
        introAudio: 'audio-intro-house',
        targets: [
            // EV GÖVDESİ
            {
                type: 'square',
                top: '180px',
                left: '150px',
                width: '200px',
                height: '200px'
            },

            // ÇATI
            {
                type: 'triangle',
                top: '80px',
                left: '130px',
                width: '240px',
                height: '100px'
            },

            // KAPI
            {
                type: 'rectangle',
                top: '260px',
                left: '230px',
                width: '40px',
                height: '120px'
            },

            // PENCERE SOL
            {
                type: 'square',
                top: '230px',
                left: '180px',
                width: '50px',
                height: '50px'
            },

            // PENCERE SAĞ
            {
                type: 'square',
                top: '230px',
                left: '270px',
                width: '50px',
                height: '50px'
            }
        ]
    },

    // 🐱 KEDİ
    {
        id: 'cat',
        introAudio: 'audio-intro-cat',
        targets: [
            // Kafa
            {
                type: 'circle',
                top: '80px',
                left: '220px',
                width: '160px',
                height: '160px'
            },

            // Kulaklar (simetrik)
            {
                type: 'triangle',
                top: '20px',
                left: '220px',
                width: '60px',
                height: '60px'
            },
            {
                type: 'triangle',
                top: '20px',
                left: '320px',
                width: '60px',
                height: '60px'
            },

            // Gövde
            {
                type: 'rectangle',
                top: '250px',
                left: '230px',
                width: '140px',
                height: '160px'
            },

            // Kuyruk
            {
                type: 'rectangle',
                top: '280px',
                left: '380px',
                width: '30px',
                height: '120px'
            }
        ]
    },

    // 🐶 KÖPEK
    {
        id: 'dog',
        introAudio: 'audio-intro-dog',
        targets: [
            // Kafa
            {
                type: 'circle',
                top: '80px',
                left: '220px',
                width: '160px',
                height: '160px'
            },

            // Kulaklar (düşük ve uzun)
            {
                type: 'rectangle',
                top: '120px',
                left: '170px',
                width: '40px',
                height: '100px'
            },
            {
                type: 'rectangle',
                top: '120px',
                left: '390px',
                width: '40px',
                height: '100px'
            },

            // Gövde
            {
                type: 'rectangle',
                top: '260px',
                left: '210px',
                width: '180px',
                height: '150px'
            },

            // Burun
            {
                type: 'circle',
                top: '150px',
                left: '285px',
                width: '30px',
                height: '30px'
            }
        ]
    },

    // 🌳 AĞAÇ
    {
        id: 'tree',
        introAudio: 'audio-intro-tree',
        targets: [
            // Gövde
            {
                type: 'rectangle',
                top: '260px',
                left: '280px',
                width: '80px',
                height: '180px'
            },

            // Yaprak alt
            {
                type: 'circle',
                top: '180px',
                left: '240px',
                width: '160px',
                height: '160px'
            },

            // Yaprak üst sol
            {
                type: 'circle',
                top: '120px',
                left: '200px',
                width: '140px',
                height: '140px'
            },

            // Yaprak üst sağ
            {
                type: 'circle',
                top: '120px',
                left: '320px',
                width: '140px',
                height: '140px'
            }
        ]
    }
];



// --- Başlatma Fonksiyonları ---
function startGame() {
    document.getElementById('main-menu').classList.add('hidden');
    const gameScreen = document.getElementById('game-screen');
    gameScreen.classList.remove('hidden');
    gameScreen.classList.add('fade-in');
    loadLevel(currentLevelIndex);
}

function returnToMenu() {
    if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
    }
    const gameScreen = document.getElementById('game-screen');
    gameScreen.classList.add('hidden');
    gameScreen.classList.remove('fade-in');
    document.getElementById('main-menu').classList.remove('hidden');
    currentLevelIndex = 0;
    document.getElementById('overlay').classList.add('hidden');
}

function loadLevel(index) {
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    placedShapesCount = 0;
    const levelData = levels[index];
    totalShapesNeeded = levelData.targets.length;

    levelData.targets.forEach(target => {
        const zone = document.createElement('div');
        zone.classList.add('drop-zone');

        // Şekil tiplerine göre stil ayarları
        if (target.type === 'circle') zone.style.borderRadius = '50%';
        else if (target.type === 'triangle') zone.style.borderRadius = '0';
        else if (target.type === 'triangle-right') zone.style.borderRadius = '0';
        else zone.style.borderRadius = '5px'; // Kare ve Dikdörtgen

        // Koordinatları yerleştir
        zone.style.top = target.top;
        zone.style.left = target.left;
        zone.style.width = target.width;
        zone.style.height = target.height;

        // Veri sakla
        let datasetType = target.type;
        if (target.type === 'triangle-right') datasetType = 'triangle';

        zone.dataset.type = datasetType;

        // --- GÖRSEL DÜZELTMELER ---
        // 1. Dik Üçgen
        if (target.type === 'triangle-right') {
            zone.classList.add('right-angle-zone');
        }
        // 2. Normal Üçgen (Çatı gibi)
        else if (target.type === 'triangle') {
            zone.classList.add('triangle-zone');
        }

        board.appendChild(zone);
    });

    playAudio(levelData.introAudio);
}

// --- Ses Yönetimi ---
function playAudio(audioId) {
    if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
    }
    const audioEl = document.getElementById(audioId);
    if (audioEl) {
        audioEl.volume = currentVolume;
        activeAudio = audioEl;
        audioEl.play().catch(e => console.log("Otomatik oynatma engellendi: ", e));
    }
}

function setVolume(volume) {
    currentVolume = parseFloat(volume);
    if (activeAudio) activeAudio.volume = currentVolume;
}

// --- Sürükle Bırak Mantığı ---
let draggedItem = null;

function startDrag(e, type) {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    draggedItem = document.createElement('div');
    draggedItem.className = `shape ${type}`;
    draggedItem.dataset.type = type;

    // Sürüklenen şeklin boyutunu ayarla
    if (type === 'rectangle') {
        draggedItem.style.width = '100px';
        draggedItem.style.height = '60px';
    } else if (type.includes('triangle')) {
        // Üçgen CSS ile şekillenir, boyut vermeye gerek yok
    } else {
        draggedItem.style.width = '80px';
        draggedItem.style.height = '80px';
    }

    draggedItem.style.position = 'fixed';
    draggedItem.style.left = (clientX - 40) + 'px';
    draggedItem.style.top = (clientY - 40) + 'px';
    draggedItem.style.zIndex = 1000;
    draggedItem.style.pointerEvents = 'none';

    document.body.appendChild(draggedItem);
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('touchmove', onDrag, {
        passive: false
    });
    document.addEventListener('mouseup', endDrag);
    document.addEventListener('touchend', endDrag);
}

function onDrag(e) {
    if (!draggedItem) return;
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    draggedItem.style.left = (clientX - 40) + 'px';
    draggedItem.style.top = (clientY - 40) + 'px';
}

function endDrag(e) {
    if (!draggedItem) return;
    const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
    const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;

    draggedItem.style.display = 'none';
    let elemBelow = document.elementFromPoint(clientX, clientY);
    draggedItem.style.display = 'flex';

    if (elemBelow && elemBelow.classList.contains('drop-zone')) {
        const targetType = elemBelow.dataset.type;
        const draggedType = draggedItem.dataset.type;

        if (targetType === draggedType && !elemBelow.hasChildNodes()) {
            snapToTarget(elemBelow, draggedItem);
        } else {
            removeDraggedItem();
        }
    } else {
        removeDraggedItem();
    }

    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('touchmove', onDrag);
    document.removeEventListener('mouseup', endDrag);
    document.removeEventListener('touchend', endDrag);
    draggedItem = null;
}

function snapToTarget(zone, item) {
    item.style.position = 'absolute';
    item.style.left = '0';
    item.style.top = '0';
    item.style.pointerEvents = 'none';
    item.style.zIndex = '1';
    item.style.margin = '0';

    if (item.dataset.type === 'triangle' || item.dataset.type === 'triangle-right') {
        item.style.width = '0';
        item.style.height = '0';

        const zoneWidth = zone.offsetWidth;
        const zoneHeight = zone.offsetHeight;

        if (item.classList.contains('triangle')) {
            item.style.borderLeftWidth = (zoneWidth / 2) + 'px';
            item.style.borderRightWidth = (zoneWidth / 2) + 'px';
            item.style.borderBottomWidth = zoneHeight + 'px';
        }

    } else {
        item.style.width = '100%';
        item.style.height = '100%';
        item.style.borderRadius = zone.style.borderRadius;
    }

    if (zone.classList.contains('right-angle-zone') && item.dataset.type === 'triangle') {
        item.classList.add('transformed-right-triangle');
    }

    zone.appendChild(item);
    
    // Zone stilini temizle (border vb.)
    zone.style.border = 'none';
    zone.style.backgroundColor = 'transparent'; // Şekil yerleşince arka planı temizle

    placedShapesCount++;
    checkCompletion();
}

function removeDraggedItem() {
    if (draggedItem) draggedItem.remove();
}

function checkCompletion() {
    if (placedShapesCount === totalShapesNeeded) {
        playAudio('audio-success');
        setTimeout(() => {
            document.getElementById('overlay').classList.remove('hidden');
        }, 500);
    }
}

function repeatLevel() {
    document.getElementById('overlay').classList.add('hidden');
    loadLevel(currentLevelIndex);
}

function nextLevelTrigger() {
    const btn = document.getElementById('btn-next');
    btn.innerText = 'Yükleniyor...';
    btn.disabled = true;
    btn.style.backgroundColor = '#95a5a6';

    setTimeout(() => {
        currentLevelIndex++;
        if (currentLevelIndex >= levels.length) currentLevelIndex = 0;
        document.getElementById('overlay').classList.add('hidden');
        btn.innerText = 'Sıradaki Soru';
        btn.disabled = false;
        btn.style.backgroundColor = '#2ecc71';

        const gameScreen = document.getElementById('game-screen');
        gameScreen.style.opacity = '0';
        setTimeout(() => {
            loadLevel(currentLevelIndex);
            gameScreen.style.opacity = '1';
        }, 500);
    }, 1000);
}