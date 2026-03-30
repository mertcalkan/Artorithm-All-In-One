/* -------------------
  Oyun sabitleri ve durumu
-------------------- */
const WORDS = {
  1:'ONE',2:'TWO',3:'THREE',4:'FOUR',5:'FIVE',
  6:'SIX',7:'SEVEN',8:'EIGHT',9:'NINE',10:'TEN'
};

// DOM Elemanları (YENİ ID'LERE GÜNCELLENDİ)
const entryScreen = document.getElementById('entry-screen');
const entryStartBtn = document.getElementById('entryStartBtn');
const gameScreen = document.getElementById('game-screen');

const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('overlay');
const canvasCtx = canvasElement.getContext('2d');

const startBtn = document.getElementById('startBtn');
const newBtn = document.getElementById('newBtn');
const helpBtn = document.getElementById('helpBtn');
const muteBtn = document.getElementById('muteBtn');
const modeCheckbox = document.getElementById('modeCheckbox');

const targetWordEl = document.getElementById('targetWord');
const targetHintEl = document.getElementById('targetHint'); // Güncellendi
const feedbackEl = document.getElementById('feedback');
const detectedEl = document.getElementById('detected');
const statusTextEl = document.getElementById('statusText'); // Güncellendi
const celebrateEl = document.getElementById('celebrate');   // Güncellendi

// Oyun durumu
let twoHandMode = false;
let started = false;
let targetNumber = null;
let muted = false;

// Düzeltme/gecikme
let lastStableCount = -1;
let stableTimer = null;

// MediaPipe / Hands kurulumu
let hands;   // MediaPipe Hands örneği
let camera;  // Kamera yardımcısı

// Oyun seçenekleri
const MATCH_HOLD_MS = 600; 
const SHOW_DURATION_MS = 1000; 

/* -------------------
  Oyun fonksiyonları
-------------------- */

/* yardımcı: konuşma */
function speak(text){
  if (muted) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.95;
    u.pitch = 1.1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch(e){ console.warn('speech fail', e); }
}

/* Sayıyı ekrana ayarla (Güncellendi) */
function setTarget(n){
  targetNumber = n;
  targetWordEl.textContent = WORDS[n] || String(n);
  targetHintEl.textContent = `Show ${WORDS[n].toLowerCase()} fingers`;
}

/* akıllıca yeni sayı seç */
function pickNewNumber(){
  const max = twoHandMode ? 10 : 5;
  let n = targetNumber;
  
  if (n === null) {
    n = Math.floor(Math.random() * max) + 1;
  } else {
    while(n === targetNumber){
      n = Math.floor(Math.random() * max) + 1;
    }
  }
  
  setTarget(n);
  feedbackEl.textContent = `Show ${WORDS[n].toLowerCase()} fingers with ${twoHandMode ? 'one or both hands' : 'one hand'}.`;
  
  speak(WORDS[n].toLowerCase());
}

/* UI yardımcıları (Güncellendi) */
function setStatus(txt){
  statusTextEl.textContent = txt;
}

function setDetected(n){
  detectedEl.textContent = (n === null) ? '—' : n;
}

/* Parmak sayma algoritması */
function countFingersForHand(landmarks, handedness){
  if(!landmarks || landmarks.length < 21) return 0;
  
  let fingers = {4:0,8:0,12:0,16:0,20:0};

  const x4 = landmarks[4].x, x3 = landmarks[3].x;
  if(handedness === 'Right'){
    if(x4 < x3) fingers[4] = 1;
  } else {
    if(x4 > x3) fingers[4] = 1;
  }

  if(landmarks[8].y < landmarks[6].y) fingers[8] = 1;
  if(landmarks[12].y < landmarks[10].y) fingers[12] = 1;
  if(landmarks[16].y < landmarks[14].y) fingers[16] = 1;
  if(landmarks[20].y < landmarks[18].y) fingers[20] = 1;

  return Object.values(fingers).reduce((a,b)=>a+b,0);
}

/* Sabit sayıyı işle */
function handleStableCount(currentCount){
  if(currentCount === lastStableCount) return;
  lastStableCount = currentCount;
  if(stableTimer) clearTimeout(stableTimer);
  stableTimer = setTimeout(()=>{
    onStableCount(currentCount);
  }, MATCH_HOLD_MS);
}

/* Sabit bir parmak sayısı gözlemlendiğinde çağrılır (Güncellendi) */
function onStableCount(count){
  setDetected(count);
  
  if(started && targetNumber !== null){
    if(count === targetNumber){
      // === BAŞARI ===
      targetHintEl.textContent = 'Well done!';
      speak('Congratulations!');
      
      // Popup'ı göster
      celebrateEl.setAttribute('aria-hidden', 'false');
      
      feedbackEl.textContent = '🎉 Congratulations!';
      
      // Popup'ı gecikmeyle kaldır ve yeni sayı seç
      setTimeout(()=>{
        celebrateEl.setAttribute('aria-hidden', 'true'); // Popup'ı gizle
        pickNewNumber();
      }, SHOW_DURATION_MS + 700);

    } else {
      // === BAŞARISIZ (ama deniyor) ===
      feedbackEl.textContent = `Try again — show ${WORDS[targetNumber].toLowerCase()}.`;
    }
  }
}

