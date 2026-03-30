const BASE_PATH = "assets/";
const TOTAL_LEVELS = 30;

// Material Pools
const stickMaterials = [
    'material-matchstick', 
    'material-pencil', 
    'material-battery', 
    'material-toothpick', 
    'material-straw', 
    'material-craftstick', 
    'material-popsicle'
];

const circleMaterials = [
    'material-button', 
    'material-ring'
];

// Base Templates
const templates = {
    square: {
        type: 'stick', shape: 'square', title: 'Kare Oluştur', audioQ: 'kareSoru.mp3',
        inventory: ['h', 'h', 'v', 'v'],
        slots: [{ pos: 'top', orient: 'h' }, { pos: 'bottom', orient: 'h' }, { pos: 'left', orient: 'v' }, { pos: 'right', orient: 'v' }]
    },
    triangle: {
        type: 'stick', shape: 'triangle', title: 'Üçgen Oluştur', audioQ: 'ucgenSoru.mp3',
        inventory: ['h', 'r', 'l'],
        slots: [{ pos: 'base', orient: 'h' }, { pos: 'left', orient: 'l' }, { pos: 'right', orient: 'r' }]
    },
    rectangle: {
        type: 'stick', shape: 'rectangle', title: 'Dikdörtgen Oluştur', audioQ: 'dikdortgenSoru.mp3',
        inventory: ['h', 'h', 'v', 'v'],
        slots: [{ pos: 'top', orient: 'h' }, { pos: 'bottom', orient: 'h' }, { pos: 'left', orient: 'v' }, { pos: 'right', orient: 'v' }]
    },
    circle: {
        type: 'drag-circle', shape: 'circle', title: 'Daire Oluştur', audioQ: 'daireSoru.mp3',
        inventory: ['circle'],
        slots: [{ pos: 'center', orient: 'circle' }]
    }
};

// --- LEVEL GENERATION LOGIC ---
const levels = [];
const shapeKeys = ['square', 'triangle', 'rectangle', 'circle'];

let counts = { square: 7, triangle: 7, rectangle: 8, circle: 8 };
let lastShape = '';

for (let i = 0; i < TOTAL_LEVELS; i++) {
    let available = shapeKeys.filter(k => counts[k] > 0 && k !== lastShape);
    if (available.length === 0) available = shapeKeys.filter(k => counts[k] > 0);

    const pickedShape = available[Math.floor(Math.random() * available.length)];
    counts[pickedShape]--;
    lastShape = pickedShape;

    const temp = JSON.parse(JSON.stringify(templates[pickedShape]));
    
    if (temp.type === 'stick') {
        const matIndex = Math.floor(Math.random() * stickMaterials.length);
        temp.material = stickMaterials[matIndex];
    } else {
        const matIndex = Math.floor(Math.random() * circleMaterials.length);
        temp.material = circleMaterials[matIndex];
    }
    levels.push(temp);
}

const successSounds = ['aferin.mp3', 'tebrikler.mp3'];
let currentLevelIndex = 0;
let piecesPlaced = 0;
let totalPiecesNeeded = 0;

const gameArea = document.getElementById('game-area');
const inventoryArea = document.getElementById('inventory-area');
const popupOverlay = document.getElementById('popup-overlay');
const audioPlayer = document.getElementById('audio-player');
const feedbackPlayer = document.getElementById('feedback-player');

// --- SES KONTROL MANTIĞI (SAĞ BUTON İÇİN) ---
const audioBtn = document.getElementById('audio-btn');
const audioIcon = document.getElementById('audio-icon');
const volumeSlider = document.getElementById('volume-slider');
let isMuted = false;
let currentVolume = 1.0;

function updateVolume() {
    const effectiveVolume = isMuted ? 0 : currentVolume;
    audioPlayer.volume = effectiveVolume;
    feedbackPlayer.volume = effectiveVolume;
}

