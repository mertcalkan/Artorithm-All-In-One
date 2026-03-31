import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0";

// Arayüz Elementleri
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const videoElement = document.getElementById('webcam');
const cameraContainer = document.getElementById('camera-container');
const cursorEl = document.getElementById('handCursor');

// Ses Ayarları
const bgMusic = new Audio('game.wav');
bgMusic.loop = true;
let isMusicPlaying = false;

const correctSynth = new Tone.PolySynth(Tone.Synth).toDestination();
const wrongSynth = new Tone.Synth().toDestination();

function playCorrectSound() { correctSynth.triggerAttackRelease(["C4", "E4", "G4"], "8n"); }
function playWrongSound() { wrongSynth.triggerAttackRelease("C3", "8n"); }

// Resim Yolları
const imgPaths = { apple: 'images/apple.png', banana: 'images/banana.png', basket: 'images/basket.png' };
const images = {};
const fruitTypes = ['apple', 'banana'];

for (let key in imgPaths) {
    images[key] = new Image();
    images[key].src = imgPaths[key];
}

// Oyun Durumu Değişkenleri
let gw, gh;
let inputMode = 'mouse';
let heldFruit = null;
let currentQuestion = { text: "", answer: 0 };
let fruits = [];
let basket = { x: 0, y: 0, w: 200, h: 150 };

// Fizik ve İmleç Değişkenleri
let targetPos = { x: 0, y: 0 };
let currentPos = { x: 0, y: 0 };
const smoothing = 0.15;

// ÇOKLU ÇALIŞMAYI ENGELLEYEN GEÇİŞ KİLİDİ
let isTransitioning = false; 

