// app.js
import { ImageClassifier, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3";

// DOM Elementleri
const body = document.body;
const video = document.getElementById('webcam');
const overlayCanvas = document.getElementById('overlay-canvas'); // Etiketleme için canvas
const overlayCtx = overlayCanvas.getContext('2d');
const targetText = document.getElementById('target-text');
const scoreDisplay = document.getElementById('score-display');
const popup = document.getElementById('popup-overlay');
const vlmText = document.getElementById('vlm-description');
const statusText = document.getElementById('status-bar');

let score = 0;
let currentIndex = 0;
let isProcessing = false;
let isPaused = false;
let imageClassifier;

// MENÜ VE OYUN GEÇİŞ MANTIĞI
window.startGame = function() {
    body.classList.remove('menu-state');
    body.classList.add('game-state');
    // Oyun ekranına geçince kamerayı analiz etmeye başla
    setInterval(analyzeFrame, 1000); 
}

// 1. MediaPipe Modelini Yükle (ImageNet - 1000 Sınıf)
async function initializeMediaPipe() {
    targetText.innerText = "Yapay Zeka Yükleniyor... ⏳";
    statusText.innerText = "Model yükleniyor...";
    
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
    );
    
    imageClassifier = await ImageClassifier.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/image_classifier/efficientnet_lite0/float32/1/efficientnet_lite0.tflite`
        },
        maxResults: 3, // En yüksek ihtimalli 3 tahmini getir
        runningMode: "VIDEO"
    });

    statusText.innerText = "Model hazır! Kamerayı başlatılıyor...";
    startCamera();
}

// 2. Kamerayı Başlat
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480 } 
        });
        video.srcObject = stream;
        video.addEventListener("loadeddata", () => {
            updateTarget();
            statusText.innerText = "🔍 Yapay zeka kamerayı izliyor...";
            
            // Canvas boyutlarını video boyutlarıyla eşitle
            overlayCanvas.width = video.videoWidth;
            overlayCanvas.height = video.videoHeight;
        });
    } catch (err) {
        console.error("Kamera hatası:", err);
        targetText.innerText = "⚠️ Kamera Erişimi Gerekiyor!";
    }
}

function updateTarget() {
    if (nesneListesi && nesneListesi[currentIndex]) {
        targetText.innerText = `Bana bir ${nesneListesi[currentIndex].display} göster!`;
    }
}

window.skipObject = function() {
    if (isPaused) return;
    currentIndex = (currentIndex + 1) % nesneListesi.length;
    updateTarget();
}

// 3. Çerçeveyi Doğrudan Tarayıcıda Analiz Et ve Etiketle
async function analyzeFrame() {
    // Sadece oyun ekranındaysak ve duraklatılmamışsa analiz yap
    if (isProcessing || isPaused || !imageClassifier || video.videoWidth === 0 || !body.classList.contains('game-state')) return;
    isProcessing = true;

    try {
        // Doğrudan video elementini veriyoruz
        const results = imageClassifier.classifyForVideo(video, performance.now());
        
        // Canvas'ı temizle
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

        if (results.classifications.length > 0) {
            const categories = results.classifications[0].categories;
            
            // --- Nesne Etiketleme Bölümü ---
            // Sınıflandırma modelinde bounding box (çerçeve koordinatları) yoktur.
            // Bu yüzden etiketi sol üst köşeye sabit yazıyoruz.
            if (categories.length > 0) {
                const topResult = categories[0];
                const labelName = topResult.categoryName;
                const confidence = (topResult.score * 100).toFixed(0);

                // Etiket stilini ayarla
                overlayCtx.font = "bold 24px 'Sour Gummy'";
                overlayCtx.fillStyle = "lime"; // Parlak yeşil
                overlayCtx.strokeStyle = "black";
                overlayCtx.lineWidth = 3;

                // Etiketi çiz
                const labelText = `${labelName} (${confidence}%)`;
                overlayCtx.strokeText(labelText, 20, 40);
                overlayCtx.fillText(labelText, 20, 40);
            }
            // ---------------------------------

            // Modele ait tahminleri küçük harfe çevirip alıyoruz
            const bulunanlar = categories.map(c => c.categoryName.toLowerCase());
            
            const hedefObj = nesneListesi[currentIndex];
            const arananlar = hedefObj.keywords || [hedefObj.id];

            // Esnek eşleşme kontrolü
            let isMatch = false;
            for (const obj of bulunanlar) {
                for (const aranan of arananlar) {
                    if (obj.includes(aranan) || aranan.includes(obj)) {
                        isMatch = true;
                        break;
                    }
                }
                if (isMatch) break;
            }

            if (isMatch) {
                // Eşleşme sağlandı! UX iyileştirmesi için gecikme ekliyoruz.
                isPaused = true; 
                statusText.innerText = "Eşleşme sağlandı! Bekleniyor... ⏳"; // Bekleme durumu

                // 1 Saniye Gecikme (UX talebi)
                setTimeout(() => {
                    showSuccess(`Harika! Ekranda gerçekten bir ${hedefObj.display} var!`);
                }, 1000); // 1000 ms = 1 saniye
            }
        }
    } catch (e) {
        console.error("Analiz Hatası:", e);
    } finally {
        isProcessing = false;
    }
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
    statusText.innerText = "🔍 Yapay zeka kamerayı izliyor...";
}

// Uygulamayı başlat
window.addEventListener('load', initializeMediaPipe);