// Butona basınca Mute/Unmute yapar, resmi değiştirir
audioBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    if (isMuted) {
        audioIcon.src = BASE_PATH + 'audioDisabled.png';
    } else {
        audioIcon.src = BASE_PATH + 'audio.png';
    }
    updateVolume();
});

// Slider ile oynayınca sesi açar
volumeSlider.addEventListener('input', (e) => {
    currentVolume = parseFloat(e.target.value);
    if (isMuted && currentVolume > 0) {
        isMuted = false;
        audioIcon.src = BASE_PATH + 'audio.png';
    }
    updateVolume();
});

// --- Events ---
document.getElementById('start-btn').addEventListener('click', () => {
    document.getElementById('menu-screen').classList.remove('active');
    document.getElementById('game-screen').classList.add('active');
    loadLevel(currentLevelIndex);
});
document.getElementById('next-btn').addEventListener('click', nextLevel);
document.getElementById('repeat-btn').addEventListener('click', () => {
    popupOverlay.classList.add('hidden');
    loadLevel(currentLevelIndex);
});
document.getElementById('home-btn').addEventListener('click', () => location.reload());

// SORU METNİNE TIKLAYINCA TEKRAR ÇAL (Buton artık mute yaptığı için)
document.getElementById('question-text').addEventListener('click', () => {
    if (!isMuted) audioPlayer.play().catch(()=>{});
});

// --- Level Loading ---
function loadLevel(index) {
    document.querySelectorAll('body > .draggable').forEach(el => el.remove());

    const level = levels[index];
    gameArea.innerHTML = '';
    inventoryArea.innerHTML = '';
    piecesPlaced = 0;
    totalPiecesNeeded = level.slots.length;
    document.getElementById('question-text').textContent = level.title;

    audioPlayer.src = BASE_PATH + level.audioQ;
    // Otomatik çal (Muted değilse)
    audioPlayer.play().catch(e => console.log("Interaction needed"));

    // 1. Create Slots
    if (level.type === 'stick') {
        const container = document.createElement('div');
        container.className = `shape-container ${level.shape}`;
        level.slots.forEach(slotData => {
            const slot = document.createElement('div');
            slot.className = `slot ${slotData.pos}`;
            slot.dataset.pos = slotData.pos;
            slot.dataset.orient = slotData.orient;
            container.appendChild(slot);
        });
        gameArea.appendChild(container);
    } else if (level.type === 'drag-circle') {
        const slot = document.createElement('div');
        slot.className = 'circle-slot';
        slot.dataset.orient = 'circle';
        gameArea.appendChild(slot);
    }

    // 2. Create Inventory Items
    level.inventory.forEach((orient, i) => {
        const item = document.createElement('div');
        item.className = `draggable ${level.material} material-base`;
        item.id = `drag-${i}`;
        item.dataset.orient = orient;

        // --- DYNAMIC WIDTH ---
        let width = '200px'; 
        if (level.shape === 'rectangle') {
            if (orient === 'h') width = '260px'; 
            else if (orient === 'v') width = '160px';
        } else if (level.shape === 'circle') {
            width = '100px'; 
        }
        item.style.width = width;

        let baseRot = 0;
        if (orient === 'v') baseRot = 90;
        else if (orient === 'r') baseRot = 60;
        else if (orient === 'l') baseRot = -60;

        const jitter = Math.random() * 6 - 3;
        item.style.transform = `rotate(${baseRot + jitter}deg)`;

        inventoryArea.appendChild(item);
        makeDraggable(item);
    });
}

