// --- GÖRSEL VERİTABANI ---
const imageDatabase = {
    kirmizi: [
        'assets/kirmizi-canta.jpg', 
        'assets/kirmizi-kare.jpg', 
        'assets/kirmizi-kitap.png', 
        'assets/kirmizi-tisort.jpg', 
        'assets/kirmizi-top.jpg' 
    ],
    mavi: [
        'assets/mavi-canta.jpg', 
        'assets/mavi-kare.jpg', 
        'assets/mavi-kitap.jpg',
        'assets/mavi-tisort.png', 
        'assets/mavi-top.jpg' 
    ],
    sari: [
        'assets/sari-canta.jpg', 
        'assets/sari-kare.jpg', 
        'assets/sari-kitap.jpg',
        'assets/sari-tisort.png', 
        'assets/sari-top.jpg' 
    ],
    yesil: [
        'assets/yesil-canta.jpg', 
        'assets/yesil-kalem.jpg', 
        'assets/yesil-kalem.png', 
        'assets/yesil-kare.jpg', 
        'assets/yesil-kitap.jpg', 
        'assets/yesil-tisort.jpg',
        'assets/yesil-top.jpg' 
    ]
};

const allColors = [
    { name: 'kirmizi', hex: '#FF6B6B', label: 'Kırmızı' },
    { name: 'sari', hex: '#FFD93D', label: 'Sarı' },
    { name: 'mavi', hex: '#4D96FF', label: 'Mavi' },
    { name: 'yesil', hex: '#6BCB77', label: 'Yeşil' }
];

const levelConfig = {
    1: {
        1: { fixedColors: ['kirmizi', 'sari'], itemCount: 2 },
        2: { fixedColors: ['mavi', 'yesil'], itemCount: 3 },
        3: { fixedColors: ['mavi', 'yesil'], itemCount: 4 }
    },
    2: {
        1: { fixedColors: ['mavi', 'yesil', 'kirmizi'], itemCount: 2 },
        2: { fixedColors: ['mavi', 'yesil', 'sari'], itemCount: 3 },
        3: { fixedColors: ['mavi', 'yesil', 'kirmizi'], itemCount: 4 }
    },
    3: {
        1: { fixedColors: ['kirmizi', 'sari', 'mavi', 'yesil'], itemCount: 2 },
        2: { fixedColors: ['kirmizi', 'sari', 'mavi', 'yesil'], itemCount: 3 }
    }
};

const gameState = {
    level: 1,
    question: 1,
    isSoundOn: true,
    currentData: null
};

// DOM Elements
const menuScreen = document.getElementById('main-menu');
const menuDecorContainer = document.getElementById('menu-background-decor');
const gameScreen = document.getElementById('game-screen');
const modal = document.getElementById('success-modal');
const basketsContainer = document.getElementById('baskets-container');
const objectsContainer = document.getElementById('objects-container');
const levelDisplay = document.getElementById('level-display');

const startBtn = document.getElementById('start-btn');
const nextLevelBtn = document.getElementById('next-level-btn');
const repeatBtn = document.getElementById('repeat-btn');
const homeBtn = document.getElementById('home-btn');
const soundBtn = document.getElementById('sound-btn');
const audioStart = document.getElementById('audio-start');
const audioSuccess = document.getElementById('audio-success');

document.addEventListener('DOMContentLoaded', () => {
    const savedSound = localStorage.getItem('isSoundOn');
    if (savedSound !== null) gameState.isSoundOn = (savedSound === 'true');
    updateSoundIcon();

    const savedLevel = localStorage.getItem('savedLevel');
    const savedQuestion = localStorage.getItem('savedQuestionIdx');
    
    if (savedLevel && savedQuestion) {
        gameState.level = parseInt(savedLevel);
        gameState.question = parseInt(savedQuestion);
    }

    createMenuDecorations();
});

