import {
    HandLandmarker,
    FaceLandmarker, 
    FilesetResolver,
} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/vision_bundle.mjs';

/** --- GLOBAL VARIABLES --- */
let canvas;
let video; 
let peer;  
let handLandmarker;
let faceLandmarker; 
let bgMusic; 
let isMuted = false; 
let animationFrameId;

// Kamera Kutusu (Sürüklenebilir)
let vidX = 20, vidY = 20;
let vidW = 240, vidH = 180; 
let isDraggingVid = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

// Oyun Modu
let currentInputMode = 'hand'; 

// İmleç Yumuşatma
let targetFinger = { x: 0, y: 0 };
let currentFinger = { x: 0, y: 0 };
const SMOOTHING = 0.15; 

// Tone.js
let popSynth;

// Game Data
let balloons = [];
let particles = []; // Partiküller (Particle) dizisi
let score = 0;
let fingerTip = { x: 0, y: 0, present: false };

// Performance & State
let lastVideoTime = -1;
let isHandLandmarkerReady = false;
let isFaceLandmarkerReady = false;
let isVideoReady = false;

// Configuration
let isCameraMode = true;      
let isInteractive = true;     
let canPop = true;            

let gameSource = 'local';   
let cameraSource = 'default'; 

let isGameActive = false;      
let showLoader = false;
let loaderMessage = "Başlatılıyor...";

const BALLOON_COLORS = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6'];

/** --- SETUP --- */
window.setup = () => {
    const container = document.getElementById('game-container');
    const w = container?.clientWidth || window.innerWidth;
    const h = container?.clientHeight || window.innerHeight;
    canvas = createCanvas(w, h);
    if (container) canvas.parent(container);
    
    canvas.style('touch-action', 'none'); 
    pixelDensity(1); 
    frameRate(60); 
    textFont('Fuzzy Bubbles'); 
    textAlign(CENTER, CENTER);

    const ui = document.getElementById('ui-container');
    if (ui) ui.style.display = 'none';
    
    vidW = Math.min(width * 0.35, 280); 
    vidH = vidW * 0.75; 

    popSynth = new Tone.MembraneSynth({
        pitchDecay: 0.05,
        octaves: 4,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.01 }
    }).toDestination();

    bgMusic = new Tone.Player({
        url: "./game.wav",
        loop: true,
        volume: -10 
    }).toDestination();

    setupMenuControls(); 
    
    window.addEventListener('beforeunload', stopCamera);
    window.addEventListener('pagehide', stopCamera);
};

function setupMenuControls() {
    const btnStart = document.getElementById('btn-start');
    
    const btnHow = document.getElementById('btn-how-to-play');
    const modalHow = document.getElementById('how-to-play-modal');
    const btnCloseHow = document.getElementById('btn-close-modal');
    
    const settingsToggle = document.getElementById('settings-toggle');
    const modalSettings = document.getElementById('settings-modal');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const modeRadios = document.querySelectorAll('input[name="inputMode"]');
    
    const soundToggle = document.getElementById('sound-toggle');

    btnHow.addEventListener('click', () => modalHow.style.display = 'flex');
    btnCloseHow.addEventListener('click', () => modalHow.style.display = 'none');

    settingsToggle.addEventListener('click', () => modalSettings.style.display = 'flex');
    btnCloseSettings.addEventListener('click', () => modalSettings.style.display = 'none');

    modeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentInputMode = e.target.value;
        });
    });

    // Ses Kontrolü
    soundToggle.addEventListener('click', () => {
        isMuted = !isMuted;
        if (bgMusic) {
            bgMusic.volume.value = isMuted ? -100 : -10;
        }
        soundToggle.innerText = isMuted ? '🔇' : '🔊';
    });

    btnStart.addEventListener('click', async () => {
        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('game-main').style.display = 'block';
        
        await Tone.start();

        Tone.loaded().then(() => {
            if (bgMusic.state !== "started") {
                bgMusic.start();
            }
            bgMusic.volume.value = isMuted ? -100 : -10;
        });

        const params = new URLSearchParams(window.location.search);
        isCameraMode = params.get('camera') !== 'false'; 
        gameSource = localStorage.getItem('gameSource') || 'local';
        cameraSource = localStorage.getItem('cameraSource') || 'default';

        showLoader = true;
        loaderMessage = "Sistem Hazırlanıyor...";
        document.getElementById('ui-container').style.display = 'flex';
        
        setTimeout(initializeGameSystems, 1000);
    });
}

