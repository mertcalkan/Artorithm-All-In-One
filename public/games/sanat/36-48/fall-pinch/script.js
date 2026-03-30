import {
    HandLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.2/vision_bundle.mjs";

// --- AYARLAR ---
const GRAVITY = 0.6;
const ICON_SIZE = 140;
const PINCH_THRESHOLD = 0.05;

// --- LOGO AYARLARI ---
// Bu resimlerin assets klasöründe olduğundan emin olun
const LOGO_GUGU_SRC = '../assets/icons/guguArt.jpg';
const LOGO_ARTORITHM_SRC = '../assets/icons/artorithm.jpg';
 
// --- RESİM LİSTESİ (Düşen Figürler) ---
const imagePaths = [
    '../assets/pinch-drop/figure-1-removed.png',
    '../assets/pinch-drop/figure-2-removed.png',
    '../assets/pinch-drop/figure-3-removed.png',
    '../assets/pinch-drop/figure-4-removed.png',
    '../assets/pinch-drop/figure-5-removed.png',
    '../assets/pinch-drop/figure-6-removed.png',
    '../assets/pinch-drop/figure-7-removed.png',
    '../assets/pinch-drop/figure-8-removed.png',
    '../assets/pinch-drop/figure-9-removed.png',
    '../assets/pinch-drop/figure-10-removed.png',
    '../assets/pinch-drop/figure-11-removed.png',

    // Radiant cutout eklenenler
    '../assets/radiant-cutout/butterfly-removed.png',
    '../assets/radiant-cutout/dog-removed.png',
    '../assets/radiant-cutout/heart-removed.png',
    '../assets/radiant-cutout/lamp-removed.png',
    '../assets/radiant-cutout/notes-removed.png',
    '../assets/radiant-cutout/parachute-removed.png',
    '../assets/radiant-cutout/upman-removed.png',
    '../assets/radiant-cutout/world-removed.png'
];

// --- DEĞİŞKENLER ---
let handLandmarker = undefined;
let lastVideoTime = -1;
let items = [];
let lastResults = null;
const loadedImages = [];

// Logo Nesneleri
let imgGugu = new Image();
let imgArtorithm = new Image();

let pinchState = {
    isPinching: false,
    lastPinchTime: 0,
    cooldown: 300
};

// DOM Elementleri
const video = document.getElementById("webcam");
const canvasElement = document.getElementById("output_canvas");
const canvasCtx = canvasElement.getContext("2d");
const loadingScreen = document.getElementById("loading");
const saveBtn = document.getElementById("save-btn");
const resetBtn = document.getElementById("reset-btn");

// 1. Varlıkların Yüklenmesi (Figürler + Logolar)
function loadAssets(callback) {
    let loadedCount = 0;
    // +2 ekliyoruz çünkü figürlere ek olarak 2 tane de logo bekliyoruz
    const totalAssets = imagePaths.length + 2; 

    const checkLoad = () => {
        loadedCount++;
        if (loadedCount === totalAssets) {
            callback(); // Hepsi bitince başlat
        }
    };

    // A. Figürleri Yükle
    imagePaths.forEach(src => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
            loadedImages.push(img);
            checkLoad();
        };
        img.onerror = () => {
            console.warn("Figür bulunamadı:", src);
            checkLoad(); // Hata olsa da sayacı artır ki oyun takılmasın
        };
    });

    // B. Logoları Yükle
    imgGugu.src = LOGO_GUGU_SRC;
    imgGugu.onload = checkLoad;
    imgGugu.onerror = () => { console.warn("GUGU Logo bulunamadı"); checkLoad(); };

    imgArtorithm.src = LOGO_ARTORITHM_SRC;
    imgArtorithm.onload = checkLoad;
    imgArtorithm.onerror = () => { console.warn("Artorithm Logo bulunamadı"); checkLoad(); };
}

// --- BUTON OLAYLARI ---

// 1. YENİLEME (RESET) BUTONU
resetBtn.addEventListener('click', () => {
    items = []; // Tüm düşen nesneleri sil
});

