import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/vision_bundle.mjs";

let currentAudio = null;
let currentMode = 'click';

window.showMainMenu = showMainMenu;
window.startGame = startGame;
window.startRecording = startRecording;
window.toggleSettings = toggleSettings;
window.changeMode = changeMode;
window.handleReward = handleReward;

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function showMainMenu() {
    if(currentAudio) currentAudio.pause();
    stopCamera(); 
    showScreen('main-menu');
}

function startGame(mode) {
    if (mode === 'bilmece') {
        showScreen('riddle-screen');
        loadQuestion();
    } else if (mode === 'secme') {
        showScreen('selection-screen');
        initSelectionGame(true); // Odaya ilk girişte her zaman yepyeni eşyalar gelsin
    }
}

function playRandomAudio(audioArray) {
    if(currentAudio) currentAudio.pause();
    const randomPath = audioArray[Math.floor(Math.random() * audioArray.length)];
    currentAudio = new Audio(randomPath);
    currentAudio.play();
}

function playAudio(path) {
    if(currentAudio) currentAudio.pause();
    currentAudio = new Audio(path);
    currentAudio.play();
}

// ==========================================
// SESLİ BİLMECE MODU
// ==========================================
let currentItemIndex = 0;
function loadQuestion() {
    currentItemIndex = Math.floor(Math.random() * gameItems.length);
    document.getElementById('object-image').src = gameItems[currentItemIndex].image;
    document.getElementById('speech-status').innerText = "Sıra sende, butona bas ve söyle!";
    playRandomAudio(audioPaths.questions);
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = 'tr-TR';
    recognition.interimResults = false;

    recognition.onstart = () => {
        document.getElementById('record-btn').classList.add('recording');
        document.getElementById('record-btn').innerText = "🛑 Dinleniyor...";
    };

    recognition.onresult = (event) => {
        const spokenWord = event.results[0][0].transcript.toLowerCase().trim();
        checkAnswer(spokenWord);
    };

    recognition.onend = () => {
        document.getElementById('record-btn').classList.remove('recording');
        document.getElementById('record-btn').innerText = "🎤 Konuşmak İçin Bas";
    };
}

function startRecording() {
    if (recognition) {
        if(currentAudio) currentAudio.pause();
        recognition.start();
    }
}

function checkAnswer(spokenWord) {
    const expectedWords = gameItems[currentItemIndex].expectedWords;
    const isCorrect = expectedWords.some(word => spokenWord.includes(word));

    if (isCorrect) {
        document.getElementById('congrats-popup').classList.remove('hidden');
        playRandomAudio(audioPaths.congrats);
    } else {
        playAudio(audioPaths.tryAgain);
    }
}

function handleReward(action) {
    document.getElementById('congrats-popup').classList.add('hidden');
    
    if (document.getElementById('riddle-screen').classList.contains('active')) {
        if (action === 'sonraki') {
            loadQuestion(); 
        } else if (action === 'tekrarla') {
            document.getElementById('speech-status').innerText = "Sıra sende, butona bas ve söyle!";
            playRandomAudio(audioPaths.questions); 
        }
    } else if (document.getElementById('selection-screen').classList.contains('active')) {
        if (action === 'sonraki') {
            initSelectionGame(true); // Yeni objeler getir
        } else if (action === 'tekrarla') {
            initSelectionGame(false); // Aynı objeleri tekrar diz
        }
    }
}

// ==========================================
// SEÇME MODU VE SÜRÜKLE-BIRAK
// ==========================================
function toggleSettings() {
    const popup = document.getElementById('settings-popup');
    popup.classList.toggle('hidden');
}

function changeMode(mode) {
    currentMode = mode;
    if(mode === 'pinch') {
        startCamera();
    } else {
        stopCamera();
    }
}

let currentSelectionItems = []; // Ekrana dizilmiş son ögeleri hafızada tutmak için

function initSelectionGame(isNewRound = true) {
    const pool = document.getElementById('items-pool');
    pool.innerHTML = ''; 
    
    document.querySelectorAll('.drop-zone .draggable-item').forEach(el => el.remove());

    // Yeni tur ise havuzu baştan karıştır ve 12 tanesini seç.
    // Değilse (Tekrarla) mevcut "currentSelectionItems" içerisindekileri kullanmaya devam et.
    if (isNewRound) {
        currentSelectionItems = [...gameItems].sort(() => 0.5 - Math.random()).slice(0, 12);
    }

    currentSelectionItems.forEach((item, index) => {
        let img = document.createElement('img');
        img.src = item.image;
        img.className = 'draggable-item';
        img.dataset.category = item.category;
        img.dataset.id = index;
        
        img.ondragstart = () => false; 
        img.addEventListener('pointerdown', startDrag);
        pool.appendChild(img);
    });

    if(currentMode === 'pinch') startCamera();
}

