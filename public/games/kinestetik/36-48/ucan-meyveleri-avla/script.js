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
const btnSound = document.getElementById('btn-sound'); 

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
    bgGame: 'images/bg-game.png',
    apple: 'images/apple.png',
    pear: 'images/pear.png',
    banana: 'images/banana.png',
    orange: 'images/orange.png',
    strawberry: 'images/strawberry.png',
    basket: 'images/basket.png',
    americanball: 'images/americanball.png',
    football: 'images/football.png',
    waterball: 'images/waterball.png'
};

const images = {};
let imagesLoaded = 0;
const totalImages = Object.keys(imgPaths).length;

for (let key in imgPaths) {
    images[key] = new Image();
    images[key].src = imgPaths[key];
    images[key].onload = () => imagesLoaded++;
}

// --- SES VE MÜZİK AYARLARI ---
const bgMusic = new Audio('game.wav');
bgMusic.loop = true;
bgMusic.volume = 0.3; 
let catchSynth;
let isMuted = false; 

// Ses Açma/Kapama İşlevi
btnSound.addEventListener('click', () => {
    isMuted = !isMuted;
    bgMusic.muted = isMuted;
    Tone.Destination.mute = isMuted; 
    btnSound.innerText = isMuted ? '🔇' : '🔊';
});

// Oyun Değişkenleri
let isGameRunning = false;
let isGameOver = false; 
let currentPos = { x: gw/2, y: gh/2 };
let targetPos = { x: gw/2, y: gh/2 };
// GÜNCELLEME: Titremeyi (Jitter) kesmek için puzzle oyunundaki 0.15 değeri uygulandı
const smoothing = 0.15; 
let isHandVisible = false;

// İlerleme Mantığı
const targetFruitPerBasket = 12; 
const maxBasketsToWin = 5; 
let currentCaughtFruits = 0;
let filledBasketsCount = 0;

let flyingObjects = [];
let spawnTimer = 0;
const fruitsList = ['apple', 'pear', 'banana', 'orange', 'strawberry'];
const distractorsList = ['americanball', 'football', 'waterball'];

// Animasyon ve Görsel Biriktirme Dizileri
let animatingFruits = [];
let caughtFruitsVisuals = [];
let completedBaskets = []; 

// Sepet Ayarları
const basketWidth = 180; 
const basketHeight = 140; 
const hitboxRadius = 75; 
const fruitInsideSize = 65; 

// --- KAMERA SÜRÜKLEME MANTIĞI ---
let isDraggingCam = false;
let camOffsetX, camOffsetY;

videoElement.addEventListener('mousedown', (e) => {
    isDraggingCam = true;
    camOffsetX = e.clientX - videoElement.offsetLeft;
    camOffsetY = e.clientY - videoElement.offsetTop;
    videoElement.classList.add('dragging');
});

videoElement.addEventListener('touchstart', (e) => {
    isDraggingCam = true;
    const touch = e.touches[0];
    camOffsetX = touch.clientX - videoElement.offsetLeft;
    camOffsetY = touch.clientY - videoElement.offsetTop;
    videoElement.classList.add('dragging');
}, { passive: true });

window.addEventListener('mousemove', (e) => {
    if (isDraggingCam) {
        let newX = e.clientX - camOffsetX;
        let newY = e.clientY - camOffsetY;
        videoElement.style.left = `${newX}px`;
        videoElement.style.top = `${newY}px`;
    }
});

window.addEventListener('touchmove', (e) => {
    if (isDraggingCam) {
        const touch = e.touches[0];
        let newX = touch.clientX - camOffsetX;
        let newY = touch.clientY - camOffsetY;
        videoElement.style.left = `${newX}px`;
        videoElement.style.top = `${newY}px`;
    }
}, { passive: true });

window.addEventListener('mouseup', () => {
    isDraggingCam = false;
    videoElement.classList.remove('dragging');
});
window.addEventListener('touchend', () => {
    isDraggingCam = false;
    videoElement.classList.remove('dragging');
});
// ---------------------------------

function resetGame() {
    currentCaughtFruits = 0;
    filledBasketsCount = 0;
    flyingObjects = [];
    animatingFruits = [];
    caughtFruitsVisuals = [];
    completedBaskets = []; 
    isGameRunning = true;
    isGameOver = false; 
    canvas.classList.remove('blurred'); 
    videoElement.classList.remove('blurred'); 
    popupScreen.classList.remove('active');
    videoElement.classList.add('active'); 
}

function spawnObject() {
    const isFruit = Math.random() > 0.2;
    const type = isFruit 
        ? fruitsList[Math.floor(Math.random() * fruitsList.length)] 
        : distractorsList[Math.floor(Math.random() * distractorsList.length)];

    let x = -80; 
    let y = Math.random() * (gh - 400) + 300; 

    let vx = Math.random() * 3 + 4; 
    let vy = -(Math.random() * 4 + 4); 
    let gravity = 0.06; 

    flyingObjects.push({
        x: x, y: y, vx: vx, vy: vy, gravity: gravity, type: type, isFruit: isFruit,
        size: 87.5,
        rotation: 0, rotationSpeed: (Math.random() - 0.5) * 0.05,
        active: true, waveTime: Math.random() * 100 
    });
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
            startLoops(); // GÜNCELLEME: Puzzle oyunundaki gibi algılama döngüsünü başlatır
        });
    });
}

