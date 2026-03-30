// app.js

// DOM Elementleri
const body = document.body;
const video = document.getElementById('webcam');
const overlayCanvas = document.getElementById('overlay-canvas');
const overlayCtx = overlayCanvas.getContext('2d');
const hiddenCanvas = document.getElementById('hidden-canvas');
const hiddenCtx = hiddenCanvas.getContext('2d');
const targetText = document.getElementById('target-text');
const scoreDisplay = document.getElementById('score-display');
const popup = document.getElementById('popup-overlay');
const vlmText = document.getElementById('vlm-description');
const statusText = document.getElementById('status-bar');

let score = 0;
let currentIndex = 0;
let isProcessing = false;
let isPaused = false;

// MENÜ VE OYUN GEÇİŞ MANTIĞI
window.startGame = function() {
    body.classList.remove('menu-state');
    body.classList.add('game-state');
    startCamera();
}

async function startCamera() {
    targetText.innerText = "Kamera Başlatılıyor... ⏳";
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480, facingMode: "user" } 
        });
        video.srcObject = stream;
        video.addEventListener("loadeddata", () => {
            updateTarget();
            statusText.innerText = "🔍 Hedef rengi ortadaki kutuya tut!";
            
            overlayCanvas.width = video.videoWidth;
            overlayCanvas.height = video.videoHeight;
            hiddenCanvas.width = video.videoWidth;
            hiddenCanvas.height = video.videoHeight;
            
            setInterval(analyzeColorFrame, 500); // Saniyede 2 kez rengi kontrol et
        });
    } catch (err) {
        console.error("Kamera hatası:", err);
        targetText.innerText = "⚠️ Kamera Erişimi Gerekiyor!";
    }
}

function updateTarget() {
    if (nesneListesi && nesneListesi[currentIndex]) {
        targetText.innerText = `Bana ${nesneListesi[currentIndex].display} bir nesne göster!`;
    }
}

window.skipObject = function() {
    if (isPaused) return;
    currentIndex = (currentIndex + 1) % nesneListesi.length;
    updateTarget();
}

function analyzeColorFrame() {
    if (isProcessing || isPaused || video.videoWidth === 0 || !body.classList.contains('game-state')) return;
    isProcessing = true;

    try {
        // Hedef kutusu boyutu büyütüldü (100 -> 160)
        const boxSize = 160;
        const startX = (hiddenCanvas.width - boxSize) / 2;
        const startY = (hiddenCanvas.height - boxSize) / 2;

        // Overlay'e yol gösterici kutuyu çiz (Ayna efekti için x'i ayarlayarak)
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
        overlayCtx.strokeStyle = "lime";
        overlayCtx.lineWidth = 4;
        overlayCtx.setLineDash([10, 10]);
        // Video ayna yansıması olduğu için çerçeve koordinatı
        overlayCtx.strokeRect(startX, startY, boxSize, boxSize);

        // Gizli canvas'a anlık görüntüyü çiz
        hiddenCtx.drawImage(video, 0, 0, hiddenCanvas.width, hiddenCanvas.height);

        // Merkezdeki piksellerin verisini al
        const frameData = hiddenCtx.getImageData(startX, startY, boxSize, boxSize).data;
        
        const hedefObj = nesneListesi[currentIndex];
        let targetColorCount = 0;
        let totalSampled = 0;

        // Ortalama almak yerine her 4 pikselde bir hedef rengi sayıyoruz (İnce nesneler için)
        for (let i = 0; i < frameData.length; i += 16) {
            let r = frameData[i];
            let g = frameData[i + 1];
            let b = frameData[i + 2];

            // RGB'yi HSL'ye çevir ve rengi bul
            const hsl = rgbToHsl(r, g, b);
            const pixelColor = getColorName(hsl[0], hsl[1], hsl[2]);

            // Eğer okunan piksel hedeflenen renkse sayacı artır
            if (pixelColor === hedefObj.id) {
                targetColorCount++;
            }
            totalSampled++;
        }

        // Kutu içindeki eşleşen renk oranı
        const matchRatio = targetColorCount / totalSampled;

        // Eğer kutudaki piksellerin en az %15'i aranan renkse kabul et (İnce kalem vb. için ideal oran)
        if (matchRatio >= 0.15) {
            isPaused = true; 
            statusText.innerText = "Renk eşleşti! Harikasın... ⏳"; 

            setTimeout(() => {
                showSuccess(`Mükemmel! Ekranda gerçekten ${hedefObj.display} bir şey var!`);
            }, 1000); 
        }

    } catch (e) {
        console.error("Renk Analizi Hatası:", e);
    } finally {
        isProcessing = false;
    }
}

// RGB'den HSL'ye dönüştürme fonksiyonu (Tonlama hesaplaması için)
function rgbToHsl(r, g, b) {
    r /= 255, g /= 255, b /= 255;
    let max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
        h = s = 0; 
    } else {
        let d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return [h * 360, s * 100, l * 100];
}

// Renk tonlarını esnek şekilde sınıflandıran fonksiyon
function getColorName(h, s, l) {
    // Işık ve doygunluk kontrolü
    if (l < 25) return "siyah";
    if (l > 85) return "beyaz";
    if (s < 20) return "gri";

    // Ton (Hue) aralıkları - tonlamalara izin verir
    if (h >= 0 && h < 15) return "kırmızı";
    if (h >= 15 && h < 45) return "turuncu";
    if (h >= 45 && h < 70) return "sarı";
    if (h >= 70 && h < 165) return "yeşil";
    if (h >= 165 && h < 260) return "mavi";
    if (h >= 260 && h < 315) return "mor";
    if (h >= 315 && h < 345) return "pembe";
    if (h >= 345 && h <= 360) return "kırmızı";
    return "bilinmeyen";
}

function showSuccess(description) {
    vlmText.innerText = description;
    popup.style.display = 'flex';
    score++;
    scoreDisplay.innerText = score;
}

window.closePopup = function() {
    popup.style.display = 'none';
    currentIndex = (currentIndex + 1) % nesneListesi.length;
    updateTarget();
    isPaused = false; 
    statusText.innerText = "🔍 Hedef rengi ortadaki kutuya tut!";
}