let activeItem = null;
let isMoving = false;
let mouseTargetX = 0, mouseTargetY = 0;
let dragOffsetX = 0, dragOffsetY = 0;
let originalParent = null;       
let originalNextSibling = null;  

function startDrag(e) {
    if(currentMode !== 'click') return; 
    
    activeItem = e.target;
    
    originalParent = activeItem.parentNode;
    originalNextSibling = activeItem.nextElementSibling;
    
    const rect = activeItem.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;

    activeItem.classList.add('dragging');
    document.body.appendChild(activeItem);
    
    moveItem(e.clientX, e.clientY);

    document.addEventListener('pointermove', onDrag);
    document.addEventListener('pointerup', endDrag);
}

function onDrag(e) {
    if (!activeItem) return;
    moveItem(e.clientX, e.clientY);
}

function moveItem(clientX, clientY) {
    mouseTargetX = clientX;
    mouseTargetY = clientY;
    
    if(!isMoving) {
        isMoving = true;
        requestAnimationFrame(updatePosition);
    }
}

function updatePosition() {
    if(!activeItem) {
        isMoving = false;
        return;
    }
    activeItem.style.left = (mouseTargetX - dragOffsetX) + 'px';
    activeItem.style.top = (mouseTargetY - dragOffsetY) + 'px';
    isMoving = false;
}

function endDrag(e) {
    if (!activeItem) return;
    document.removeEventListener('pointermove', onDrag);
    document.removeEventListener('pointerup', endDrag);

    checkDropZone(activeItem, e.clientX, e.clientY);
    
    activeItem.classList.remove('dragging');
    activeItem = null;
}

function checkDropZone(item, clientX, clientY) {
    item.style.display = 'none';
    let elemBelow = document.elementFromPoint(clientX, clientY);
    item.style.display = 'block';

    if (!elemBelow) { snapBack(item); return; }

    let dropZone = elemBelow.closest('.drop-zone');
    
    if (dropZone) {
        if (dropZone.dataset.category === item.dataset.category) {
            item.style.left = ''; 
            item.style.top = ''; 
            item.style.position = 'static';
            item.style.width = '60px'; 
            item.style.height = '60px';
            item.removeEventListener('pointerdown', startDrag); 
            dropZone.appendChild(item);

            checkSelectionGameCompletion();
        } else {
            playAudio(audioPaths.tryAgain);
            snapBack(item);
        }
    } else {
        snapBack(item);
    }
}

function snapBack(item) {
    item.style.left = '';
    item.style.top = '';
    item.style.position = '';
    
    if (originalParent && originalParent.id === 'items-pool') {
        originalParent.insertBefore(item, originalNextSibling);
    } else {
        document.getElementById('items-pool').appendChild(item);
    }
}

function checkSelectionGameCompletion() {
    const pool = document.getElementById('items-pool');
    if (pool.children.length === 0) {
        setTimeout(() => {
            document.getElementById('congrats-popup').classList.remove('hidden');
            playRandomAudio(audioPaths.congrats);
        }, 300); 
    }
}

// ==========================================
// YENİ VE AKICI MEDIAPIPE (TASKS-VISION) ALTYAPISI
// ==========================================
class HandInputController {
    constructor() {
        this.video = document.getElementById('webcam');
        this.cursor = document.getElementById('hand-cursor');
        this.landmarker = null;
        this.lastVideoTime = -1;
        
        this.smoothing = 0.20; 
        this.pinchThresholds = { start: 0.04, stop: 0.07 };
        
        this.currentPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        this.targetPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        
        this.isPinching = false;
        this.pinchedItem = null;
        this.pinchOffsetX = 0;
        this.pinchOffsetY = 0;
        
        this.isActive = false;
        this.detectionLoopId = null;
        this.renderLoopId = null;
        this.hideTimeout = null;

        this.init();
    }

