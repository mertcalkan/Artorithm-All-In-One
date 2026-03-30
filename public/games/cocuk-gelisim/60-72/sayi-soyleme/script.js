// Gönderdiğiniz dosyalardan alınan SVG tasarımları
const numberData = {
    1: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 200 240"><path d="M60 90 L100 50 L120 50 L120 180 Q120 200, 140 200" stroke="#9C27B0" fill="none" stroke-width="45" stroke-linecap="round"/><circle cx="90" cy="95" r="5" fill="#333"/><circle cx="110" cy="95" r="5" fill="#333"/></svg>`,
    2: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 240 280"><path d="M60 90 C 60 40, 180 40, 180 100 C 180 160, 60 220, 60 220 L 190 220" stroke="#9C27B0" fill="none" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    3: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 240 240"><text x="50%" y="78%" text-anchor="middle" fill="#9C27B0" font-family="Fredoka" font-size="220" font-weight="700">3</text></svg>`,
    4: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 200 240"><path d="M 140 50 L 45 160 H 175 M 140 50 V 210" stroke="#9C27B0" fill="none" stroke-width="45" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    5: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 200 240"><text x="100" y="200" text-anchor="middle" fill="#9C27B0" font-family="Fredoka" font-size="220" font-weight="600">5</text></svg>`,
    6: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 200 240"><text x="100" y="195" text-anchor="middle" fill="#9C27B0" font-family="Fredoka" font-size="220" font-weight="600">6</text></svg>`,
    7: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 200 240"><path d="M 40 60 Q 40 40 60 40 L 160 40 Q 180 40 180 60 Q 180 70 170 80 L 100 220" fill="none" stroke="#9C27B0" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    8: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 200 240"><circle cx="100" cy="155" r="60" fill="#9C27B0"/><circle cx="100" cy="65" r="45" fill="#9C27B0"/></svg>`,
    9: `<svg class="w-80 h-80 md:w-96 md:h-96" viewBox="0 0 240 240"><path d="M 160 110 A 45 45 0 1 1 115 65 A 45 45 0 0 1 160 110 Z M 160 110 L 160 130 Q 160 210 90 220" fill="none" stroke="#9C27B0" stroke-width="45" stroke-linecap="round"/></svg>`
};

let currentStep = 1;

// Seçiciler
const startBtn = document.getElementById('start-game');
const mainMenu = document.getElementById('main-menu');
const gameScreen = document.getElementById('game-screen');
const container = document.getElementById('number-container');
const popup = document.getElementById('success-popup');
const nextBtn = document.getElementById('btn-next');
const retryBtn = document.getElementById('btn-retry');

// Oyunu Başlat
startBtn.onclick = () => {
    mainMenu.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    loadNumber(currentStep);
};

function loadNumber(step) {
    container.innerHTML = numberData[step];
    // Tasarımdaki "yıldız" ve "ışıltı" elementlerini her sayı için container'a ekliyoruz
    container.innerHTML += `
        <div class="absolute top-10 right-10 text-secondary animate-bounce-slow"><span class="material-icons-round text-5xl">auto_awesome</span></div>
        <div class="absolute bottom-10 left-10 text-secondary animate-pulse"><span class="material-icons-round text-4xl">star</span></div>
    `;
    
    // Doğru cevap simulasyonu (Tıklayınca doğru kabul eder)
    container.onclick = () => {
        popup.classList.remove('hidden');
    };
}

// Sonraki Soru
nextBtn.onclick = () => {
    nextBtn.innerText = "Yükleniyor...";
    setTimeout(() => {
        currentStep++;
        if(currentStep > 9) currentStep = 1;
        
        popup.classList.add('hidden');
        nextBtn.innerText = "Sonraki Soru";
        loadNumber(currentStep);
    }, 1000);
};

// Tekrar Dene
retryBtn.onclick = () => popup.classList.add('hidden');

// Mikrofon Toggle
document.getElementById('btn-mic').onclick = function() {
    this.classList.toggle('active-mic');
};

// Ses Toggle
document.getElementById('btn-volume').onclick = function() {
    this.classList.toggle('muted');
};