function initializeGameSystems() {
    if (!isCameraMode && !isInteractive) {
        startNormalGame();
        return;
    }

    if (gameSource !== 'local') {
        loaderMessage = "Harici Güç Bekleniyor...\nQR Kodu Okutun";
        waitForPeerLib(() => initRemoteConnection(true));
    } else {
        if (cameraSource === 'phone') {
            loaderMessage = "Telefon Kamerası Bekleniyor...";
            waitForPeerLib(() => initRemoteConnection(false));
        } else {
            loaderMessage = cameraSource === 'usb' ? "USB Kamera Aranıyor..." : "Tablet Kamerası Açılıyor...";
            initCameraLocal(true, cameraSource === 'usb');
        }
    }
}

function waitForPeerLib(callback, attempts = 0) {
    if (typeof Peer !== 'undefined') { callback(); } 
    else if (attempts < 50) { setTimeout(() => waitForPeerLib(callback, attempts + 1), 100); }
}

function startNormalGame() {
    showLoader = false;
    document.getElementById('ui-container').style.display = 'none';
    initBalloons();
    isGameActive = true;
}

function playTonePop() {
    if (!isMuted && popSynth) {
        popSynth.triggerAttackRelease("C5", "16n"); 
    }
}

/** --- REMOTE CONNECTION --- */
function initRemoteConnection(expectData) {
    let myId = localStorage.getItem('devicePeerId');
    if (!myId) {
        myId = 'artorithm-' + Math.random().toString(36).substr(2, 6);
        localStorage.setItem('devicePeerId', myId);
    }
    if(peer) peer.destroy();

    try {
        peer = new Peer(myId, { debug: 1 });

        peer.on('open', (id) => {
            if(expectData) loaderMessage = `Bağlantı Bekleniyor...\nHarici cihazdan QR okutun.`;
            else loaderMessage = `Kamera Bekleniyor...\nTelefondan QR okutun.`;
        });

        peer.on('connection', (conn) => {
            conn.on('data', (rawValue) => {
                if (expectData) {
                    if (showLoader) { showLoader = false; document.getElementById('ui-container').style.display = 'none'; if (!isGameActive) startNormalGame(); }

                    let data = rawValue;
                    if (typeof rawValue === 'string') { try { data = JSON.parse(rawValue); } catch(e) {} }

                    if (data.x !== undefined) {
                        targetFinger.x = data.x * width;
                        targetFinger.y = data.y * height;
                        
                        if (!fingerTip.present) {
                            currentFinger.x = targetFinger.x;
                            currentFinger.y = targetFinger.y;
                        }
                        fingerTip.present = true;
                    } else {
                        fingerTip.present = false;
                    }
                }
            });
            conn.on('close', () => { if(expectData) loaderMessage = "Bağlantı Koptu!"; });
        });

        peer.on('call', (call) => {
            call.answer(); 
            call.on('stream', (remoteStream) => {
                setupRemoteVideo(remoteStream, !expectData);
            });
        });

        peer.on('error', (err) => {
            if (err.type === 'unavailable-id') setTimeout(() => initRemoteConnection(expectData), 1000);
            else loaderMessage = `Hata: ${err.type}`;
        });
    } catch (e) { loaderMessage = "Hata: " + e.message; }
}

function setupRemoteVideo(stream, enableLocalAI) {
    if (video && video.remove) video.remove();
    const vidEl = document.createElement('video');
    vidEl.srcObject = stream;
    vidEl.muted = true; vidEl.playsInline = true; vidEl.autoplay = true;
    
    vidEl.onloadedmetadata = () => {
        vidEl.play().catch(e => {});
        video = {
            elt: vidEl,
            width: vidEl.videoWidth || 640,
            height: vidEl.videoHeight || 480,
            remove: () => { if(vidEl.parentNode) vidEl.parentNode.removeChild(vidEl); }
        };
        isVideoReady = true;
        if (enableLocalAI) {
            loaderMessage = "Yerel AI Hazırlanıyor...";
            createAIModels().then(() => { predictWebcam(); startNormalGame(); });
        } else {
            startNormalGame();
        }
    };
    vidEl.style.display = 'none';
    document.body.appendChild(vidEl);
}