    async init() {
        try {
            const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm");
            this.landmarker = await HandLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                    delegate: "GPU"
                },
                runningMode: "VIDEO",
                numHands: 1,
                minHandDetectionConfidence: 0.6,
                minHandPresenceConfidence: 0.6,
                minTrackingConfidence: 0.6
            });
        } catch (e) {
            console.error("Mediapipe yüklenemedi:", e);
        }
    }

    start() {
        if(this.isActive || !this.landmarker) return;
        this.isActive = true;
        
        const constraints = {
            video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: "user" }
        };
        
        navigator.mediaDevices.getUserMedia(constraints).then((stream) => {
            this.video.srcObject = stream;
            this.video.classList.add('active'); // Kamerayı sağ altta görünür yap
            this.video.play();
            this.video.onloadeddata = () => {
                this.startLoops();
            };
        });
    }

    stop() {
        this.isActive = false;
        this.video.classList.remove('active'); // Kamerayı gizle

        if(this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(track => track.stop());
            this.video.srcObject = null;
        }
        if(this.detectionLoopId) cancelAnimationFrame(this.detectionLoopId);
        if(this.renderLoopId) cancelAnimationFrame(this.renderLoopId);
        
        this.cursor.classList.add('hidden');
        if(this.pinchedItem) {
            snapBack(this.pinchedItem);
            this.pinchedItem.classList.remove('dragging');
            this.pinchedItem = null;
        }
        this.isPinching = false;
    }

    startLoops() {
        const renderLoop = () => {
            if(!this.isActive) return;
            this.updatePhysics();
            this.renderLoopId = requestAnimationFrame(renderLoop);
        };
        this.renderLoopId = requestAnimationFrame(renderLoop);

        const detectionLoop = async () => {
            if(!this.isActive) return;
            await this.detectHands();
            this.detectionLoopId = requestAnimationFrame(detectionLoop);
        };
        detectionLoop();
    }

    updatePhysics() {
        this.currentPos.x += (this.targetPos.x - this.currentPos.x) * this.smoothing;
        this.currentPos.y += (this.targetPos.y - this.currentPos.y) * this.smoothing;
        
        this.cursor.style.transform = `translate3d(${this.currentPos.x}px, ${this.currentPos.y}px, 0) ${this.isPinching ? 'scale(0.8)' : 'scale(1)'}`;

        if (this.isPinching && this.pinchedItem) {
            this.pinchedItem.style.left = (this.currentPos.x - this.pinchOffsetX) + 'px';
            this.pinchedItem.style.top = (this.currentPos.y - this.pinchOffsetY) + 'px';
        }
    }

    async detectHands() {
        if (!this.landmarker || this.video.paused) return;

        if (this.video.currentTime !== this.lastVideoTime) {
            this.lastVideoTime = this.video.currentTime;
            const startTimeMs = performance.now();
            const results = this.landmarker.detectForVideo(this.video, startTimeMs);

            if (results.landmarks && results.landmarks.length > 0) {
                this.cursor.classList.remove('hidden');
                clearTimeout(this.hideTimeout);
                this.hideTimeout = null;

                const landmarks = results.landmarks[0];
                const thumb = landmarks[4];
                const index = landmarks[8];
                
                const midX = (thumb.x + index.x) / 2;
                const midY = (thumb.y + index.y) / 2;
                
                this.targetPos.x = (1 - midX) * window.innerWidth;
                this.targetPos.y = midY * window.innerHeight;

                this.handlePinchState(thumb, index);
            } else {
                if(!this.hideTimeout) {
                    this.hideTimeout = setTimeout(() => {
                        this.cursor.classList.add('hidden');
                        if (this.isPinching) this.releasePinch();
                    }, 300);
                }
            }
        }
    }

    handlePinchState(thumb, index) {
        const dist = Math.hypot(thumb.x - index.x, thumb.y - index.y);
        let newPinchState = this.isPinching;
        
        if (this.isPinching) {
            if (dist > this.pinchThresholds.stop) newPinchState = false;
        } else {
            if (dist < this.pinchThresholds.start) newPinchState = true;
        }

        if (newPinchState !== this.isPinching) {
            this.isPinching = newPinchState;
            
            if (this.isPinching) {
                this.cursor.classList.add('pinching');
                this.grabItem();
            } else {
                this.cursor.classList.remove('pinching');
                this.releasePinch();
            }
        }
    }

    grabItem() {
        this.cursor.style.display = 'none'; 
        let elem = document.elementFromPoint(this.currentPos.x, this.currentPos.y);
        this.cursor.style.display = 'block';

        if(elem && elem.classList.contains('draggable-item')) {
            this.pinchedItem = elem;
            
            originalParent = this.pinchedItem.parentNode;
            originalNextSibling = this.pinchedItem.nextElementSibling;
            
            const rect = this.pinchedItem.getBoundingClientRect();
            this.pinchOffsetX = this.currentPos.x - rect.left;
            this.pinchOffsetY = this.currentPos.y - rect.top;

            this.pinchedItem.classList.add('dragging');
            document.body.appendChild(this.pinchedItem);
        }
    }

    releasePinch() {
        this.isPinching = false;
        if (this.pinchedItem) {
            checkDropZone(this.pinchedItem, this.currentPos.x, this.currentPos.y);
            this.pinchedItem.classList.remove('dragging');
            this.pinchedItem = null;
        }
    }
}

const handInput = new HandInputController();

function startCamera() {
    handInput.start();
}

function stopCamera() {
    handInput.stop();
}