// 2. KAYDETME (SAVE) BUTONU
saveBtn.addEventListener('click', () => {
    saveCanvasWithLogos();
});

function saveCanvasWithLogos() {
    // Geçici canvas oluştur (Orijinal çizimi bozmadan üzerine ekleme yapmak için)
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvasElement.width;
    tempCanvas.height = canvasElement.height;
    const ctx = tempCanvas.getContext('2d');

    // 1. Mevcut oyun görüntüsünü çiz
    ctx.drawImage(canvasElement, 0, 0);

    // 2. LOGOLARI EKLE (Sağ Üst Köşe Mantığı)
    const width = tempCanvas.width;
    const logoSize = 100;
    const padding = 40;
    const gap = 20;
    
    // Konum Hesaplamaları (Senin uiManager.js mantığı)
    // [GUGU] | [ARTORITHM] -> Sağ Kenar
    let artorithmX = width - padding - logoSize;
    let separatorX = artorithmX - (gap / 2) - 10;
    let guguX = separatorX - (gap / 2) - 10 - logoSize;
    let yPos = padding;

    // --- GUGU Logo (Sol taraf) ---
    ctx.save();
    ctx.beginPath();
    // Canvas arc merkezi baz alır (x, y, radius)
    ctx.arc(guguX + logoSize / 2, yPos + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    
    // Gölge
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    ctx.fillStyle = 'white';
    ctx.fill();
    
    // Maskeleme (Clip)
    ctx.clip();
    
    // Resmi Çiz
    if (imgGugu.complete && imgGugu.naturalHeight !== 0) {
        ctx.drawImage(imgGugu, guguX, yPos, logoSize, logoSize);
    }
    ctx.restore();

    // --- Ayıraç Çizgisi (Separator) ---
    ctx.save();
    ctx.strokeStyle = "white"; 
    ctx.lineWidth = 4; 
    ctx.lineCap = "round";
    
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 5;
    
    ctx.beginPath(); 
    ctx.moveTo(separatorX, yPos + 10); 
    ctx.lineTo(separatorX, yPos + logoSize - 10); 
    ctx.stroke();
    ctx.restore();

    // --- ARTORITHM Logo (Sağ taraf) ---
    ctx.save();
    ctx.beginPath();
    ctx.arc(artorithmX + logoSize / 2, yPos + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 10;
    
    ctx.fillStyle = 'white';
    ctx.fill();
    
    ctx.clip();
    
    if (imgArtorithm.complete && imgArtorithm.naturalHeight !== 0) {
        ctx.drawImage(imgArtorithm, artorithmX, yPos, logoSize, logoSize);
    }
    ctx.restore();

    // 3. İndirme İşlemi
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.download = `keith-haring-${timestamp}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
}


// 2. MediaPipe HandLandmarker Kurulumu
const createHandLandmarker = async () => {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.2/wasm"
    );
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 2
    });

    loadingScreen.querySelector("h1").innerText = "Kamera Başlatılıyor...";
    enableCam();
};

// 3. Kamera Başlatma
function enableCam() {
    if (!handLandmarker) return;

    navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "user" }
    }).then((stream) => {
        video.srcObject = stream;
        video.addEventListener("loadeddata", () => {
            loadingScreen.style.opacity = "0";
            setTimeout(() => loadingScreen.style.display = "none", 500);
            requestAnimationFrame(predictWebcam);
        });
    });
}

// 4. Oyun Döngüsü
async function predictWebcam() {
    canvasElement.width = video.videoWidth;
    canvasElement.height = video.videoHeight;
    const w = canvasElement.width;
    const h = canvasElement.height;

    // A. Video çiz (ayna efekti)
    canvasCtx.save();
    canvasCtx.translate(w, 0);
    canvasCtx.scale(-1, 1);
    canvasCtx.drawImage(video, 0, 0, w, h);
    canvasCtx.restore();

    // B. AI Algılama
    let startTimeMs = performance.now();
    if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const results = handLandmarker.detectForVideo(video, startTimeMs);
        if (results.landmarks) {
            lastResults = results;
        }
    }

    // C. Mantık
    if (lastResults && lastResults.landmarks) {
        for (const landmarks of lastResults.landmarks) {
            processHandLogic(landmarks, w, h);
        }
    }

    // D. Nesneleri çiz
    drawFallingItems();

    requestAnimationFrame(predictWebcam);
}

// 5. Pinch Mantığı
function processHandLogic(landmarks, w, h) {
    const thumb = landmarks[4];
    const index = landmarks[8];

    const x1 = (1 - thumb.x) * w;
    const y1 = thumb.y * h;
    const x2 = (1 - index.x) * w;
    const y2 = index.y * h;

    const dist = Math.hypot(x1 - x2, y1 - y2);
    const isPinchingNow = dist < (w * PINCH_THRESHOLD);

    canvasCtx.beginPath();
    canvasCtx.moveTo(x1, y1);
    canvasCtx.lineTo(x2, y2);
    canvasCtx.lineWidth = isPinchingNow ? 8 : 4;
    
    // Haring tarzı renkler
    canvasCtx.strokeStyle = isPinchingNow ? "#FF00CC" : "#FFFF00"; 
    canvasCtx.lineCap = "round";
    canvasCtx.stroke();
    
    // Siyah dış hat
    canvasCtx.lineWidth = isPinchingNow ? 4 : 2;
    canvasCtx.strokeStyle = "black";
    canvasCtx.stroke();

    const centerX = (x1 + x2) / 2;
    const centerY = (y1 + y2) / 2;

    const now = Date.now();
    if (isPinchingNow) {
        if (!pinchState.isPinching && (now - pinchState.lastPinchTime > pinchState.cooldown)) {
            spawnItem(centerX, centerY);

            canvasCtx.beginPath();
            canvasCtx.arc(centerX, centerY, 50, 0, Math.PI * 2);
            canvasCtx.fillStyle = "rgba(255, 0, 204, 0.6)";
            canvasCtx.fill();
            canvasCtx.strokeStyle = "black";
            canvasCtx.lineWidth = 3;
            canvasCtx.stroke();

            pinchState.lastPinchTime = now;
            pinchState.isPinching = true;
        }
    } else {
        if (now - pinchState.lastPinchTime > 100) {
            pinchState.isPinching = false;
        }
    }
}

// 6. Nesne Oluşturma
function spawnItem(x, y) {
    if (loadedImages.length === 0) return;

    const img = loadedImages[Math.floor(Math.random() * loadedImages.length)];

    // Orijinal boyutlar
    const originalW = img.width;
    const originalH = img.height;

    // Ölçek faktörü (ICON_SIZE içine sığacak şekilde)
    const scale = Math.min(ICON_SIZE / originalW, ICON_SIZE / originalH);

    const drawW = originalW * scale * 2; // Biraz daha büyük olsun diye *2
    const drawH = originalH * scale * 2;

    items.push({
        id: Date.now() + Math.random(),
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 20,
        vy: -15,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.1,
        img: img,
        width: drawW,
        height: drawH
    });
}

// 7. Çizim ve Fizik
function drawFallingItems() {
    items = items.filter(item => item.y < canvasElement.height + 200);

    items.forEach(item => {
        item.x += item.vx;
        item.y += item.vy;
        item.vy += GRAVITY;
        item.rotation += item.vr;

        canvasCtx.save();
        canvasCtx.translate(item.x, item.y);
        canvasCtx.rotate(item.rotation);

        // Haring Tarzı Kalın Gölge
        canvasCtx.shadowColor = "black";
        canvasCtx.shadowBlur = 0;
        canvasCtx.shadowOffsetX = 10;
        canvasCtx.shadowOffsetY = 10;

        if (item.img) {
            canvasCtx.drawImage(item.img, -item.width/2, -item.height/2, item.width, item.height);
        }
        canvasCtx.restore();
    });
}

// BAŞLAT
loadAssets(() => {
    createHandLandmarker();
});