/** --- LOCAL CAMERA --- */

async function initCameraLocal(enableAI, preferUSB) {
    let constraints = { 
        audio: false, 
        video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 }, 
            facingMode: "user" 
        }
    };

    if (preferUSB) {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videos = devices.filter(d => d.kind === 'videoinput');
            if (videos.length > 1) constraints.video = { deviceId: { exact: videos[videos.length - 1].deviceId } };
            else constraints.video.facingMode = "environment";
        } catch (e) {}
    }

    video = createCapture(constraints);
    video.size(width, height); 
    video.hide();

    if (enableAI) {
        loaderMessage = "AI Hazırlanıyor...";
        await createAIModels();

        if(video && video.elt) {
            const startGameLogic = () => {
                if(isVideoReady) return; 
                isVideoReady = true;
                predictWebcam();
                startNormalGame();
            };

            if (video.elt.readyState >= 2) { 
                startGameLogic();
            } else {
                video.elt.onloadeddata = startGameLogic;
                video.elt.onloadedmetadata = startGameLogic; 
            }
        }
    } else {
        video.elt.onloadedmetadata = () => startNormalGame();
    }
}

/** --- AI MODELS --- */
async function createAIModels() {
    if (gameSource !== 'local') return;
    try {
        const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
        
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`, delegate: 'GPU' },
            runningMode: 'VIDEO', numHands: 1
        });
        isHandLandmarkerReady = true;

        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`, delegate: 'GPU' },
            runningMode: 'VIDEO', numFaces: 1
        });
        isFaceLandmarkerReady = true;

    } catch (error) { setTimeout(startNormalGame, 2000); }
}

async function predictWebcam() {
    if (!video || !video.elt || (!isHandLandmarkerReady && !isFaceLandmarkerReady)) return;
    if (gameSource !== 'local') return; 
    if (video.elt.readyState < 2) { animationFrameId = requestAnimationFrame(predictWebcam); return; }

    if (currentInputMode === 'mouse') {
        animationFrameId = requestAnimationFrame(predictWebcam);
        return;
    }

    let startTimeMs = performance.now();
    if (lastVideoTime !== video.elt.currentTime) {
        lastVideoTime = video.elt.currentTime;
        try {
            let detected = false;

            if (currentInputMode === 'hand' && isHandLandmarkerReady) {
                const results = await handLandmarker.detectForVideo(video.elt, startTimeMs);
                if (results.landmarks && results.landmarks.length > 0) {
                    const indexTip = results.landmarks[0][8]; 
                    targetFinger.x = (1 - indexTip.x) * width;
                    targetFinger.y = indexTip.y * height;
                    detected = true;
                }
            } 
            else if (currentInputMode === 'head' && isFaceLandmarkerReady) {
                const results = await faceLandmarker.detectForVideo(video.elt, startTimeMs);
                if (results.faceLandmarks && results.faceLandmarks.length > 0) {
                    const noseTip = results.faceLandmarks[0][1]; 
                    targetFinger.x = (1 - noseTip.x) * width;
                    targetFinger.y = noseTip.y * height;
                    detected = true;
                }
            }

            if (detected) {
                if (!fingerTip.present) {
                    currentFinger.x = targetFinger.x;
                    currentFinger.y = targetFinger.y;
                }
                fingerTip.present = true;
            } else {
                fingerTip.present = false;
            }
        } catch (e) {}
    }
    if (isGameActive || showLoader) animationFrameId = requestAnimationFrame(predictWebcam);
}

