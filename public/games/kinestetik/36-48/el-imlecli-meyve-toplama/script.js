import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0";

// Arayüz Elementleri
const mainMenu = document.getElementById('main-menu');
const gameScreen = document.getElementById('game-screen');
const popupScreen = document.getElementById('popup-screen');
const howtoScreen = document.getElementById('howto-screen');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const videoElement = document.getElementById('webcam');
const loadingText = document.getElementById('loading');

// Oyun Alanı Mantıksal Boyutları
let gw = window.innerWidth;
let gh = window.innerHeight;

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    gw = window.innerWidth;
    gh = window.innerHeight;
    
    canvas.style.width = gw + 'px';
    canvas.style.height = gh + 'px';
    canvas.width = gw * dpr;
    canvas.height = gh * dpr;

    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Resimleri Yükleme
const imgPaths = {
    bgGame: './images/bg-game.png',
    apple: './images/apple.png',
    pear: './images/pear.png',
    banana: './images/banana.png',
    orange: './images/orange.png',
    strawberry: './images/strawberry.png',
    basket: './images/basket.png',
    americanball: './images/americanball.png',
    football: './images/football.png',
    waterball: './images/waterball.png'
};

const images = {};
let imagesLoaded = 0;
const totalImages = Object.keys(imgPaths).length;

for (let key in imgPaths) {
    images[key] = new Image();
    images[key].src = imgPaths[key];
    images[key].onload = () => imagesLoaded++;
}

// Oyun Değişkenleri
let currentLevelIndex = 0;
let heldFruit = null; 
let feedbackText = { text: "", alpha: 0, x: 0, y: 0 };
let positiveMessages = ["Süper!", "Harika!", "Gayet iyi!", "İyi ilerliyorsun!", "Bravo!"];

let gameObjects = [];
let baskets = [];
let levelTargetCount = 0;

// Akıcı İmleç Değişkenleri
let cursorRadius = 40;
let currentPos = { x: -100, y: -100 };
let targetPos = { x: -100, y: -100 };
const smoothing = 0.15;
let isHandVisible = false;

const levels = [
    { leftFruit: 'apple', rightFruit: 'pear', fruitCount: 3, distractors: [] },
    { leftFruit: 'banana', rightFruit: 'orange', fruitCount: 4, distractors: ['football'] },
    { leftFruit: 'strawberry', rightFruit: 'apple', fruitCount: 4, distractors: ['waterball', 'americanball'] }
];

// Ağaçların Yatay (X) Konumları - Arka Plan resmine oranla
const leftTreeX = { min: 0.10, max: 0.35 };
const rightTreeX = { min: 0.65, max: 0.90 };
// Meyvelerin Dikey (Y) Konumları - Görünen Ekrana (gh) oranla
const treeScreenY = { min: 0.15, max: 0.45 }; 

// Çakışma Önleyici Fonksiyon
function getNonOverlappingPos(zoneX, objects, minSpacing) {
    let relX, relScreenY, overlapping;
    let attempts = 0;
    do {
        relX = Math.random() * (zoneX.max - zoneX.min) + zoneX.min;
        relScreenY = Math.random() * (treeScreenY.max - treeScreenY.min) + treeScreenY.min;
        overlapping = false;
        
        for (let obj of objects) {
            if (Math.hypot(obj.relX - relX, obj.relScreenY - relScreenY) < minSpacing) {
                overlapping = true;
                break;
            }
        }
        attempts++;
    } while (overlapping && attempts < 50); 
    
    return { relX, relScreenY };
}