// GÜNCELLEME: Puzzle yaklaşımı kullanıldı, algılama (detection) ayrı asenkron döngüye alındı
function startLoops() {
    const detectionLoop = async () => {
        await detectHands();
        requestAnimationFrame(detectionLoop);
    };
    detectionLoop();
}

async function detectHands() {
    if (!handLandmarker || videoElement.paused) return;
    
    if (videoElement.currentTime !== lastVideoTime) {
        lastVideoTime = videoElement.currentTime;
        const startTimeMs = performance.now();
        const results = handLandmarker.detectForVideo(videoElement, startTimeMs);

        if (results.landmarks && results.landmarks.length > 0) {
            const centerLandmark = results.landmarks[0][9]; 
            targetPos.x = (1 - centerLandmark.x) * gw;
            targetPos.y = centerLandmark.y * gh;
            
            if(!isHandVisible) {
                currentPos.x = targetPos.x;
                currentPos.y = targetPos.y;
            }
            isHandVisible = true;
        } else {
            isHandVisible = false;
        }
    }
}

function checkWinCondition() {
    if(currentCaughtFruits >= targetFruitPerBasket) {
        
        completedBaskets.push({
            fruits: [...caughtFruitsVisuals],
            animScale: 0 
        });

        currentCaughtFruits = 0;
        caughtFruitsVisuals = []; 
        filledBasketsCount++;
        
        if(filledBasketsCount >= maxBasketsToWin) {
            isGameOver = true; 
            
            canvas.classList.add('blurred');
            videoElement.classList.add('blurred');
            
            popupScreen.classList.add('active');
            
            // GÜNCELLEME: bgMusic.pause() kaldırıldı, oyun bittiğinde müzik çalmaya devam eder!
        }
    }
}