// --- DÜZENLİ VE EŞİT DAĞILIMLI MENÜ ---
function createMenuDecorations() {
    menuDecorContainer.innerHTML = '';
    
    // 1. ADIM: Her renkten 2'şer tane rastgele seç
    let selectedImages = [];
    const colorKeys = ['kirmizi', 'sari', 'yesil', 'mavi']; // Anahtarlar

    colorKeys.forEach(key => {
        // O rengin havuzunu al ve karıştır
        const pool = [...imageDatabase[key]].sort(() => 0.5 - Math.random());
        // İlk 2 tanesini seç (Havuzda en az 2 resim olduğu varsayılıyor)
        if(pool.length >= 2) {
            selectedImages.push(pool[0]);
            selectedImages.push(pool[1]);
        }
    });

    // Şu an elimizde [K, K, S, S, Y, Y, M, M] var.
    // 2. ADIM: Bu listeyi karıştır ki renkler yan yana gelmesin
    selectedImages.sort(() => 0.5 - Math.random());

    // 3. ADIM: Pozisyonlar (Saat yönünde 8 nokta)
    const positions = [
        { top: '10%', left: '10%' },               // Sol Üst
        { top: '5%', left: '50%', transform: 'translateX(-50%)' }, // Üst Orta
        { top: '10%', right: '10%' },              // Sağ Üst
        { top: '50%', right: '5%', transform: 'translateY(-50%)' }, // Sağ Orta
        { bottom: '10%', right: '10%' },           // Sağ Alt
        { bottom: '5%', left: '50%', transform: 'translateX(-50%)' }, // Alt Orta
        { bottom: '10%', left: '10%' },            // Sol Alt
        { top: '50%', left: '5%', transform: 'translateY(-50%)' }   // Sol Orta
    ];

    // Pozisyon sayısı (8) ile resim sayısının (8) eşit olduğundan eminiz.
    positions.forEach((pos, index) => {
        const imgSrc = selectedImages[index];
        
        const div = document.createElement('div');
        div.classList.add('decor-item');
        
        const img = document.createElement('img');
        img.src = imgSrc;
        div.appendChild(img);
        
        // Stilleri uygula
        if(pos.top) div.style.top = pos.top;
        if(pos.left) div.style.left = pos.left;
        if(pos.right) div.style.right = pos.right;
        if(pos.bottom) div.style.bottom = pos.bottom;
        
        // Transform varsa ekle
        if(pos.transform) div.style.transform = pos.transform;
        
        // Animasyon gecikmesi
        div.style.animationDelay = (index * 0.5) + 's';
        
        // Hafif rastgele döndürme
        const rotation = (Math.random() * 30) - 15; 
        div.style.transform = (div.style.transform || '') + ` rotate(${rotation}deg)`;

        menuDecorContainer.appendChild(div);
    });
}

// Buton Eventleri
startBtn.addEventListener('click', () => {
    generateScenario();
    showGameScreen();
    playAudio(audioStart);
});

nextLevelBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    advanceLevel(); 
});

repeatBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    renderLevel(); 
    playAudio(audioStart); 
});

homeBtn.addEventListener('click', () => {
    gameScreen.classList.add('hidden');
    menuScreen.classList.remove('hidden');
    modal.classList.add('hidden');
    createMenuDecorations(); // Menüye dönünce tekrar oluştur
});

soundBtn.addEventListener('click', toggleSound);

function showGameScreen() {
    menuScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    renderLevel();
}

function toggleSound() {
    gameState.isSoundOn = !gameState.isSoundOn;
    localStorage.setItem('isSoundOn', gameState.isSoundOn);
    updateSoundIcon();
}

function updateSoundIcon() {
    soundBtn.innerHTML = gameState.isSoundOn ? 
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5L6 9H2V15H6L11 19V5Z"/><path d="M19.07 4.93C20.98 6.84 21.96 9.42 21.96 12C21.96 14.58 20.98 17.16 19.07 19.07M15.54 8.46C16.47 9.4 17 10.7 17 12C17 13.3 16.47 14.6 15.54 15.54"/></svg>' : 
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5L6 9H2V15H6L11 19V5Z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    soundBtn.style.opacity = gameState.isSoundOn ? '1' : '0.5';
}