/** --- DRAW LOOP --- */
window.draw = () => {
    clear(); 
    
    if (showLoader) { drawLoader(); return; }
    
    if (isGameActive && balloons.length > 0) updateAndDrawBalloons();
    
    // Partikülleri Güncelle ve Çiz
    if (isGameActive && particles.length > 0) updateAndDrawParticles();
    
    if (canPop) drawScore();

    if (currentInputMode === 'mouse' && isGameActive) {
        targetFinger.x = mouseX;
        targetFinger.y = mouseY;
        fingerTip.present = (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height);
    }

    if ((isCameraMode || isInteractive) && video && video.elt && video.elt.readyState >= 2) {
        push();
        translate(vidX, vidY);
        
        drawingContext.shadowOffsetX = 2;
        drawingContext.shadowOffsetY = 4;
        drawingContext.shadowBlur = 10;
        drawingContext.shadowColor = 'rgba(0,0,0,0.5)';
        fill('#fff');
        noStroke(); 
        rectMode(CORNER);
        rect(0, 0, vidW, vidH, 12); 
        
        drawingContext.shadowColor = 'transparent';
        
        translate(vidW, 0);
        scale(-1, 1);
        noStroke();
        drawingContext.drawImage(video.elt, 4, 4, vidW - 8, vidH - 8); 
        pop();
    }
    
    if (isInteractive && fingerTip.present) {
        currentFinger.x += (targetFinger.x - currentFinger.x) * SMOOTHING;
        currentFinger.y += (targetFinger.y - currentFinger.y) * SMOOTHING;
        
        fingerTip.x = currentFinger.x;
        fingerTip.y = currentFinger.y;

        drawFingerCursor(fingerTip.x, fingerTip.y);

        if (canPop && isGameActive) {
            checkCollision(fingerTip.x, fingerTip.y);
        }
    }
};

function drawLoader() {
    push(); fill(0, 0, 0, 180); rectMode(CORNER); rect(0, 0, width, height);
    translate(width / 2, height / 2);
    let angle = frameCount * 0.15; rotate(angle);
    noFill(); stroke(255); strokeWeight(6); arc(0, 0, 60, 60, 0, PI + HALF_PI); rotate(-angle);
    noStroke(); fill(255); textSize(18); textStyle(BOLD); textAlign(CENTER, CENTER);
    let lines = loaderMessage.split('\n');
    for(let i=0; i<lines.length; i++) text(lines[i], 0, 60 + (i*25));
    pop();
}

function stopCamera() {
    isGameActive = false;
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    if (peer) { peer.destroy(); peer = null; }
    if (video) {
        if(video.elt && video.elt.srcObject) { video.elt.srcObject.getTracks().forEach(t => t.stop()); video.elt.srcObject = null; }
        if(typeof video.remove === 'function') video.remove(); video = null;
    }
}

/** --- MOUSE & TOUCH EVENTLERİ --- */
window.mousePressed = () => {
    if (!isGameActive) return;

    if ((isCameraMode || isInteractive) && video && video.elt) {
        if (mouseX >= vidX && mouseX <= vidX + vidW && mouseY >= vidY && mouseY <= vidY + vidH) {
            isDraggingVid = true;
            dragOffsetX = mouseX - vidX;
            dragOffsetY = mouseY - vidY;
            return; 
        }
    }
    if (canPop) checkCollision(mouseX, mouseY);
};

window.mouseDragged = () => {
    if (isDraggingVid) {
        vidX = mouseX - dragOffsetX;
        vidY = mouseY - dragOffsetY;
        vidX = constrain(vidX, 0, width - vidW);
        vidY = constrain(vidY, 0, height - vidH);
    }
};

window.mouseReleased = () => {
    isDraggingVid = false;
};

window.touchStarted = () => {
    if (!isGameActive) return;

    if ((isCameraMode || isInteractive) && video && video.elt) {
        if (mouseX >= vidX && mouseX <= vidX + vidW && mouseY >= vidY && mouseY <= vidY + vidH) {
            isDraggingVid = true;
            dragOffsetX = mouseX - vidX;
            dragOffsetY = mouseY - vidY;
            return false; 
        }
    }
    if (canPop) {
        checkCollision(mouseX, mouseY);
        return false;
    }
};

window.touchMoved = () => {
    if (isDraggingVid) {
        vidX = mouseX - dragOffsetX;
        vidY = mouseY - dragOffsetY;
        vidX = constrain(vidX, 0, width - vidW);
        vidY = constrain(vidY, 0, height - vidH);
        return false;
    }
};

window.touchEnded = () => {
    isDraggingVid = false;
};


// --- GAME LOGIC ---
function initBalloons() { 
    balloons = []; 
    particles = []; 
    score = 0; 
    for (let i = 0; i < 5; i++) spawnBalloon(); 
}