function gameLoop() {
    if (imagesLoaded < totalImages) {
        requestAnimationFrame(gameLoop);
        return;
    }

    ctx.clearRect(0, 0, gw, gh);

    if(isGameRunning) {
        ctx.drawImage(images.bgGame, 0, 0, gw, gh);

        if(isHandVisible) {
            // Fizik güncellemeleri, animasyon döngüsü içinde çok daha pürüzsüz çalışacak
            currentPos.x += (targetPos.x - currentPos.x) * smoothing;
            currentPos.y += (targetPos.y - currentPos.y) * smoothing;
        }

        if(!isGameOver) {
            spawnTimer++;
            if(spawnTimer > 80) { 
                spawnObject();
                spawnTimer = 0;
            }
        }

        // --- 1. UÇAN OBJELERİ GÜNCELLE VE ÇİZ ---
        for (let i = flyingObjects.length - 1; i >= 0; i--) {
            let obj = flyingObjects[i];
            
            if (isGameOver) {
                obj.vx *= 0.90;
                obj.vy *= 0.90;
                obj.rotationSpeed *= 0.90;
                obj.gravity = 0; 
            } else {
                obj.vy += obj.gravity; 
            }

            obj.waveTime += 0.05;
            
            obj.x += obj.vx; 
            obj.y += obj.vy;
            obj.rotation += obj.rotationSpeed;

            ctx.save();
            ctx.translate(obj.x, obj.y);
            ctx.rotate(obj.rotation);
            ctx.drawImage(images[obj.type], -obj.size/2, -obj.size/2, obj.size, obj.size);
            ctx.restore();

            let basketCenterY = currentPos.y - basketHeight/2 - 20;

            if (!isGameOver && isHandVisible && obj.isFruit && obj.active) {
                let dist = Math.hypot(currentPos.x - obj.x, basketCenterY - obj.y);
                if (dist < hitboxRadius + obj.size/2) {
                    obj.active = false; 
                    
                    if(catchSynth) {
                        catchSynth.triggerAttackRelease("E5", "32n");
                    }
                    
                    animatingFruits.push({
                        x: obj.x, y: obj.y, type: obj.type, size: obj.size,
                        targetOffsetX: (Math.random() - 0.5) * 60, 
                        targetOffsetY: (Math.random() - 0.5) * 20 - 10, 
                        progress: 0
                    });

                    flyingObjects.splice(i, 1);
                    continue;
                }
            }

            if (obj.y > gh + 100 || obj.x > gw + 150) {
                flyingObjects.splice(i, 1);
            }
        }

        // --- 2: TAMAMLANAN SEPETLERİ EKRANIN ALTINA DİZ ---
        const startX = 100; 
        const startY = gh - basketHeight / 2 - 20; 

        for (let i = 0; i < completedBaskets.length; i++) {
            let b = completedBaskets[i];
            
            if (b.animScale < 1) {
                b.animScale += 0.06;
                if(b.animScale > 1) b.animScale = 1;
            }

            let basketX = startX + i * (basketWidth + 20); 
            
            ctx.save();
            ctx.translate(basketX, startY);
            ctx.scale(b.animScale, b.animScale); 

            ctx.drawImage(images.basket, -basketWidth/2, -basketHeight/2, basketWidth, basketHeight);
            
            for (let f of b.fruits) {
                ctx.drawImage(images[f.type], f.offsetX - fruitInsideSize/2, f.offsetY - fruitInsideSize/2, fruitInsideSize, fruitInsideSize);
            }
            
            ctx.restore();
        }

        // --- 3. AKTİF OYUNCU SEPETİ VE EL İMLECİ ---
        let basketY = currentPos.y - basketHeight/2 - 30; 

        if (isHandVisible) {
            ctx.beginPath();
            ctx.arc(currentPos.x, currentPos.y, 35, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = "rgba(255, 255, 255, 1.0)"; 
            ctx.stroke();

            ctx.font = "30px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🖐", currentPos.x, currentPos.y + 2);

            ctx.drawImage(images.basket, currentPos.x - basketWidth/2, basketY - basketHeight/2, basketWidth, basketHeight);

            for(let f of caughtFruitsVisuals) {
                ctx.drawImage(images[f.type], currentPos.x + f.offsetX - fruitInsideSize/2, basketY + f.offsetY - fruitInsideSize/2, fruitInsideSize, fruitInsideSize);
            }
        }

        // --- 4. SEPETE DÜŞME ANİMASYONU ---
        for (let i = animatingFruits.length - 1; i >= 0; i--) {
            let anim = animatingFruits[i];
            anim.progress += 0.08; 
            
            let targetX = currentPos.x + anim.targetOffsetX;
            let targetY = basketY + anim.targetOffsetY;

            anim.x += (targetX - anim.x) * 0.2;
            anim.y += (targetY - anim.y) * 0.2;
            
            let currentSize = anim.size - ((anim.size - fruitInsideSize) * anim.progress); 

            ctx.drawImage(images[anim.type], anim.x - currentSize/2, anim.y - currentSize/2, currentSize, currentSize);

            if (anim.progress >= 1) {
                caughtFruitsVisuals.push({
                    type: anim.type,
                    offsetX: anim.targetOffsetX,
                    offsetY: anim.targetOffsetY
                });
                animatingFruits.splice(i, 1);
                currentCaughtFruits++;
                checkWinCondition(); 
            }
        }

        // --- 5. HUD: SAĞ ÜST KÖŞE MEYVE SAYACI ---
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.beginPath();
        ctx.roundRect(gw - 180, 20, 160, 60, 15);
        ctx.fill();

        ctx.fillStyle = "white";
        ctx.font = "bold 22px 'Mali'";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`Meyve: ${currentCaughtFruits}/${targetFruitPerBasket}`, gw - 100, 50);
    }

    requestAnimationFrame(gameLoop);
}
// Render (Çizim/Fizik) döngüsü her zaman devam eder
requestAnimationFrame(gameLoop);

// --- BUTON OLAYLARI VE SES BAŞLATMA ---
document.getElementById('btn-start').addEventListener('click', async () => {
    await Tone.start();
    
    if(!catchSynth) {
        catchSynth = new Tone.Synth({
            oscillator: { type: "sine" },
            envelope: { attack: 0.01, decay: 0.1, sustain: 0, release: 0.1 }
        }).toDestination();
        catchSynth.volume.value = -8; 
    }

    if (!isMuted) {
        bgMusic.play().catch(e => console.log("Müzik çalınamadı:", e));
    }

    mainMenu.classList.remove('active');
    gameScreen.classList.add('active');
    if(!handLandmarker) initMediaPipe();
    resetGame();
});

document.getElementById('btn-how-to').addEventListener('click', () => {
    howtoScreen.classList.add('active');
});

document.getElementById('btn-close-howto').addEventListener('click', () => {
    howtoScreen.classList.remove('active');
});

document.getElementById('btn-retry').addEventListener('click', () => {
    resetGame();
    // GÜNCELLEME: Yeniden Oyna'ya basıldığında müzik başa (0. saniyeye) döner
    bgMusic.currentTime = 0;
    if (!isMuted) bgMusic.play();
});

document.getElementById('btn-home').addEventListener('click', () => {
    isGameRunning = false;
    isGameOver = false;
    
    canvas.classList.remove('blurred'); 
    videoElement.classList.remove('blurred'); 
    
    popupScreen.classList.remove('active');
    gameScreen.classList.remove('active');
    mainMenu.classList.add('active');
    videoElement.classList.remove('active');
    
    bgMusic.pause();
    bgMusic.currentTime = 0;
});