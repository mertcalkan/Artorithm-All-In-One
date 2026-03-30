/* -----------------------------
  Emotion Game with face-api.js
  ----------------------------- */

const EMOTIONS = ['happy','sad','angry','surprised','neutral','fearful','disgusted'];
const EMOTION_LABELS = { happy:'Happy', sad:'Sad', angry:'Angry', surprised:'Surprised', neutral:'Neutral', fearful:'Fearful', disgusted:'Disgusted' };

// DOM Elementleri
const video = document.getElementById('video');
const canvas = document.getElementById('overlay');
const ctx = canvas.getContext('2d');
const targetWordEl = document.getElementById('targetWord');
const targetHintEl = document.getElementById('targetHint');
const feedbackEl = document.getElementById('feedback');
const detectedEl = document.getElementById('detected');
const confidenceLevelEl = document.getElementById('confidenceLevel');
const statusText = document.getElementById('statusText');
const celebrateEl = document.getElementById('celebrate');
const startBtn = document.getElementById('startBtn'); // Bu, OYUN içindeki butondur
const nextBtn = document.getElementById('nextBtn');
const helpBtn = document.getElementById('helpBtn');
const muteBtn = document.getElementById('muteBtn');

// Oyun Durumu
let muted = false;
let running = false;
let target = null;
let lastStable = null;
let stableTimer = null;
const HOLD_MS = 900;
let emotionHistory = [];
const HISTORY_LENGTH = 6;
let modelsLoaded = false;
let detectionActive = true; 

// <-- YENİ: Adil dağılım için "Karıştırılmış Torba" sistemi
const kidFriendlyEmotions = ['happy','sad','angry','surprised','neutral'];
let emotionBag = []; // Bu bizim "duygu torbamız"

