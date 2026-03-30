// [NEW] Import MediaPipe Vision library modules
import {
  HandLandmarker,
  FilesetResolver,
} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/vision_bundle.mjs';


// --- ML Models & Video ---
let bodyPose; 
let handLandmarker; 
let video;
let poseResults;

// MediaPipe helper variables
let lastVideoTime = -1;
let isHandLandmarkerReady = false;

// --- Sounds ---
let catSong, dogSong;

// --- Game State & Mode ---
let gameMode = 'finger'; // Default start mode
let gameState = 'loading'; // loading -> waiting -> speaking -> playing -> transition

// --- Animal & Target ---
const animals = [
  { name: 'Cat', emoji: '😻', sound: 'cat.wav' },
  { name: 'Dog', emoji: '🐶', sound: 'dog.wav' },
  { name: 'Cow', emoji: '🐮', sound: null },
  { name: 'Frog', emoji: '🐸', sound: null },
  { name: 'Sheep', emoji: '🐑', sound: null },
  { name: 'Pig', emoji: '🐷', sound: null },
  { name: 'Mouse', emoji: '🐭', sound: null },
  { name: 'Bear', emoji: '🐻', sound: null }
];
let activeAnimals = []; 
let lastAnimals = [];   
let targetAnimal = null;

// --- Tracking & Collision ---
let hitDistance = 60;
let trackerSize = 25;
let lerpFactor = 0.18; 
let smoothedNose = { x: 0, y: 0 };
let smoothedFinger = { x: 0, y: 0 }; 

// --- Speech & UI ---
const synth = window.speechSynthesis;
let instructionElement; 
let modeSelectorElement;
let instructionOverlay, loadingOverlay, startGameBtn, loadingText;
let startModeButtons;


// ===================================================================
//  PRELOAD: Load models and sounds
// ===================================================================
function preload() {
  catSong = loadSound('cat.wav');
  dogSong = loadSound('dog.wav');
  bodyPose = ml5.bodyPose();
}
window.preload = preload; 

// ===================================================================
//  SETUP: Get HTML elements and set up Start Button
// ===================================================================
function setup() {
  // --- Get UI Elements ---
  instructionOverlay = document.getElementById('instruction-overlay');
  loadingOverlay = document.getElementById('loading-overlay');
  startGameBtn = document.getElementById('start-game-btn');
  loadingText = document.getElementById('loading-text');
  instructionElement = document.getElementById('instruction');
  modeSelectorElement = document.getElementById('mode-selector');

  // --- Start Screen Mode Selection ---
  startModeButtons = document.querySelectorAll('.start-btn');
  startModeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      startModeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (btn.id === 'start-head') gameMode = 'head';
      if (btn.id === 'start-finger') gameMode = 'finger';
      if (btn.id === 'start-mouse') gameMode = 'mouse';
    });
  });

  // --- Start Game ---
  // Wait for the user to press the "Start Game" button
  startGameBtn.onclick = startGame;
  
  // Note: Canvas, video, and models are NOT loaded yet.
  // They are loaded inside the async startGame() function.
}
window.setup = setup; 

/**
 * [NEW] This function is called when the user clicks "Start Game"
 * It handles the loading simulation and all model/canvas setup.
 */