/* MediaPipe onResults işleyicisi */
function onResults(results){
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;
  canvasCtx.clearRect(0,0,canvasElement.width, canvasElement.height);

  let totalCount = 0;
  
  if(results.multiHandLandmarks && results.multiHandLandmarks.length){
    for(let i=0;i<results.multiHandLandmarks.length;i++){
      const landmarks = results.multiHandLandmarks[i];
      const handedness = (results.multiHandedness && results.multiHandedness[i]) ? results.multiHandedness[i].label : 'Unknown';

      window.drawConnectors(canvasCtx, landmarks, window.HAND_CONNECTIONS, {color:'#00C2FF', lineWidth:4});
      window.drawLandmarks(canvasCtx, landmarks, {color:'#FF3B3B', lineWidth:2});

      const c = countFingersForHand(landmarks, handedness);
      totalCount += c;
    }
  } else {
    setDetected(null);
    return;
  }

  if(!twoHandMode && results.multiHandLandmarks.length > 0){
    let bestCount = 0, bestArea = -1;
    for(let i=0;i<results.multiHandLandmarks.length;i++){
      const lm = results.multiHandLandmarks[i];
      const xs = lm.map(p=>p.x), ys = lm.map(p=>p.y);
      const area = (Math.max(...xs)-Math.min(...xs)) * (Math.max(...ys)-Math.min(...ys));
      const c = countFingersForHand(lm, results.multiHandedness[i].label);
      if(area > bestArea){ bestArea = area; bestCount = c; }
    }
    totalCount = bestCount;
  }

  handleStableCount(totalCount);
}

/* MediaPipe Hands ve kamerayı başlat */
async function initHands(){
  setStatus('MediaPipe modelleri yükleniyor...');
  hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
  });

  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.6
  });

  hands.onResults(onResults);
  
  setStatus('Kamera başlatılıyor...');
  camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    width: 640,
    height: 480
  });

  try {
    await camera.start();
    videoElement.play(); // Oynatmayı zorla
    setStatus('Kamera hazır. Başlamaya hazır!');
    startBtn.disabled = false; // Başlat butonunu aktif et
  } catch(e){
    setStatus('Kamera hatası — Lütfen izin verin ve yenileyin.');
    console.error('Kamera başlatılamadı', e);
  }
}

/* -------------------
  Olay İşleyicileri (Güncellendi)
-------------------- */

// GİRİŞ EKRANI BUTONU
entryStartBtn.addEventListener('click', () => {
  entryScreen.style.display = 'none';
  gameScreen.style.display = 'block';
  
  // Modelleri ve kamerayı OYUN EKRANINA GEÇİNCE yükle
  initHands(); 
  speak("Welcome! Press 'Start Game' when you are ready.");
});

// OYUN İÇİ BAŞLAT BUTONU
startBtn.addEventListener('click', async ()=>{
  if(!started){
    started = true;
    startBtn.textContent = 'Durdur';
    newBtn.disabled = false;
    feedbackEl.textContent = 'Hazırlan...';
    targetHintEl.textContent = 'Hazırlan...';
    
    speak("Let's play! Show the number when you hear it.");
    
    setTimeout(() => {
      pickNewNumber();
      setStatus('Sayıyı parmaklarınla göster');
    }, 1500);
  } else {
    // durdur
    started = false;
    startBtn.textContent = 'Oyuna Başla';
    newBtn.disabled = true;
    feedbackEl.textContent = 'Oyun duraklatıldı';
    targetWordEl.textContent = 'READY';
    targetHintEl.textContent = "Başlamak için 'Başla'ya bas";
    targetNumber = null;
    // Kamera ve hands'i durdurmuyoruz, sadece oyunu duraklatıyoruz
    setStatus('Duraklatıldı. Devam etmek için Başla\'ya bas.');
    setDetected(null);
  }
});

newBtn.addEventListener('click', ()=>{
  if (started) {
    pickNewNumber();
  }
});

helpBtn.addEventListener('click', ()=>{
  speak('The teacher will say a number. Show that many fingers with one hand. If two-hand mode is on, you may use both hands.');
  feedbackEl.textContent = 'Söylenen sayıyı parmaklarınla göster.';
});

muteBtn.addEventListener('click', ()=>{
  muted = !muted;
  muteBtn.textContent = muted ? '🔇 Ses Kapalı' : '🔊 Ses Açık';
});

modeCheckbox.addEventListener('change', (e)=>{
  twoHandMode = e.target.checked;
  const modeText = twoHandMode ? 'İki-el modu (1-10)' : 'Tek-el modu (1-5)';
  feedbackEl.textContent = modeText;
  speak(modeText);
  if (started) {
    pickNewNumber();
  }
});

/* -------------------
  Başlatma
-------------------- */

// (Giriş ekranı butonu `initHands`i çağıracağı için buradaki doğrudan başlatmayı kaldırıyoruz)

// UI varsayılanlarını ayarla
targetWordEl.textContent = 'READY';
targetHintEl.textContent = "Başlamak için 'Başla'ya bas";
setDetected(null);
setStatus('Giriş ekranındasınız...');
startBtn.disabled = true; // Modeller yüklenene kadar devre dışı
newBtn.disabled = true;