function playAudio(audioElem) {
    if (!gameState.isSoundOn || !audioElem) return;
    audioElem.currentTime = 0;
    audioElem.play().catch(e => console.log("Ses hatası:", e));
}

function generateScenario() {
    const currentConfig = levelConfig[gameState.level] && levelConfig[gameState.level][gameState.question];
    if (!currentConfig) {
        alert("Oyun Bitti! Başa dönülüyor.");
        gameState.level = 1;
        gameState.question = 1;
        generateScenario();
        return;
    }
    const activeColorsData = [];
    currentConfig.fixedColors.forEach(colorName => {
        const c = allColors.find(x => x.name === colorName);
        if(c) activeColorsData.push(c);
    });
    let itemsToSpawn = [];
    activeColorsData.forEach(colorObj => {
        const pool = imageDatabase[colorObj.name];
        for (let i = 0; i < currentConfig.itemCount; i++) {
            const imgSrc = pool[i % pool.length]; 
            itemsToSpawn.push({
                color: colorObj.name,
                src: imgSrc,
                id: Math.random().toString(36).substr(2, 9)
            });
        }
    });
    itemsToSpawn.sort(() => 0.5 - Math.random());
    gameState.currentData = { activeColors: activeColorsData, items: itemsToSpawn };
    localStorage.setItem('savedLevel', gameState.level);
    localStorage.setItem('savedQuestionIdx', gameState.question);
}

function renderLevel() {
    modal.classList.add('hidden');
    levelDisplay.innerText = gameState.level;
    basketsContainer.innerHTML = '';
    objectsContainer.innerHTML = '';
    const data = gameState.currentData;
    if (!data) return;

    data.activeColors.forEach(color => {
        const basket = document.createElement('div');
        basket.classList.add('basket');
        basket.style.borderColor = color.hex;
        basket.dataset.color = color.name;
        
        const label = document.createElement('span');
        label.classList.add('basket-label');
        label.innerText = color.label;
        label.style.backgroundColor = color.hex;
        
        basket.appendChild(label);
        basketsContainer.appendChild(basket);
    });

    data.items.forEach(itemData => {
        const item = document.createElement('div');
        item.classList.add('draggable-item');
        item.dataset.color = itemData.color;
        item.id = itemData.id;
        const img = document.createElement('img');
        img.src = itemData.src;
        img.draggable = false;
        item.appendChild(img);
        addDragEvents(item);
        objectsContainer.appendChild(item);
    });
}

function advanceLevel() {
    const nextQ = gameState.question + 1;
    if (levelConfig[gameState.level][nextQ]) {
        gameState.question = nextQ;
    } else {
        const nextL = gameState.level + 1;
        if (levelConfig[nextL]) {
            gameState.level = nextL;
            gameState.question = 1;
        } else {
            alert("Tebrikler! Oyun Bitti.");
            gameState.level = 1;
            gameState.question = 1;
        }
    }
    generateScenario();
    renderLevel();
    setTimeout(() => playAudio(audioStart), 500);
}

// SÜRÜKLE BIRAK
let activeItem = null;
let touchOffsetX = 0, touchOffsetY = 0;
let originalParent = null; 
let originalNextSibling = null;

function addDragEvents(item) {
    item.addEventListener('mousedown', startDrag);
    item.addEventListener('touchstart', startDrag, { passive: false });
}