async function startGame() {
  // 1. Hide instruction screen, show loading screen
  instructionOverlay.classList.add('hidden');
  loadingOverlay.classList.remove('hidden');

  // [DÜZELTME] Mobil tarayıcılarda ses kilidini açmak için
  // kullanıcı tıklaması anında sessiz bir ses komutu başlat.
  const unlockSpeech = new SpeechSynthesisUtterance(' ');
  unlockSpeech.volume = 0;
  synth.speak(unlockSpeech);

  // 2. Start simulated loading messages
  loadingText.innerText = 'Waking up the camera...';
  
  // 3. Initialize canvas and video (handles 640x480 logic)
  initializeCanvasAndVideo();
  
  // 4. Set initial tracker positions
  smoothedNose = { x: width / 2, y: height / 2 };
  smoothedFinger = { x: width / 2, y: height / 2 };

  // 5. Load Head Tracker
  loadingText.innerText = 'Loading Head Tracker...';
  bodyPose.detectStart(video, gotPose);

  // 6. Load Hand Tracker
  loadingText.innerText = 'Loading Hand Tracker... (this may take a moment)';
  await createHandLandmarker(); // Wait for it to finish

  // 7. All models loaded
  loadingText.innerText = 'All set! Get ready!';
  
  // 8. Add listeners for in-game mode buttons
  document.getElementById('headBtn').onclick = () => setMode('head');
  document.getElementById('fingerBtn').onclick = () => setMode('finger');
  document.getElementById('mouseBtn').onclick = () => setMode('mouse');
  
  // 9. Start MediaPipe detection loop
  video.elt.addEventListener('loadeddata', predictWebcam);

  // 10. Hide loading screen and show game elements
  setTimeout(() => {
    loadingOverlay.classList.add('hidden');
    instructionElement.classList.remove('hidden');
    modeSelectorElement.classList.remove('hidden');
    
    // Set initial active button in the game
    document.querySelectorAll('#mode-selector .mode-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.getElementById(`${gameMode}Btn`).classList.add('active');

    // Start the first round
    gameState = 'waiting';
    startNewRound();
  }, 1200); 
}

/**
 * [NEW] Helper function to check for desktop
 */
function isDesktop() {
  // A simple check: if it's not touch-enabled, it's likely a desktop.
  const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  return !hasTouch;
}

/**
 * [NEW] Creates canvas and video based on mode and device
 */
function initializeCanvasAndVideo() {
  // REQUEST: In head mode and on desktop, use 640x480
  if (gameMode === 'head' && isDesktop()) {
    let cvs = createCanvas(640, 480);
    cvs.parent('main'); // Attach canvas to main element
  } else {
    // Otherwise, fill the screen
    let cvs = createCanvas(windowWidth, windowHeight);
    cvs.parent('main');
  }

  // Video capture
  video = createCapture(VIDEO);
  video.size(width, height);
  video.hide();
}


// ===================================================================
//  DRAW LOOP
// ===================================================================
function draw() {
  // Don't run draw loop if video isn't ready
  if (!video || !video.elt || video.elt.readyState < 3) {
    return;
  }
  
  // Mirror the video feed
  push();
  translate(width, 0);
  scale(-1, 1);
  image(video, 0, 0, width, height);
  pop();

  // Soft overlay
  noStroke();
  fill(0, 0, 0, 48);
  rect(0, 0, width, height);

  // --- Draw Animals ---
  // REQUEST: All animals drawn with identical opacity.
  // Emojis are drawn at 100% opacity by default.
  // The fill(255) for the labels is also 100% opacity.
  // This ensures no visual hints are given.
  
  // [DÜZELTME] Hayvanları çizmeden önce dolgu opaklığını %100'e (beyaz) ayarlayın.
  // Bu, üstteki siyah katmanın şeffaflığının emojileri etkilemesini engeller.
  fill(255); 
  
  textSize(min(width, height) * 0.12);
  textAlign(CENTER, CENTER);
  for (let a of activeAnimals) {
    if (!a.pos) continue; 
    // Draw emoji (now at full opacity)
    text(a.emoji, a.pos[0], a.pos[1]);
    
    // [DÜZELTME] Hayvan isimlerini gizlemek için bu bölüm yorum satırı yapıldı.
    /*
    // Draw label (full opacity)
    textSize(min(width, height) * 0.04);
    fill(255); // White, 100% opacity (this is redundant now but safe)
    text(a.name, a.pos[0], a.pos[1] + min(width, height) * 0.08);
    */
    
    // Reset size for next emoji
    textSize(min(width, height) * 0.12);
  }

  // --- Get Active Tracker ---
  let tracker = { x: 0, y: 0 };
  if (gameMode === 'head') {
    tracker = smoothedNose;
  } else if (gameMode === 'finger') {
    tracker = smoothedFinger;
  } else if (gameMode === 'mouse') {
    tracker = { x: mouseX, y: mouseY };
  }
  
  // --- Draw Tracker ---
  fill(255, 0, 0, 220); // Red dot
  noStroke();
  ellipse(tracker.x, tracker.y, trackerSize, trackerSize);

  // --- Check Collision ---
  checkCollision(tracker);
}
window.draw = draw; 

// ===================================================================
//  GAME LOGIC FUNCTIONS (Unchanged)
// ===================================================================

function checkCollision(tracker) {
  if (gameState !== 'playing') return;
  if (!tracker) return;

  for (let a of activeAnimals) {
    if (!a.pos) continue;
    
    const d = dist(tracker.x, tracker.y, a.pos[0], a.pos[1]);

    if (d < hitDistance) {
      if (a.name === targetAnimal.name) {
        // --- CORRECT ANSWER ---
        gameState = 'transition'; 
        const feedback = 'Congratulations!';
        speak(feedback);
        if (a.sound) {
          const sound = (a.name === 'Cat') ? catSong : dogSong;
          if (sound && typeof sound !== 'undefined' && !sound.isPlaying()) {
            sound.play();
          }
        }
        setTimeout(() => {
          updateInstructionText('Get ready...');
          setTimeout(() => {
            gameState = 'waiting';
            startNewRound();
          }, 700);
        }, 1400); 
      } else {
        // --- WRONG ANSWER ---
        gameState = 'speaking'; 
        const feedback = `Oops! That's the ${a.name}. Try finding the ${targetAnimal.name}.`;
        speak(feedback, () => {
          gameState = 'playing'; 
        });
      }
      break; 
    }
  }
}

function startNewRound() {
  if (gameState !== 'waiting') return;
  if (!video) {
    updateInstructionText('Loading AI model...');
    return;
  }

  let availableAnimals = animals.filter(a => 
    !lastAnimals.find(la => la.name === a.name)
  );
  if (availableAnimals.length < 2) {
    availableAnimals = [...animals];
    lastAnimals = [];
  }
  availableAnimals.sort(() => 0.5 - Math.random()); 
  activeAnimals = availableAnimals.slice(0, 2);
  lastAnimals = [...activeAnimals]; 

  positionAnimals();
  targetAnimal = random(activeAnimals);
  const prompt = `Find the ${targetAnimal.name}.`;
  
  gameState = 'speaking';
  speak(prompt, () => {
    gameState = 'playing'; 
  });
}

function positionAnimals() {
  if (activeAnimals.length < 2) return;
  
  // Recalculate hit distance in case window resized
  hitDistance = min(width, height) * 0.12;

  // Reposition based on current canvas size
  let y1 = height * random(0.4, 0.6);
  let y2 = height * random(0.4, 0.6);
  let posLeft = [width * 0.25, y1];
  let posRight = [width * 0.75, y2];

  if (random() > 0.5) {
    activeAnimals[0].pos = posLeft;
    activeAnimals[1].pos = posRight;
  } else {
    activeAnimals[0].pos = posRight;
    activeAnimals[1].pos = posLeft;
  }
}

// ===================================================================
//  MODEL CALLBACKS (ML5 BodyPose + MediaPipe HandLandmarker)
// ===================================================================

function gotPose(results) {
  if (results && results[0]) {
    const newnose = results[0].nose;
    const flippedX = width - newnose.x;
    smoothedNose.x = lerp(smoothedNose.x, flippedX, lerpFactor);
    smoothedNose.y = lerp(smoothedNose.y, newnose.y, lerpFactor);
  }
}

async function createHandLandmarker() {
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
  );
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
      delegate: 'GPU',
    },
    runningMode: 'VIDEO',
    numHands: 1,
  });
  console.log('HandLandmarker model loaded.');
  isHandLandmarkerReady = true; 
}