function startLevel(index) {
    if (index >= levels.length) index = 0;
    currentLevelIndex = index;
    const level = levels[index];
    
    gameObjects = [];
    levelTargetCount = level.fruitCount * 2;
    heldFruit = null;

    baskets = [
        { id: 'left', count: 0, w: 150, h: 100, accepts: level.leftFruit },
        { id: 'right', count: 0, w: 150, h: 100, accepts: level.rightFruit }
    ];

    const spacing = 0.08; 

    // Sol ve Sağ ağaç için meyveleri oluştur
    for(let i=0; i < level.fruitCount; i++) {
        let lPos = getNonOverlappingPos(leftTreeX, gameObjects, spacing);
        gameObjects.push({
            id: `l_${i}`, type: level.leftFruit, isFruit: true,
            relX: lPos.relX, relScreenY: lPos.relScreenY,
            size: 60, placed: false
        });

        let rPos = getNonOverlappingPos(rightTreeX, gameObjects, spacing);
        gameObjects.push({
            id: `r_${i}`, type: level.rightFruit, isFruit: true,
            relX: rPos.relX, relScreenY: rPos.relScreenY,
            size: 60, placed: false
        });
    }

    level.distractors.forEach((dist, i) => {
        const zoneX = Math.random() > 0.5 ? leftTreeX : rightTreeX;
        let dPos = getNonOverlappingPos(zoneX, gameObjects, spacing);
        gameObjects.push({
            id: `dist_${i}`, type: dist, isFruit: false,
            relX: dPos.relX, relScreenY: dPos.relScreenY,
            size: 60, placed: false
        });
    });

    popupScreen.classList.remove('active');
}

// MediaPipe Kurulumu
let handLandmarker = null;
let lastVideoTime = -1;

async function initMediaPipe() {
    try {
        const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
                modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                delegate: "GPU"
            },
            runningMode: "VIDEO",
            numHands: 1
        });
        startCamera();
    } catch (e) {
        console.error("Mediapipe yüklenemedi:", e);
    }
}

function startCamera() {
    const constraints = { video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } };
    navigator.mediaDevices.getUserMedia(constraints).then((stream) => {
        videoElement.srcObject = stream;
        videoElement.addEventListener("loadeddata", () => {
            loadingText.style.display = 'none';
            detectHands();
        });
    });
}

async function detectHands() {
    if (!handLandmarker || videoElement.paused) return;
    
    if (videoElement.currentTime !== lastVideoTime) {
        lastVideoTime = videoElement.currentTime;
        const startTimeMs = performance.now();
        const results = handLandmarker.detectForVideo(videoElement, startTimeMs);

        if (results.landmarks && results.landmarks.length > 0) {
            const indexFinger = results.landmarks[0][8];
            targetPos.x = (1 - indexFinger.x) * gw;
            targetPos.y = indexFinger.y * gh;
            
            if(!isHandVisible) {
                currentPos.x = targetPos.x;
                currentPos.y = targetPos.y;
            }
            isHandVisible = true;
        } else {
            isHandVisible = false;
        }
    }
    requestAnimationFrame(detectHands);
}