// <-- YENİ: Fisher-Yates (Knuth) Karıştırma Algoritması
// Bir diziyi yerinde karıştırır
function shuffleArray(array) {
  let currentIndex = array.length,  randomIndex;
  
  // Kalan eleman varken...
  while (currentIndex != 0) {
    // Kalan bir elemanı seç...
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    // Ve onu mevcut elemanla değiştir.
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
  return array;
}

// <-- YENİ: Torbayı yeniden dolduran ve karıştıran fonksiyon
function refillEmotionBag() {
  console.log("Duygu torbası boş. Yeniden dolduruluyor...");
  emotionBag = [...kidFriendlyEmotions]; // Listeyi kopyala
  shuffleArray(emotionBag); // Karıştır

  // (ÖNEMLİ KONTROL) Yeni torbanın *son* elemanı (pop() ile alınacak), 
  // bir önceki hedefle (target) aynı mı?
  if (emotionBag[emotionBag.length - 1] === target) {
    // Evet, aynı. Basitçe son elemanı ilk elemanla değiştir.
    // [A, B, C, D, E] (E == target) -> [E, B, C, D, A]
    // Artık pop() A'yı alacak, E'yi değil.
    console.log("Torbada tekrar engellendi. Son eleman '" + target + "' başa alınıyor.");
    let last = emotionBag[emotionBag.length - 1];
    let first = emotionBag[0];
    emotionBag[0] = last;
    emotionBag[emotionBag.length - 1] = first;
  }
}

/* Speak fonksiyonu (Değişiklik yok, önceki güncelleme geçerli)
*/
function speak(text){
  if(muted) return;
  try{
    detectionActive = false;
    statusText.textContent = 'Listen... 👂';
    
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.95;

    u.onstart = () => {
      detectionActive = false;
    };

    u.onend = () => {
      statusText.textContent = 'Get ready...';
      setTimeout(() => {
        detectionActive = true;
        statusText.textContent = 'Camera ready';
      }, 1500); 
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch(e){
    console.warn('speech failed', e);
    detectionActive = true;
  }
}

// UI Fonksiyonları
function setTarget(emotion){
  target = emotion;
  targetWordEl.textContent = emotion ? emotion.toUpperCase() : 'READY';
  targetHintEl.textContent = EMOTION_LABELS[emotion] || 'Press Start';
}

// <-- DEĞİŞTİRİLDİ: Artık "Torba" sistemini kullanıyor
function randomTarget(){
  // 1. Torba boşsa, yeniden doldur ve karıştır.
  if (emotionBag.length === 0) {
    refillEmotionBag();
  }
  
  // 2. Artık güvenle torbadan bir duygu çekebiliriz.
  let newEmotion = emotionBag.pop(); // Torbanın sonundan bir duygu al
  
  setTarget(newEmotion);
  feedbackEl.textContent = `Make a ${EMOTION_LABELS[target].toLowerCase()} face!`;
  speak(EMOTION_LABELS[target].toLowerCase()); // Bu, algılamayı duraklatacaktır
}

function showCelebrate(){
  celebrateEl.classList.add('show');
  celebrateEl.setAttribute('aria-hidden','false');
  setTimeout(()=>{ celebrateEl.classList.remove('show'); celebrateEl.setAttribute('aria-hidden','true'); }, 1200);
}

// Çizim fonksiyonları (Değişiklik yok)
function clearCanvas(){ ctx.clearRect(0,0,canvas.width,canvas.height); }

function drawFrameAndDetections(videoEl, detections){
  const w = videoEl.videoWidth || 640;
  const h = videoEl.videoHeight || 480;
  if(canvas.width !== w || canvas.height !== h){
    canvas.width = w; canvas.height = h;
  }
  ctx.save();
  ctx.translate(w,0);
  ctx.scale(-1,1);
  ctx.drawImage(videoEl, 0, 0, w, h);
  ctx.restore();
  if(!detections || detections.length === 0) return;
  ctx.save();
  ctx.translate(w,0);
  ctx.scale(-1,1);
  detections.forEach(d => {
    const box = d.detection.box;
    ctx.strokeStyle = '#007BFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
    if(d.expressions && detectionActive){
      const sorted = d.expressions.asSortedArray();
      if(sorted && sorted.length>0){
        const top = sorted[0];
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '16px "Urbanist"';
        ctx.fillText(`${top.expression} (${Math.round(top.probability*100)}%)`, box.x, box.y - 8);
      }
    }
  });
  ctx.restore();
}

// detectBestEmotion fonksiyonu (Değişiklik yok)
function detectBestEmotion(detection){
  if(!detection || !detection.expressions) return null;
  const expr = detection.expressions;
  const base = {
    happy: expr.happy || 0,
    sad: expr.sad || 0,
    angry: expr.angry || 0,
    surprised: expr.surprised || 0,
    neutral: expr.neutral || 0,
    fearful: expr.fearful || 0,
    disgusted: expr.disgusted || 0
  };
  let mouthOpen = 0;
  let browToEye = 0;
  try {
    const pts = detection.landmarks.positions;
    const p62 = pts[62], p66 = pts[66];
    if(p62 && p66){
      mouthOpen = Math.hypot(p62.x - p66.x, p62.y - p66.y);
    }
    const b21 = pts[21], b22 = pts[22], e38 = pts[38], e43 = pts[43];
    if(b21 && b22 && e38 && e43){
      const browY = (b21.y + b22.y)/2;
      const eyeY = (e38.y + e43.y)/2;
      browToEye = Math.abs(eyeY - browY);
    }
    const boxH = detection.detection.box.height || 1;
    mouthOpen = mouthOpen / boxH;
    browToEye = browToEye / boxH;
  } catch(e){ }
  const adjusted = Object.assign({}, base);
  if(mouthOpen > 0.08) adjusted.surprised += 0.45;
  if(browToEye > 0 && browToEye < 0.035) adjusted.angry += 0.45;
  if(adjusted.happy > 0.35 && mouthOpen > 0.03) adjusted.happy += 0.25;
  const sum = Object.values(adjusted).reduce((a,b)=>a+b,0) || 1;
  Object.keys(adjusted).forEach(k => adjusted[k] = adjusted[k] / sum);
  let bestLabel = null;
  let bestScore = 0;
  for(const k of Object.keys(adjusted)){
    if(adjusted[k] > bestScore){
      bestScore = adjusted[k];
      bestLabel = k;
    }
  }
  if(bestScore >= 0.40){
    return { label: bestLabel, score: bestScore };
  }
  return null;
}

// Algılama döngüsü (Değişiklik yok, önceki güncelleme geçerli)
function addToHistoryAndSmooth(label){
  if(!label) return null;
  emotionHistory.push(label);
  if(emotionHistory.length > HISTORY_LENGTH) emotionHistory.shift();
  const freq = {};
  emotionHistory.forEach(e => freq[e] = (freq[e] || 0) + 1 );
  let most = null, count = 0;
  Object.keys(freq).forEach(k => { if(freq[k] > count){ count = freq[k]; most = k; }});
  return most;
}

function handleStableDetection(currentLabel){
  if(!currentLabel) return;
  const smoothed = addToHistoryAndSmooth(currentLabel);
  if(!smoothed) return;
  if(smoothed === lastStable) return;
  lastStable = smoothed;
  if(stableTimer) clearTimeout(stableTimer);
  stableTimer = setTimeout(()=>{
    detectedEl.textContent = EMOTION_LABELS[lastStable] || lastStable;
    
    if(running && target && lastStable === target){
      const matchedEmotion = target;
      target = null; // Tekrar eşleşmeyi engelle

      feedbackEl.textContent = `🎉 That's ${EMOTION_LABELS[matchedEmotion].toLowerCase()} — well done!`;
      speak('Congratulations!');
      showCelebrate();
      setTimeout(()=>{
        randomTarget(); // Yeni ve farklı bir duygu al
        emotionHistory = [];
      }, 1400);
    } else if(running && target){
      feedbackEl.textContent = `Try to make a ${EMOTION_LABELS[target].toLowerCase()} face.`;
    }
  }, HOLD_MS);
}


// Model yükleme ve Ana Döngü (Değişiklik yok)
async function loadModels(){
  statusText.textContent = 'Loading face-api models from /models ...';
  try {
    const modelPath = 'models';
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(modelPath),
      faceapi.nets.faceLandmark68Net.loadFromUri(modelPath),
      faceapi.nets.faceExpressionNet.loadFromUri(modelPath)
    ]);
    modelsLoaded = true;
    statusText.textContent = 'Models loaded! Press Start to play.';
    startBtn.disabled = false;
    nextBtn.disabled = false;
  } catch(err){
    console.error('Model load error:', err);
    statusText.textContent = 'Failed to load models. Check /models folder and server.';
  }
}

let rafId = null;

async function startCameraAndLoop(){
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video:{ width:640, height:480, facingMode:'user' }, audio:false });
    video.srcObject = stream;
    await video.play();
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    running = true;
    emotionHistory = Array(HISTORY_LENGTH).fill('neutral');
    statusText.textContent = 'Camera ready — show your face!';
    detectionActive = true; 

    async function loop(){
      if(!running) return;
      
      let detections = [];
      try {
        const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.4 });
        detections = await faceapi.detectAllFaces(video, options).withFaceLandmarks().withFaceExpressions();
        drawFrameAndDetections(video, detections);

        if (!detectionActive) { // Konuşma sırasında algılama yapma
          rafId = requestAnimationFrame(loop);
          return; 
        }

        if(detections && detections.length > 0){
          const det = detections[0];
          const rawSorted = det.expressions.asSortedArray();
          if(rawSorted && rawSorted.length>0){
            const top = rawSorted[0];
            const conf = Math.round(top.probability * 100);
            confidenceLevelEl.style.width = `${conf}%`;
          } else {
            confidenceLevelEl.style.width = '0%';
          }
          const best = detectBestEmotion(det);
          if(best && best.label){
            handleStableDetection(best.label);
          }
        } else {
          detectedEl.textContent = '—';
          confidenceLevelEl.style.width = '0%';
        }
      } catch(err){
        console.error('Detection loop error:', err);
      }
      rafId = requestAnimationFrame(loop);
    }
    loop();
  } catch(err){
    console.error('Camera start error:', err);
    statusText.textContent = 'Camera error: please allow camera and refresh.';
    feedbackEl.textContent = 'Please allow camera access and refresh the page.';
  }
}

