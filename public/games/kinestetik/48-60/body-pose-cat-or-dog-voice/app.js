// --- VERİLER ---
const animals = [
  { id: 'bear', name: 'Ayı', acc: 'ayıyı', audio: 'ayı.mp3' },
  { id: 'butterfly', name: 'Kelebek', acc: 'kelebeği', audio: 'kelebek.mp3' },
  { id: 'cat', name: 'Kedi', acc: 'kediyi', audio: 'kedi.mp3' },
  { id: 'chicken', name: 'Tavuk', acc: 'tavuğu', audio: 'tavuk.mp3' },
  { id: 'cow', name: 'İnek', acc: 'ineği', audio: 'inek.mp3' },
  { id: 'crab', name: 'Yengeç', acc: 'yengeci', audio: 'yengec.mp3' }, 
  { id: 'crocodile', name: 'Timsah', acc: 'timsahı', audio: 'timsah.mp3' },
  { id: 'dog', name: 'Köpek', acc: 'köpeği', audio: 'kopek.mp3' },
  { id: 'dolphin', name: 'Yunus', acc: 'yunusu', audio: 'yunus.mp3' },
  { id: 'donkey', name: 'Eşek', acc: 'eşeği', audio: 'esek.mp3' },
  { id: 'duck', name: 'Ördek', acc: 'ördeği', audio: 'ordek.mp3' },
  { id: 'elephant', name: 'Fil', acc: 'fili', audio: 'fil.mp3' },
  { id: 'frog', name: 'Kurbağa', acc: 'kurbağayı', audio: 'kurbaga.mp3' },
  { id: 'giraffe', name: 'Zürafa', acc: 'zürafayı', audio: 'zurafa.mp3' },
  { id: 'goat', name: 'Keçi', acc: 'keçiyi', audio: 'keci.mp3' },
  { id: 'gorilla', name: 'Goril', acc: 'gorili', audio: 'goril.mp3' },
  { id: 'ladybug', name: 'Uğur Böceği', acc: 'uğur böceğini', audio: 'uğurbocegi.mp3' },
  { id: 'lion', name: 'Aslan', acc: 'aslanı', audio: 'aslan.mp3' },
  { id: 'octopus', name: 'Ahtapot', acc: 'ahtapotu', audio: 'ahtapot.mp3' },
  { id: 'owl', name: 'Baykuş', acc: 'baykuşu', audio: 'baykus.mp3' },
  { id: 'parrot', name: 'Papağan', acc: 'papağanı', audio: 'papağan.mp3' },
  { id: 'penguin', name: 'Penguen', acc: 'pengueni', audio: 'penguen.mp3' },
  { id: 'rabbit', name: 'Tavşan', acc: 'tavşanı', audio: 'tavsan.mp3' },
  { id: 'rhino', name: 'Gergedan', acc: 'gergedanı', audio: 'gergedan.mp3' },
  { id: 'snake', name: 'Yılan', acc: 'yılanı', audio: 'yilan.mp3' },
  { id: 'tiger', name: 'Kaplan', acc: 'kaplanı', audio: 'kaplan.mp3' },
  { id: 'turtle', name: 'Kaplumbağa', acc: 'kaplumbağayı', audio: 'kaplumbaga.mp3' },
  { id: 'zebra', name: 'Zebra', acc: 'zebrayı', audio: 'zebra.mp3' }
];

const basePath = 'assets/images/cartoon-animals/';
const audioBasePath = 'assets/audios/sesli-asistan/';

// --- DURUM YÖNETİMİ ---
let currentMode = 'mouse';
let targetAnimal = null;
let isGameActive = false;
let isSoundOn = true;
let currentAudio = null; 

// Kafa bekleme (dwell) durumu
let hoverTarget = null;
let hoverStartTime = 0;
const DWELL_TIME_MS = 1500;

// --- AKICI FİZİK (LERP) VE TAKİP DEĞİŞKENLERİ ---
let currentCursorPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let targetCursorPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
const cursorSmoothing = 0.15; // Puzzle oyunundaki akıcılık katsayısı
let isCurrentlyPinching = false;
let previousPinchState = false;
const pinchThresholds = { start: 0.05, stop: 0.08 }; // Titremeyi önleyen eşik değerleri
let physicsLoopId = null;

