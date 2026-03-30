// --- Ayarlar ve Değişkenler ---
const videoElement = document.getElementById('input_video');
const basket = document.getElementById('basket');
const scoreElement = document.getElementById('score');

// DOM Elementleri - Ana Menü
const mainMenu = document.getElementById('main-menu');
const gameContainer = document.getElementById('game-container');
const startGameBtn = document.getElementById('start-game-btn');
const howToPlayBtn = document.getElementById('how-to-play-btn');

// DOM Elementleri - Popups
const howToPlayPopup = document.getElementById('how-to-play-popup');
const closeHowToBtn = document.getElementById('close-how-to');
const settingsIcon = document.getElementById('settings-icon');
const settingsPanel = document.getElementById('settings-panel');
const closeSettingsBtn = document.getElementById('close-settings');
const saveSettingsBtn = document.getElementById('save-settings-btn'); // Güncellendi

// Görsel Listesi
const fruitImages = [
    'assets/apple.png', 
    'assets/pineapple.png', 
    'assets/pear.png', 
    'assets/watermelon.png'
];

let score = 0;
let fruits = [];
let gameRunning = false; 

// Varsayılan sepet kontrol yöntemi (head, body, hand)
let currentControlMethod = 'head'; 

// --- HAREKET YUMUŞATMA DEĞİŞKENLERİ ---
let targetBasketX = 50;  
let currentBasketX = 50; 
const smoothingFactor = 0.15; 

// --- Zamanlama Değişkenleri ---
let lastTime = 0;
let fruitSpawnTimer = 0;
const fruitSpawnInterval = 1500; 
const fallingSpeed = 0.3; 

// --- Ana Menü Buton Olayları ---
startGameBtn.addEventListener('click', () => {
    mainMenu.style.display = 'none'; 
    gameContainer.style.display = 'block'; 
    gameRunning = true;
    lastTime = 0; 
    requestAnimationFrame(gameLoop); 
});

// Nasıl Oynanır Popup'ını Aç
howToPlayBtn.addEventListener('click', () => {
    howToPlayPopup.style.display = 'block';
});

// Nasıl Oynanır Popup'ını Kapat
closeHowToBtn.addEventListener('click', () => {
    howToPlayPopup.style.display = 'none';
});

// Ayarlar Panelini Aç
settingsIcon.addEventListener('click', () => {
    settingsPanel.style.display = 'block';
});

// Ayarlar Panelini Kapat
closeSettingsBtn.addEventListener('click', () => {
    settingsPanel.style.display = 'none';
});

// Modal dışına tıklandığında modalı kapat
window.addEventListener('click', (event) => {
    if (event.target == howToPlayPopup) {
        howToPlayPopup.style.display = 'none';
    }
    if (event.target == settingsPanel) {
        settingsPanel.style.display = 'none';
    }
});

// Ayarları Kaydet - Submit yerine Click event'i kullanıldı
saveSettingsBtn.addEventListener('click', () => {
    const selectedMethod = document.querySelector('input[name="controlMethod"]:checked').value;
    currentControlMethod = selectedMethod;
    settingsPanel.style.display = 'none'; // Paneli kapat
});

// --- MediaPipe Kurulumu ---
const pose = new Pose({locateFile: (file) => {
  return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
}});

pose.setOptions({
  modelComplexity: 0, 
  smoothLandmarks: true,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

pose.onResults(onResults);

const camera = new Camera(videoElement, {
  onFrame: async () => {
    await pose.send({image: videoElement});
  },
  width: 320,  
  height: 240  
});

camera.start();

function onResults(results) {
  if (!results.poseLandmarks) return;
  
  let xPos = 50; // Varsayılan konum

  switch(currentControlMethod) {
    case 'head':
      // Kafa Takibi (Burun)
      xPos = (1 - results.poseLandmarks[0].x) * 100;
      break;
    case 'body':
      // Vücut Takibi (Sol ve Sağ Omuzların Merkezi)
      const leftShoulder = results.poseLandmarks[11];
      const rightShoulder = results.poseLandmarks[12];
      const shoulderCenter = (leftShoulder.x + rightShoulder.x) / 2;
      xPos = (1 - shoulderCenter) * 100;
      break;
    case 'hand':
      // El Takibi (Sol Bilek)
      xPos = (1 - results.poseLandmarks[15].x) * 100;
      break;
  }
  
  // Konumu sınırla (sepetin ekrandan çıkmaması için)
  if (xPos < 5) xPos = 5;
  if (xPos > 95) xPos = 95;

  targetBasketX = xPos;
}

// --- Meyve Oluşturma ---
function spawnFruit() {
    const fruitDiv = document.createElement('div');
    fruitDiv.classList.add('fruit');
    
    const randomImgSrc = fruitImages[Math.floor(Math.random() * fruitImages.length)];
    const img = document.createElement('img');
    img.src = randomImgSrc;
    fruitDiv.appendChild(img);
    
    const randomX = Math.random() * 90 + 5;
    fruitDiv.style.left = `${randomX}%`;
    fruitDiv.style.top = '-80px';

    gameContainer.appendChild(fruitDiv);
    
    fruits.push({ 
        element: fruitDiv, 
        x: randomX, 
        y: -80,
        width: 70, 
        height: 70 
    });
}

// --- Ana Oyun Döngüsü ---
function gameLoop(timestamp) {
    if (!gameRunning) return; 

    if (!lastTime) lastTime = timestamp;
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    // 1. SEPET HAREKETİ
    currentBasketX += (targetBasketX - currentBasketX) * smoothingFactor;
    basket.style.left = `${currentBasketX}%`;

    // 2. MEYVE OLUŞTURMA
    fruitSpawnTimer += deltaTime;
    if (fruitSpawnTimer > fruitSpawnInterval) {
        spawnFruit();
        fruitSpawnTimer = 0;
    }

    // 3. MEYVE HAREKETİ VE ÇARPIŞMA
    const basketRect = basket.getBoundingClientRect();

    for (let i = fruits.length - 1; i >= 0; i--) {
        let f = fruits[i];
        
        f.y += fallingSpeed * deltaTime; 
        f.element.style.top = `${f.y}px`;

        const fruitRect = f.element.getBoundingClientRect();

        if (
            fruitRect.bottom >= basketRect.top + 20 && 
            fruitRect.top < basketRect.bottom &&
            fruitRect.right > basketRect.left &&
            fruitRect.left < basketRect.right
        ) {
            catchFruit(i);
            continue;
        }

        if (f.y > window.innerHeight) {
            f.element.remove();
            fruits.splice(i, 1);
        }
    }

    requestAnimationFrame(gameLoop);
}

function catchFruit(index) {
    const fruitObj = fruits[index];
    fruitObj.element.remove();
    fruits.splice(index, 1);

    score += 10;
    scoreElement.innerText = score;

    basket.classList.add('catch-effect');
    setTimeout(() => {
        basket.classList.remove('catch-effect');
    }, 200);
}