function resizeCanvas() {
    gw = window.innerWidth;
    gh = window.innerHeight;
    canvas.width = gw;
    canvas.height = gh;
    basket.x = gw - 250;
    basket.y = gh - 200;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- KAZANIMLARA UYGUN SORU ÜRETİCİ ---
function generateQuestion() {
    let type = Math.random() > 0.5 ? '+' : '-';
    let targetAns, a, b;
    if (type === '+') {
        targetAns = Math.floor(Math.random() * 6);
        a = Math.floor(Math.random() * (targetAns + 1));
        b = targetAns - a;
    } else {
        a = Math.floor(Math.random() * 6);
        b = Math.floor(Math.random() * (a + 1));
        targetAns = a - b;
    }
    currentQuestion.text = `${a} ${type} ${b} = ?`;
    currentQuestion.answer = targetAns;
    generateFruits();
}

function generateFruits() {
    fruits = [];
    
    // Ağacın sınırları (Ekranın sağına doğru olan ağaca tam oturması için güncellendi)
    let treeZone = { 
        minX: gw * 0.40, 
        maxX: gw * 0.75, 
        minY: gh * 0.10, 
        maxY: gh * 0.50 
    };

    fruits.push({
        id: 'correct', number: currentQuestion.answer, type: fruitTypes[Math.floor(Math.random() * fruitTypes.length)],
        x: treeZone.minX + Math.random() * (treeZone.maxX - treeZone.minX), y: treeZone.minY + Math.random() * (treeZone.maxY - treeZone.minY), size: 80
    });
    for(let i=0; i<4; i++) {
        let wrongAns;
        do { wrongAns = Math.floor(Math.random() * 6); } while (wrongAns === currentQuestion.answer);
        fruits.push({
            id: `wrong_${i}`, number: wrongAns, type: fruitTypes[Math.floor(Math.random() * fruitTypes.length)],
            x: treeZone.minX + Math.random() * (treeZone.maxX - treeZone.minX), y: treeZone.minY + Math.random() * (treeZone.maxY - treeZone.minY), size: 80
        });
    }
}

// --- FİZİK VE OTOMATİK ETKİLEŞİM DÖNGÜSÜ ---
function updatePhysics() {
    if(inputMode === 'hand') {
        currentPos.x += (targetPos.x - currentPos.x) * smoothing;
        currentPos.y += (targetPos.y - currentPos.y) * smoothing;
    } else {
        currentPos.x = targetPos.x;
        currentPos.y = targetPos.y;
    }

    // İmleci hareket ettir
    cursorEl.style.transform = `translate3d(${currentPos.x}px, ${currentPos.y}px, 0)`;

    // Eğer doğru/yanlış ses çalıyor ve geçiş yapılıyorsa etkileşimi kilitle
    if (isTransitioning) {
        requestAnimationFrame(updatePhysics);
        return;
    }

    if (!heldFruit) {
        // Otomatik Kapma Mantığı (Hover)
        let closest = fruits.find(f => Math.hypot(currentPos.x - f.x, currentPos.y - f.y) < f.size / 2);
        if (closest) {
            heldFruit = closest;
            if(inputMode === 'hand') {
                cursorEl.classList.add('pinching'); // Kamera modunda eli kapat
            } else {
                document.body.classList.add('grabbing'); // Fare modunda native grabbing
            }
        } else {
            if(inputMode === 'hand') {
                cursorEl.classList.remove('pinching');
            } else {
                document.body.classList.remove('grabbing');
            }
        }
    } else {
        // Meyve imleci takip eder
        heldFruit.x = currentPos.x;
        heldFruit.y = currentPos.y;

        // Sepetin üzerine gelindiğinde otomatik kontrol et
        if (currentPos.x > basket.x && currentPos.x < basket.x + basket.w && currentPos.y > basket.y && currentPos.y < basket.y + basket.h) {
            if (heldFruit.number === currentQuestion.answer) {
                isTransitioning = true; // Çoklu tetiklenmeyi önleyen kilit açıldı
                playCorrectSound();
                
                let droppingFruit = heldFruit; // Animasyon için referansı tutuyoruz
                heldFruit = null;

                if(inputMode === 'hand') {
                    cursorEl.classList.remove('pinching');
                } else {
                    document.body.classList.remove('grabbing');
                }
                
                // YENİ: Smooth Drop Animasyonu (Sepetin içine düşme)
                let dropAnim = setInterval(() => {
                    let targetX = basket.x + basket.w / 2;
                    let targetY = basket.y + basket.h / 2;
                    
                    droppingFruit.x += (targetX - droppingFruit.x) * 0.15;
                    droppingFruit.y += (targetY - droppingFruit.y) * 0.15;
                    droppingFruit.size *= 0.85; // Küçülerek sepete girer

                    if (droppingFruit.size < 5) {
                        clearInterval(dropAnim); // Animasyon bitince temizle
                        generateQuestion(); // Yeni soruyu üret
                        isTransitioning = false; // Kilit kapatıldı, oyun devam ediyor
                    }
                }, 30);

            } else {
                playWrongSound();
                heldFruit.x -= 200; 
                heldFruit.y -= 200;
                heldFruit = null;
                if(inputMode === 'hand') {
                    cursorEl.classList.remove('pinching');
                } else {
                    document.body.classList.remove('grabbing');
                }
            }
        }
    }

    requestAnimationFrame(updatePhysics);
}
updatePhysics();


// --- MEDIAPIPE HAND TRACKING ---
let handLandmarker = null;
let lastVideoTime = -1;

async function initMediaPipe() {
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
}

function startCamera() {
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } }).then((stream) => {
        videoElement.srcObject = stream;
        videoElement.play(); 
        videoElement.addEventListener("loadeddata", () => {
            document.getElementById('loading-cam').style.display = 'none';
            detectHands();
        });
    });
}

async function detectHands() {
    if (!handLandmarker || videoElement.paused || inputMode === 'mouse') return;
    if (videoElement.currentTime !== lastVideoTime) {
        lastVideoTime = videoElement.currentTime;
        const results = handLandmarker.detectForVideo(videoElement, performance.now());
        
        if (results.landmarks && results.landmarks.length > 0) {
            cursorEl.style.display = 'block'; 
            
            const landmarks = results.landmarks[0];
            const thumb = landmarks[4];
            const index = landmarks[8];
            const midX = (thumb.x + index.x) / 2;
            const midY = (thumb.y + index.y) / 2;
            
            targetPos.x = (1 - midX) * gw; 
            targetPos.y = midY * gh;
        }
    }
    requestAnimationFrame(detectHands);
}


// --- MOUSE KONTROLLERİ ---
window.addEventListener('mousemove', (e) => {
    if (inputMode === 'mouse') {
        targetPos.x = e.clientX;
        targetPos.y = e.clientY;
        // Fare modunda native cursor kullanıldığı için sahte cursorEl'i göstermiyoruz
    }
});