function startDrag(e) {
    if(e.type === 'mousedown' && e.button !== 0) return;
    e.preventDefault();
    activeItem = e.currentTarget; 
    
    // Tıklanma anındaki boyut ve pozisyonu al
    const rect = activeItem.getBoundingClientRect();
    const clientX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;

    touchOffsetX = clientX - rect.left;
    touchOffsetY = clientY - rect.top;

    // HATA ÇÖZÜMÜ: CSS Filter'lardan etkilenmemesi için nesneyi geçici olarak Body'e alıyoruz
    originalParent = activeItem.parentNode;
    originalNextSibling = activeItem.nextSibling;
    document.body.appendChild(activeItem);

    // Büyüme efektinin (hover/active) çalışmaya devam etmesi için class ekliyoruz
    activeItem.classList.add('dragging');
    
    activeItem.style.position = 'fixed';
    activeItem.style.margin = '0';
    activeItem.style.width = rect.width + 'px';
    activeItem.style.height = rect.height + 'px';
    activeItem.style.zIndex = '10000'; // Ekrandaki her şeyin üstüne çıkmasını sağladık
    activeItem.style.pointerEvents = 'none';

    moveAt(clientX, clientY);
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('mouseup', stopDrag);
    document.addEventListener('touchmove', onDrag, { passive: false });
    document.addEventListener('touchend', stopDrag);
}

function onDrag(e) {
    if (!activeItem) return;
    e.preventDefault();
    const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
    moveAt(clientX, clientY);
}

function moveAt(clientX, clientY) {
    activeItem.style.left = (clientX - touchOffsetX) + 'px';
    activeItem.style.top = (clientY - touchOffsetY) + 'px';
}

function stopDrag(e) {
    if (!activeItem) return;
    const clientX = e.type === 'touchend' ? e.changedTouches[0].clientX : e.clientX;
    const clientY = e.type === 'touchend' ? e.changedTouches[0].clientY : e.clientY;

    // Farenin/parmağın altındaki öğeyi bul
    let elemBelow = document.elementFromPoint(clientX, clientY);
    let basket = elemBelow ? elemBelow.closest('.basket') : null;
    
    activeItem.classList.remove('dragging');

    let matched = false;
    if (basket && activeItem.dataset.color === basket.dataset.color) {
        matched = true;
        handleSuccessDrop(activeItem, basket);
    }

    if (!matched) {
        // HATA ÇÖZÜMÜ: Eşleşmediyse DOM ağacındaki eski kutusuna geri koy
        if (originalNextSibling) {
            originalParent.insertBefore(activeItem, originalNextSibling);
        } else {
            originalParent.appendChild(activeItem);
        }

        activeItem.style.position = '';
        activeItem.style.left = '';
        activeItem.style.top = '';
        activeItem.style.width = '';
        activeItem.style.height = '';
        activeItem.style.margin = '';
        activeItem.style.zIndex = '';
        activeItem.style.pointerEvents = '';
    }

    // Event dinleyicilerini temizle
    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('mouseup', stopDrag);
    document.removeEventListener('touchmove', onDrag);
    document.removeEventListener('touchend', stopDrag);
    
    activeItem = null;
    originalParent = null;
    originalNextSibling = null;
}

function handleSuccessDrop(item, basket) {
    item.removeEventListener('mousedown', startDrag);
    item.removeEventListener('touchstart', startDrag);

    // Sepetin hafifçe büyüme efekti
    basket.style.transform = "scale(1.05)";
    setTimeout(() => basket.style.transform = "scale(1)", 200);

    item.style.position = ''; 
    item.style.left = '';
    item.style.top = '';
    item.style.margin = '';
    item.style.width = ''; 
    item.style.height = '';
    item.style.zIndex = '';
    item.style.pointerEvents = 'none';
    
    item.classList.remove('draggable-item');
    item.classList.add('dropped-item');

    // Doğru sepetin içine ekle (otomatik olarak body'den silinir)
    basket.appendChild(item);

    checkLevelCompletion();
}

function checkLevelCompletion() {
    const remainingItems = objectsContainer.querySelectorAll('.draggable-item');
    if (remainingItems.length === 0) {
        playAudio(audioSuccess);
        modal.classList.remove('hidden');
    }
}