// --- DOM ELEMENTLERİ ---
const screens = {
  menu: document.getElementById('main-menu'),
  game: document.getElementById('game-screen')
};
const modal = document.getElementById('settings-modal');
const howToPlayModal = document.getElementById('how-to-play-modal'); // Nasıl Oynanır Modalı
const successPopup = document.getElementById('success-popup');
const questionText = document.getElementById('question-text');
const animalContainer = document.getElementById('animal-container');
const customCursor = document.getElementById('custom-cursor');
const videoElement = document.getElementById('input_video');
const soundBtn = document.getElementById('btn-sound');
const soundIcon = soundBtn.querySelector('.material-icons');

// --- SES KONTROLÜ ---
function playAudio(filename) {
  if (!isSoundOn) return;
  
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  
  currentAudio = new Audio(audioBasePath + filename);
  currentAudio.play().catch(e => console.log("Ses oynatma hatası:", e));
}

soundBtn.addEventListener('click', () => {
  isSoundOn = !isSoundOn;
  if (isSoundOn) {
    soundIcon.innerText = 'volume_up';
    if (isGameActive && targetAnimal) playAudio(targetAnimal.audio);
  } else {
    soundIcon.innerText = 'volume_off';
    if (currentAudio) currentAudio.pause();
  }
});

// --- BUTON OLAYLARI ---
document.getElementById('btn-settings-main').addEventListener('click', () => modal.classList.remove('hidden'));
document.getElementById('btn-settings-game').addEventListener('click', () => modal.classList.remove('hidden'));

// Nasıl Oynanır Buton Olayları
document.getElementById('btn-how-to-play').addEventListener('click', () => howToPlayModal.classList.remove('hidden'));
document.getElementById('btn-close-how-to-play').addEventListener('click', () => howToPlayModal.classList.add('hidden'));

document.getElementById('btn-music').addEventListener('click', () => {
  console.log('Müzik butonu ileride eklenecek');
});

document.getElementById('btn-save-settings').addEventListener('click', () => {
  const selectedMode = document.querySelector('input[name="controlMode"]:checked').value;
  setMode(selectedMode);
  modal.classList.add('hidden');
});

document.getElementById('btn-start-game').addEventListener('click', () => {
  screens.menu.classList.remove('active');
  screens.game.classList.add('active');
  isGameActive = true;
  generateQuestion();
});

document.getElementById('btn-repeat').addEventListener('click', () => {
  successPopup.classList.add('hidden');
  playAudio(targetAnimal.audio); 
});

document.getElementById('btn-next').addEventListener('click', () => {
  successPopup.classList.add('hidden');
  generateQuestion();
});


// --- OYUN MANTIĞI ---
function generateQuestion() {
  animalContainer.innerHTML = '';
  
  const shuffled = [...animals].sort(() => 0.5 - Math.random());
  const selectedAnimals = shuffled.slice(0, 3);
  
  targetAnimal = selectedAnimals[Math.floor(Math.random() * selectedAnimals.length)];
  
  const questions = [
    `Hangisi ${targetAnimal.name.toLowerCase()}?`,
    `${targetAnimal.name} nerede saklanıyor?`,
    `Lütfen ${targetAnimal.acc} seç!` 
  ];
  questionText.innerText = questions[Math.floor(Math.random() * questions.length)];

  playAudio(targetAnimal.audio);

  selectedAnimals.forEach(animal => {
    const card = document.createElement('div');
    card.className = 'animal-card';
    card.dataset.id = animal.id;
    
    const img = document.createElement('img');
    img.src = `${basePath}${animal.id}.png`;
    img.draggable = false;
    
    card.appendChild(img);
    // Sadece fare modundaysa normal click çalışır
    card.addEventListener('click', () => {
      if (currentMode === 'mouse') handleSelection(animal.id);
    });
    animalContainer.appendChild(card);
  });
}

function handleSelection(selectedId) {
  if (selectedId === targetAnimal.id) {
    successPopup.classList.remove('hidden');
    playAudio('tebrikler.mp3');
  } else {
    const card = document.querySelector(`.animal-card[data-id="${selectedId}"]`);
    if (card) {
      card.style.borderColor = '#e74c3c'; 
      card.style.transform = 'scale(0.95)';
      setTimeout(() => {
        card.style.borderColor = '#fff';
        card.style.transform = '';
      }, 500);
    }
  }
}

// --- MEDIAPIPE, FİZİK VE İMLEÇ MANTIĞI ---
let camera;
let faceMesh;
let hands;

function setMode(mode) {
  currentMode = mode;
  
  if (physicsLoopId) {
    cancelAnimationFrame(physicsLoopId);
    physicsLoopId = null;
  }

  if (mode === 'mouse') {
    customCursor.style.display = 'none';
    videoElement.classList.add('hidden'); 
    if (camera) camera.stop();
  } else {
    customCursor.style.display = 'block';
    videoElement.classList.remove('hidden'); 
    
    // İmleci merkeze sıfırla
    currentCursorPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    targetCursorPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    
    initMediapipe(mode);
    updatePhysics(); // Akıcı animasyon döngüsünü başlat
  }
}