// --- OYUN ÇİZİM DÖNGÜSÜ ---
function gameLoop() {
    ctx.clearRect(0, 0, gw, gh);

    if (images.basket) {
        ctx.drawImage(images.basket, basket.x, basket.y, basket.w, basket.h);
        ctx.fillStyle = "white";
        ctx.font = "bold 40px 'Lexend'"; 
        ctx.textAlign = "center";
        ctx.strokeStyle = "black";
        ctx.lineWidth = 4;
        let textX = basket.x + basket.w / 2;
        let textY = basket.y + basket.h / 2;
        ctx.strokeText(currentQuestion.text, textX, textY);
        ctx.fillText(currentQuestion.text, textX, textY);
    }

    fruits.forEach(f => {
        if (images[f.type]) {
            ctx.drawImage(images[f.type], f.x - f.size/2, f.y - f.size/2, f.size, f.size);
            ctx.fillStyle = "white";
            ctx.font = "bold 30px 'Lexend'"; 
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.strokeStyle = "black";
            ctx.lineWidth = 3;
            ctx.strokeText(f.number, f.x, f.y);
            ctx.fillText(f.number, f.x, f.y);
        }
    });

    requestAnimationFrame(gameLoop);
}


// --- KAMERA SÜRÜKLEME ---
let isDraggingCam = false, camOffsetX = 0, camOffsetY = 0;
cameraContainer.addEventListener('mousedown', (e) => {
    isDraggingCam = true;
    camOffsetX = e.clientX - cameraContainer.getBoundingClientRect().left;
    camOffsetY = e.clientY - cameraContainer.getBoundingClientRect().top;
});
window.addEventListener('mousemove', (e) => {
    if (isDraggingCam) {
        cameraContainer.style.left = `${e.clientX - camOffsetX}px`;
        cameraContainer.style.top = `${e.clientY - camOffsetY}px`;
    }
});
window.addEventListener('mouseup', () => isDraggingCam = false);


// --- UI BUTON ETKİLEŞİMLERİ ---
document.getElementById('btn-start').addEventListener('click', async () => {
    document.getElementById('main-menu').classList.remove('active');
    document.getElementById('game-screen').classList.add('active');
    
    // Kamera alanını sadece oyun başladığında ve el modu seçiliyse görünür yapıyoruz
    if(inputMode === 'hand') {
        cameraContainer.style.display = 'block';
    } else {
        document.body.classList.add('mouse-mode'); // Mouse modu default açıksa canvas native mouse ataması
    }
    
    await Tone.start();
    bgMusic.play().catch(err => console.log("Otomatik oynatma engellendi: ", err));
    isMusicPlaying = true;
    document.getElementById('btn-music').innerText = "🔊";

    generateQuestion();
    gameLoop();
});

document.getElementById('btn-music').addEventListener('click', (e) => {
    if (isMusicPlaying) {
        bgMusic.pause();
        e.target.innerText = "🔇";
    } else {
        bgMusic.play();
        e.target.innerText = "🔊";
    }
    isMusicPlaying = !isMusicPlaying;
});

document.getElementById('btn-how-to').addEventListener('click', () => document.getElementById('howto-screen').classList.add('active'));
document.getElementById('btn-close-howto').addEventListener('click', () => document.getElementById('howto-screen').classList.remove('active'));

document.getElementById('btn-settings').addEventListener('click', () => document.getElementById('settings-screen').classList.add('active'));
document.getElementById('btn-close-settings').addEventListener('click', () => document.getElementById('settings-screen').classList.remove('active'));

// YENİ MOD SEÇİM İŞLEMLERİ
document.getElementById('btn-mode-mouse').addEventListener('click', () => {
    inputMode = 'mouse';
    document.body.classList.add('mouse-mode'); // Native mouse aktifleştirildi
    cursorEl.style.display = 'none'; // Sahte kamera elini gizle
    cameraContainer.style.display = 'none'; // Kamera alanını kapat
    document.getElementById('settings-screen').classList.remove('active');
});

document.getElementById('btn-mode-hand').addEventListener('click', () => {
    inputMode = 'hand';
    document.body.classList.remove('mouse-mode');
    cursorEl.style.display = 'block'; // Kamera elini göster
    cameraContainer.style.display = 'block'; // Kamera alanını geri getir
    if (!handLandmarker) initMediaPipe();
    else detectHands();
    document.getElementById('settings-screen').classList.remove('active');
});