function stopCamera(){
  if(video.srcObject){
    video.srcObject.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  }
  if(rafId) cancelAnimationFrame(rafId);
  running = false;
  clearCanvas();
  statusText.textContent = 'Stopped';
  confidenceLevelEl.style.width = '0%';
  detectedEl.textContent = '—';
  targetWordEl.textContent = 'READY';
  emotionHistory = [];
  detectionActive = false;
}

// UI Butonları (Değişiklik yok)
startBtn.addEventListener('click', async () => {
  if(!running){
    if(!modelsLoaded){
      statusText.textContent = 'Models not ready yet...';
      return;
    }
    startBtn.textContent = 'Stop Game';
    statusText.textContent = 'Starting camera…';
    await startCameraAndLoop();
    setTimeout(()=>{
      randomTarget();
      feedbackEl.textContent = 'Listen and make the face! Keep your face visible.';
      speak('Let us learn feelings! Make the face I say.');
    }, 800);
  } else {
    startBtn.textContent = 'Start Game';
    stopCamera();
    window.speechSynthesis.cancel();
    detectionActive = true;
    statusText.textContent = 'Stopped';
  }
});

nextBtn.addEventListener('click', () => {
  if(running){
    randomTarget();
    emotionHistory = [];
    window.speechSynthesis.cancel();
  }
});

helpBtn.addEventListener('click', () => {
  const text = "I'll say an emotion, like happy or surprised. Make the same face and hold it until the game says congratulations.";
  feedbackEl.textContent = 'Help: ' + text;
  speak(text);
});

muteBtn.addEventListener('click', () => {
  muted = !muted;
  muteBtn.innerHTML = muted ? '🔇 Unmute' : '🔊 Mute';
  muteBtn.setAttribute('aria-pressed', String(muted));
});

/* Initialize */
setTarget(null);
loadModels();


/* -----------------------------------
   YENİ EKLENEN KOD: EKRAN DEĞİŞİMİ
   ----------------------------------- */
const entryScreen = document.getElementById('entry-screen');
const gameScreen = document.getElementById('game-screen');
const entryStartBtn = document.getElementById('entryStartBtn');

if (entryStartBtn) {
  entryStartBtn.addEventListener('click', () => {
    // Giriş ekranını gizle
    entryScreen.style.display = 'none';
    
    // Oyun ekranını göster
    // 'display: block' yerine 'display: flex' kullanmak body stiliyle daha uyumlu
    gameScreen.style.display = 'flex'; 
    gameScreen.style.flexDirection = 'column';
    gameScreen.style.alignItems = 'center';
  });
}