// Oyun Döngüsü
function gameLoop() {
    if (imagesLoaded < totalImages) {
        requestAnimationFrame(gameLoop);
        return;
    }

    ctx.clearRect(0, 0, gw, gh);

    // Arka Planı Çiz
    const bgImg = images.bgGame;
    let bgScale = Math.max(gw / bgImg.width, gh / bgImg.height); 
    let bgW = bgImg.width * bgScale;
    let bgH = bgImg.height * bgScale;
    let bgX = (gw - bgW) / 2;
    let bgY = gh - bgH; 

    ctx.drawImage(bgImg, bgX, bgY, bgW, bgH);

    // Sepet Pozisyonları
    baskets[0].x = bgX + bgW * 0.23; 
    baskets[0].y = gh * 0.75; 
    baskets[1].x = bgX + bgW * 0.78; 
    baskets[1].y = gh * 0.75; 

    // Fizik Güncellemesi
    if(isHandVisible || heldFruit) {
        currentPos.x += (targetPos.x - currentPos.x) * smoothing;
        currentPos.y += (targetPos.y - currentPos.y) * smoothing;
    } else {
        currentPos.x = -100; currentPos.y = -100;
    }

    // Objeleri Çiz ve Çarpışma
    gameObjects.forEach(obj => {
        if (obj.placed || (heldFruit && heldFruit.id === obj.id)) return;
        
        obj.x = bgX + bgW * obj.relX;
        obj.y = gh * obj.relScreenY;

        ctx.drawImage(images[obj.type], obj.x - obj.size/2, obj.y - obj.size/2, obj.size, obj.size);

        if (!heldFruit && isHandVisible && Math.hypot(currentPos.x - obj.x, currentPos.y - obj.y) < cursorRadius + obj.size/2) {
            if(obj.isFruit) heldFruit = obj;
        }
    });

    // Sepetleri, İçindeki Meyveleri ve Skoru Çiz
    baskets.forEach(basket => {
        if(images.basket) {
            // Sepetin arkası
            ctx.drawImage(images.basket, basket.x - basket.w/2, basket.y - basket.h/2, basket.w, basket.h);
            
            // Sepetin İçindeki Meyveler
            if (basket.count > 0) {
                let spacing = 24; // Meyveler büyüdüğü için boşluk artırıldı
                let startX = basket.x - ((basket.count - 1) * spacing) / 2;
                for(let i=0; i<basket.count; i++) {
                    // Meyvelerin boyutu 30x30'dan 40x40'a çıkarıldı, merkezleme için -15'ten -20'ye ayarlandı
                    ctx.drawImage(images[basket.accepts], startX + i*spacing - 20, basket.y - 20, 40, 40);
                }
            }

            // Sepet Skoru (Font Mali olarak değiştirildi)
            ctx.fillStyle = "white";
            ctx.font = "32px 'Mali'";
            ctx.textAlign = "center";
            ctx.strokeStyle = "black";
            ctx.lineWidth = 4;
            ctx.strokeText(basket.count, basket.x, basket.y + 35);
            ctx.fillText(basket.count, basket.x, basket.y + 35);
        }
    });

    // İmleci ve Eldeki Meyveyi Çiz
    if (isHandVisible || heldFruit) {
        ctx.beginPath();
        ctx.arc(currentPos.x, currentPos.y, cursorRadius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#333";
        ctx.stroke();
        
        ctx.font = "35px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🖐", currentPos.x, currentPos.y + 5);

        if (heldFruit) {
            ctx.drawImage(images[heldFruit.type], currentPos.x - heldFruit.size/2, currentPos.y - heldFruit.size/2 - 15, heldFruit.size, heldFruit.size);
            
            baskets.forEach(basket => {
                if (currentPos.x > basket.x - basket.w/2 && currentPos.x < basket.x + basket.w/2 &&
                    currentPos.y > basket.y - basket.h/2 && currentPos.y < basket.y + basket.h/2) {
                    
                    if (heldFruit.type === basket.accepts) {
                        heldFruit.placed = true;
                        basket.count++;
                        
                        feedbackText.text = positiveMessages[Math.floor(Math.random() * positiveMessages.length)];
                        feedbackText.alpha = 1.0;
                        feedbackText.x = basket.x;
                        feedbackText.y = basket.y - 80;
                        
                        heldFruit = null;

                        if (baskets[0].count + baskets[1].count === levelTargetCount) {
                            setTimeout(() => { popupScreen.classList.add('active'); }, 1000);
                        }
                    }
                }
            });
        }
    }

    // Geribildirim Animasyonu (Font Mali olarak değiştirildi)
    if (feedbackText.alpha > 0) {
        ctx.fillStyle = `rgba(255, 215, 0, ${feedbackText.alpha})`;
        ctx.strokeStyle = `rgba(0, 0, 0, ${feedbackText.alpha})`;
        ctx.font = "40px 'Mali'";
        ctx.lineWidth = 3;
        ctx.strokeText(feedbackText.text, feedbackText.x, feedbackText.y);
        ctx.fillText(feedbackText.text, feedbackText.x, feedbackText.y);
        
        feedbackText.y -= 1; 
        feedbackText.alpha -= 0.015; 
    }

    requestAnimationFrame(gameLoop);
}

// Buton Olayları
document.getElementById('btn-start').addEventListener('click', () => {
    mainMenu.classList.remove('active');
    gameScreen.classList.add('active');
    if(!handLandmarker) initMediaPipe();
    startLevel(0);
    gameLoop();
});

document.getElementById('btn-how-to').addEventListener('click', () => {
    howtoScreen.classList.add('active');
});

document.getElementById('btn-close-howto').addEventListener('click', () => {
    howtoScreen.classList.remove('active');
});

document.getElementById('btn-retry').addEventListener('click', () => {
    startLevel(currentLevelIndex);
});

document.getElementById('btn-next').addEventListener('click', () => {
    startLevel(currentLevelIndex + 1);
});