function initMediapipe(mode) {
  if (!camera) {
    camera = new Camera(videoElement, {
      onFrame: async () => {
        if (currentMode === 'head' && faceMesh) await faceMesh.send({ image: videoElement });
        if (currentMode === 'hand' && hands) await hands.send({ image: videoElement });
      },
      width: 640,
      height: 480
    });
    camera.start();
  }

  if (mode === 'head' && !faceMesh) {
    faceMesh = new FaceMesh({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}` });
    faceMesh.setOptions({ maxNumFaces: 1, refineLandmarks: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    faceMesh.onResults(onFaceResults);
  }

  if (mode === 'hand' && !hands) {
    hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
    hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    hands.onResults(onHandResults);
  }
}

// LERP (Doğrusal İnterpolasyon) Döngüsü
function updatePhysics() {
  if (currentMode !== 'mouse') {
    // Mevcut pozisyonu hedef pozisyona doğru yumuşakça kaydır
    currentCursorPos.x += (targetCursorPos.x - currentCursorPos.x) * cursorSmoothing;
    currentCursorPos.y += (targetCursorPos.y - currentCursorPos.y) * cursorSmoothing;

    customCursor.style.transform = `translate3d(${currentCursorPos.x}px, ${currentCursorPos.y}px, 0)`;

    if (isCurrentlyPinching) {
      customCursor.classList.add('pinching');
    } else {
      customCursor.classList.remove('pinching');
    }

    // Tıklama olayının (pinch) makine tüfeği gibi art arda tetiklenmesini önle (Trigger mantığı)
    const isClickTriggered = isCurrentlyPinching && !previousPinchState;

    // Etkileşimleri sadece oyun aktifse kontrol et
    if (isGameActive && successPopup.classList.contains('hidden')) {
      checkInteractions(currentCursorPos.x, currentCursorPos.y, isClickTriggered);
    }

    previousPinchState = isCurrentlyPinching;
  }
  
  physicsLoopId = requestAnimationFrame(updatePhysics);
}

// Eski updateCursorAndCheckHover'ın sadeleştirilmiş hali
function checkInteractions(screenX, screenY, isClickTriggered) {
  const elementsUnderCursor = document.elementsFromPoint(screenX, screenY);
  // Kartları bul
  const card = elementsUnderCursor.find(el => el.classList.contains('animal-card'));

  document.querySelectorAll('.animal-card').forEach(el => el.classList.remove('hovered'));

  if (card) {
    card.classList.add('hovered');

    if (currentMode === 'head') {
      if (hoverTarget !== card) {
        hoverTarget = card;
        hoverStartTime = Date.now();
      } else if (Date.now() - hoverStartTime > DWELL_TIME_MS) {
        handleSelection(card.dataset.id);
        hoverTarget = null; 
      }
    } else if (currentMode === 'hand' && isClickTriggered) {
      handleSelection(card.dataset.id);
    }
  } else {
    hoverTarget = null;
  }
}

// Sadece Hedef (Target) Pozisyonu Güncelleyen MediaPipe Çıktıları
function onFaceResults(results) {
  if (currentMode !== 'head') return;
  if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
    const nose = results.multiFaceLandmarks[0][1]; 
    targetCursorPos.x = (1 - nose.x) * window.innerWidth;
    targetCursorPos.y = nose.y * window.innerHeight;
  }
}

function onHandResults(results) {
  if (currentMode !== 'hand') return;
  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    const landmarks = results.multiHandLandmarks[0];
    const indexTip = landmarks[8];
    const thumbTip = landmarks[4];

    // Hedef pozisyonu baş ve işaret parmağının tam ortasına (midpoint) ayarla
    const midX = (thumbTip.x + indexTip.x) / 2;
    const midY = (thumbTip.y + indexTip.y) / 2;
    
    targetCursorPos.x = (1 - midX) * window.innerWidth;
    targetCursorPos.y = midY * window.innerHeight;

    const distance = Math.hypot(indexTip.x - thumbTip.x, indexTip.y - thumbTip.y);

    // Titremeyi önleyen Pinch (Çimdik) Histerezis Mantığı
    if (isCurrentlyPinching) {
      if (distance > pinchThresholds.stop) isCurrentlyPinching = false;
    } else {
      if (distance < pinchThresholds.start) isCurrentlyPinching = true;
    }
  }
}