function spawnBalloon() {
    const color = random(BALLOON_COLORS);
    let x = random(50, width - 50);
    let y = height + random(50, 200); 
    balloons.push(new Balloon(x, y, color));
}

function updateAndDrawBalloons() {
    for (let i = balloons.length - 1; i >= 0; i--) {
        let b = balloons[i]; 
        b.update(); 
        b.draw();
        if (b.isOffScreen()) { balloons.splice(i, 1); spawnBalloon(); }
    }
}

// Particle sisteminin çizim ve güncelleme mantığı
function updateAndDrawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.update();
        p.draw();
        // Hayatı bitenleri veya tamamen görünmez olanları diziden çıkar
        if (p.life <= 0 || p.size <= 0.5) {
            particles.splice(i, 1);
        }
    }
}

function drawFingerCursor(x, y) {
    push(); fill('#e74c3c'); noStroke(); circle(x, y, 25); fill(255, 255, 255, 150); circle(x, y, 10); pop();
}

function drawScore() { 
    push(); fill(255); noStroke(); textSize(32); textStyle(BOLD); textAlign(LEFT, TOP); 
    drawingContext.shadowOffsetX = 2;
    drawingContext.shadowOffsetY = 2;
    drawingContext.shadowBlur = 4;
    drawingContext.shadowColor = 'rgba(0,0,0,0.5)';
    text(`Skor: ${score}`, width / 2 - 40, 20); 
    pop(); 
}

function checkCollision(inputX, inputY) {
    for (let i = balloons.length - 1; i >= 0; i--) {
        if (balloons[i].checkHit(inputX, inputY)) {
            playTonePop(); 
            
            // Çarpışma anında balonun bulunduğu yere partikülleri ekle
            for (let j = 0; j < 25; j++) {
                particles.push(new Particle(balloons[i].x, balloons[i].y, balloons[i].color));
            }

            balloons.splice(i, 1); 
            score++; 
            spawnBalloon(); 
            break; 
        }
    }
}

window.windowResized = () => {
    const container = document.getElementById('game-container');
    if (container) resizeCanvas(container.clientWidth, container.clientHeight);
};

// --- CLASSES ---

class Balloon {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color;
        this.size = Math.min(width, height) / 6;
        this.stringLen = this.size * 1.2;
        this.xOff = random(1000); 
    }
    update() {
        this.x += map(noise(this.xOff), 0, 1, -1.5, 1.5); 
        this.xOff += 0.01;
        this.y -= 2.5; 
        this.x = constrain(this.x, this.size, width - this.size);
    }
    draw() {
        push(); stroke(200); strokeWeight(2);
        line(this.x, this.y + this.size/2, this.x, this.y + this.size/2 + this.stringLen);
        noStroke(); fill(this.color); ellipse(this.x, this.y, this.size, this.size * 1.18);
        fill(255, 255, 255, 60); ellipse(this.x - this.size * 0.2, this.y - this.size * 0.2, this.size * 0.25, this.size * 0.15); pop();
    }
    isOffScreen() { return (this.y < -this.size * 2); }
    checkHit(px, py) { return (dist(px, py, this.x, this.y) < this.size / 1.5); }
}

// Yeni: Balon Patlama Efekti (Particle) Sınıfı
class Particle {
    constructor(x, y, colorStr) {
        this.x = x;
        this.y = y;
        this.colorStr = colorStr;
        // Etrafa rastgele saçılmaları için x ve y hızları
        this.vx = random(-5, 5);
        this.vy = random(-5, 5);
        this.life = 255; // Görünürlük (alpha) süresi
        this.size = random(8, 24); // Farklı boyutlarda partiküller
        this.shrinkRate = random(0.9, 0.98); // Smooth bir şekilde küçülme oranı
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.15; // Yerçekimi hissi (Aşağı doğru ivme)
        this.size *= this.shrinkRate; // Partikül giderek ufalır
        this.life -= 6; // Yavaşça saydamlaşır (fade out)
    }
    draw() {
        push();
        noStroke();
        let c = color(this.colorStr);
        c.setAlpha(this.life); // Saydamlık
        fill(c);
        circle(this.x, this.y, this.size);
        pop();
    }
}