// --- Drag Logic ---
function makeDraggable(element) {
    let startX, startY;
    let isDragging = false;

    const startDrag = (e) => {
        e.preventDefault();
        isDragging = true;
        element.classList.add('dragging');

        const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;
        const pageX = e.type.includes('touch') ? e.touches[0].pageX : e.pageX;
        const pageY = e.type.includes('touch') ? e.touches[0].pageY : e.pageY;

        const rect = element.getBoundingClientRect();
        startX = clientX - rect.left;
        startY = clientY - rect.top;

        document.body.appendChild(element);
        element.style.position = 'absolute';
        element.style.left = (pageX - startX) + 'px';
        element.style.top = (pageY - startY) + 'px';
        
        const orient = element.dataset.orient;
        let baseRot = 0;
        if (orient === 'v') baseRot = 90;
        else if (orient === 'r') baseRot = 60;
        else if (orient === 'l') baseRot = -60;
        
        element.style.transform = `rotate(${baseRot}deg)`;
    };

    const onDrag = (e) => {
        if (!isDragging) return;
        e.preventDefault();
        
        const pageX = e.type.includes('touch') ? e.touches[0].pageX : e.pageX;
        const pageY = e.type.includes('touch') ? e.touches[0].pageY : e.pageY;
        
        element.style.left = (pageX - startX) + 'px';
        element.style.top = (pageY - startY) + 'px';
        
        highlightNearestSlot(element);
    };

    const endDrag = (e) => {
        if (!isDragging) return;
        isDragging = false;
        element.classList.remove('dragging');

        if (!checkDrop(element)) {
            returnToInventory(element);
        }
    };

    element.addEventListener('mousedown', startDrag);
    element.addEventListener('touchstart', startDrag, {passive: false});
    window.addEventListener('mousemove', onDrag);
    window.addEventListener('touchmove', onDrag, {passive: false});
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('touchend', endDrag);
}

function highlightNearestSlot(element) {
    const itemOrient = element.dataset.orient;
    const slots = document.querySelectorAll('.slot:not(.filled), .circle-slot:not(.filled)');
    slots.forEach(slot => slot.classList.remove('active-target'));

    let closest = null;
    let minDist = 100;

    slots.forEach(slot => {
        if (itemOrient !== slot.dataset.orient) return;

        const sRect = slot.getBoundingClientRect();
        const sCenter = { x: sRect.left + sRect.width/2, y: sRect.top + sRect.height/2 };
        const elRect = element.getBoundingClientRect();
        const elCenter = { x: elRect.left + elRect.width/2, y: elRect.top + elRect.height/2 };

        const dist = Math.hypot(elCenter.x - sCenter.x, elCenter.y - sCenter.y);
        if (dist < minDist) closest = slot;
    });

    if (closest) closest.classList.add('active-target');
}

function checkDrop(element) {
    const activeSlot = document.querySelector('.active-target');
    if (activeSlot) {
        activeSlot.appendChild(element);
        element.classList.remove('dragging');
        element.classList.add('placed');
        
        // Reset basic styles
        element.style.position = ''; 
        element.style.top = '';
        element.style.left = '';
        element.style.transform = '';

        activeSlot.classList.remove('active-target');
        activeSlot.classList.add('filled');
        
        piecesPlaced++;
        if (piecesPlaced === totalPiecesNeeded) {
            setTimeout(() => {
                const snd = successSounds[Math.floor(Math.random()*successSounds.length)];
                feedbackPlayer.src = BASE_PATH + snd;
                feedbackPlayer.play();
                popupOverlay.classList.remove('hidden');
            }, 500);
        }
        return true;
    }
    return false;
}

function returnToInventory(element) {
    inventoryArea.appendChild(element);
    element.style.position = 'relative';
    element.style.left = 'auto';
    element.style.top = 'auto';
    
    const orient = element.dataset.orient;
    let baseRot = 0;
    if (orient === 'v') baseRot = 90;
    else if (orient === 'r') baseRot = 60;
    else if (orient === 'l') baseRot = -60;

    const jitter = Math.random() * 6 - 3;
    element.style.transform = `rotate(${baseRot + jitter}deg)`;
}

function nextLevel() {
    const btn = document.getElementById('next-btn');
    btn.textContent = "Yükleniyor...";
    setTimeout(() => {
        popupOverlay.classList.add('hidden');
        btn.textContent = "Sıradaki Soru";
        currentLevelIndex = (currentLevelIndex + 1) % levels.length;
        loadLevel(currentLevelIndex);
    }, 1000);
}