async function predictWebcam() {
  if (!isHandLandmarkerReady || !video || !video.elt || video.elt.readyState < 3) {
    requestAnimationFrame(predictWebcam); 
    return;
  }

  const startTimeMs = performance.now();
  if (lastVideoTime !== video.elt.currentTime) {
    lastVideoTime = video.elt.currentTime;
    const results = await handLandmarker.detectForVideo(
      video.elt,
      startTimeMs
    );

    if (results.landmarks && results.landmarks.length > 0) {
      const indexFingerTip = results.landmarks[0][8]; 
      if (indexFingerTip) {
        const canvasX = indexFingerTip.x * width;
        const canvasY = indexFingerTip.y * height;
        const flippedX = width - canvasX; 
        smoothedFinger.x = lerp(smoothedFinger.x, flippedX, lerpFactor);
        smoothedFinger.y = lerp(smoothedFinger.y, canvasY, lerpFactor);
      }
    }
  }
  requestAnimationFrame(predictWebcam);
}


// ===================================================================
//  UTILITY FUNCTIONS 
// ===================================================================

function setMode(mode) {
  gameMode = mode;
  
  // Update in-game buttons
  document.querySelectorAll('#mode-selector .mode-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.getElementById(`${mode}Btn`).classList.add('active');
  
  updateInstructionText(`${mode.charAt(0).toUpperCase() + mode.slice(1)} mode active!`);
  
  // [NEW] Resize canvas when mode changes
  windowResized();

  if (gameState !== 'loading') {
     gameState = 'waiting';
     // Short delay so user can read the mode change
     setTimeout(startNewRound, 1000); 
  }
}

function updateInstructionText(text) {
  if (instructionElement) {
    instructionElement.innerText = text;
  }
}

function speak(text, onFinish = null) {
  updateInstructionText(text);
  if (!('speechSynthesis' in window)) {
    if (onFinish) onFinish();
    return;
  }
  if (synth.speaking) synth.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = 0.95;
  utter.onend = () => {
    if (onFinish) onFinish();
  };
  synth.speak(utter);
}

function windowResized() {
  // Don't run this if the game hasn't started
  if (gameState === 'loading') return;

  // [NEW] Apply conditional canvas sizing
  if (gameMode === 'head' && isDesktop()) {
    resizeCanvas(640, 480);
  } else {
    resizeCanvas(windowWidth, windowHeight);
  }
  
  // Resize video to match new canvas
  video.size(width, height);
  
  // Recalculate positions
  positionAnimals(); 
}
window.windowResized = windowResized;

// Attach functions to window object
window.setMode = setMode;
window.speak = speak;
window.updateInstructionText = updateInstructionText;
window.startNewRound = startNewRound;
window.positionAnimals = positionAnimals;
window.checkCollision = checkCollision;
window.gotPose = gotPose;
window.createHandLandmarker = createHandLandmarker;
window.predictWebcam = predictWebcam;
window.startGame = startGame;
window.initializeCanvasAndVideo = initializeCanvasAndVideo;
window.isDesktop = isDesktop;