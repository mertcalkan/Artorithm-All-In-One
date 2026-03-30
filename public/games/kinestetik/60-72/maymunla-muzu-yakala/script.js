// --- KONFİGÜRASYON VE STATE ---
let canvas, ctx;
let score = 0;
let isPlaying = false;
let bananas = [];
let rawPose = null;
let smoothedPose = null;
let isMouthOpen = false;

// Kukla ellerinin ekrandaki güncel pozisyonları (Çarpışma tespiti için)
let puppetHands = { left: {x: -1000, y: -1000}, right: {x: -1000, y: -1000} };

// Görseller
const images = {};
const imagePaths = {
    head: 'images/monkey-head-bgremoved.png',
    torso: 'images/monkey-torso-bgremoved.png',
    upperArm: 'images/monkey-upperarm-bgremoved.png',
    lowerArm: 'images/monkey-lowerarm-bgremoved.png',
    hand: 'images/monkey-hand-bgremoved.png',
    leg: 'images/monkey-leg-bgremoved.png',
    banana: 'images/banana-bgremoved.png',
    bg: 'images/bg-game.png'
};

// Ses
let scoreSynth, delay;
let lastBananaTime = 0;
const bananaInterval = 1500;

// --- BAŞLATMA ---
window.onload = () => {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    
    resizeCanvas();
    loadAllImages();
    initUI();
    
    delay = new Tone.PingPongDelay({delayTime: "8n.", feedback: 0.1});
    scoreSynth = new Tone.Synth().connect(delay).toDestination();

    requestAnimationFrame(gameLoop);
};

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.onresize = resizeCanvas;

// --- GÖRSELLERİ YÜKLE ---
function loadAllImages() {
    for (let key in imagePaths) {
        images[key] = new Image();
        images[key].src = imagePaths[key];
        images[key].onerror = () => {
            console.warn(`${imagePaths[key]} bulunamadı. Lütfen görseli ekleyin.`);
        };
    }
}

// --- MEDIAPIPE POSE KURULUMU ---
const pose = new Pose({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}` });
pose.setOptions({
    modelComplexity: 0,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

pose.onResults((results) => {
    if (results.poseLandmarks) {
        // ÇÖZÜM 1: KUSURSUZ AYNA EFEKTİ (DÜĞÜM OLMAYI ELLER)
        rawPose = results.poseLandmarks.map(lm => ({
            x: 1 - lm.x, 
            y: lm.y,
            z: lm.z,
            visibility: lm.visibility
        }));
    }
});

// --- OYUN DÖNGÜSÜ (60 FPS) ---
function gameLoop(time) {
    if (isPlaying) {
        update(time);
        draw();
    }
    requestAnimationFrame(gameLoop);
}

function update(time) {
    if (rawPose) {
        if (!smoothedPose) {
            smoothedPose = JSON.parse(JSON.stringify(rawPose));
        } else {
            const indices = [0, 11, 12, 13, 14, 15, 16]; 
            indices.forEach(i => {
                // Hareketi akıcı tutmak için lerp 0.25
                smoothedPose[i].x = lerp(smoothedPose[i].x, rawPose[i].x, 0.25);
                smoothedPose[i].y = lerp(smoothedPose[i].y, rawPose[i].y, 0.25);
            });
        }
    }

    if (time - lastBananaTime > bananaInterval) {
        bananas.push({
            x: Math.random() * (canvas.width - 100) + 50,
            y: -50,
            speed: 4 + Math.random() * 3,
            rot: 0,
            rotSpeed: Math.random() * 4 - 2
        });
        lastBananaTime = time;
    }

    let mouthAlert = false;
    for (let i = bananas.length - 1; i >= 0; i--) {
        let b = bananas[i];
        b.y += b.speed;
        b.rot += b.rotSpeed;

        if (smoothedPose) {
            const distL = Math.hypot(b.x - puppetHands.left.x, b.y - puppetHands.left.y);
            const distR = Math.hypot(b.x - puppetHands.right.x, b.y - puppetHands.right.y);

            if (distL < 150 || distR < 150) mouthAlert = true;

            if (distL < 70 || distR < 70) {
                score += 10;
                document.getElementById('score').innerText = score;
                scoreSynth.triggerAttackRelease("C5", "8n");
                bananas.splice(i, 1);
                continue;
            }
        }
        if (b.y > canvas.height + 50) bananas.splice(i, 1);
    }
    isMouthOpen = mouthAlert;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (images.bg.complete && images.bg.naturalWidth > 0) {
        ctx.drawImage(images.bg, 0, 0, canvas.width, canvas.height);
    }

    if (smoothedPose) {
        drawMonkey();
    }

    bananas.forEach(b => {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot * Math.PI / 180);
        if (images.banana.complete && images.banana.naturalWidth > 0) {
            ctx.drawImage(images.banana, -40, -40, 80, 80);
        }
        ctx.restore();
    });
}

// --- RİGGİNG MOTORU (FORWARD KINEMATICS) ---
function drawMonkey() {
    const torsoHeight = canvas.height * 0.38; 
    const torsoWidth = torsoHeight * (687 / 1024);

    const nose = smoothedPose[0];
    const monkeyX = nose.x * canvas.width;
    const monkeyY = canvas.height * 0.60; 

    // 0. Bacaklar
    const legHeight = torsoHeight * 0.65; 
    const legWidth = legHeight * (506 / 1024);
    const legYOffset = (torsoHeight * 0.28); 
    
    drawImg(images.leg, monkeyX - (torsoWidth * 0.22), monkeyY + legYOffset, legWidth, legHeight);
    drawImg(images.leg, monkeyX + (torsoWidth * 0.22), monkeyY + legYOffset, legWidth, legHeight);

    // 1. Gövde
    drawImg(images.torso, monkeyX, monkeyY, torsoWidth, torsoHeight);

    // ÇÖZÜM 2: GERÇEK PİKSEL HESAPLAMASI
    function getPx(index) {
        return {
            x: smoothedPose[index].x * canvas.width,
            y: smoothedPose[index].y * canvas.height
        };
    }

    const p11 = getPx(11), p13 = getPx(13), p15 = getPx(15);
    const p12 = getPx(12), p14 = getPx(14), p16 = getPx(16);

    const angleLeftUpper = Math.atan2(p13.y - p11.y, p13.x - p11.x);
    const angleLeftLower = Math.atan2(p15.y - p13.y, p15.x - p13.x);
    
    const angleRightUpper = Math.atan2(p14.y - p12.y, p14.x - p12.x);
    const angleRightLower = Math.atan2(p16.y - p14.y, p16.x - p14.x);

    const armLength = torsoHeight * 0.45;
    const matchedHandSize = legWidth * 1.3;

    const shoulderYOffset = monkeyY - (torsoHeight * 0.32);
    const shoulderXOffset = torsoWidth * 0.32;

    puppetHands.left = renderRiggedArm(
        monkeyX - shoulderXOffset, 
        shoulderYOffset, 
        angleLeftUpper, angleLeftLower, armLength, armLength, matchedHandSize
    );

    puppetHands.right = renderRiggedArm(
        monkeyX + shoulderXOffset, 
        shoulderYOffset, 
        angleRightUpper, angleRightLower, armLength, armLength, matchedHandSize
    );

    // 3. Kafa ve Ağız
    const headSize = torsoWidth * 1.05;
    ctx.save();
    ctx.translate(monkeyX, monkeyY - (torsoHeight * 0.40)); 
    drawImg(images.head, 0, 0, headSize, headSize);
    
    if (isMouthOpen) {
        ctx.fillStyle = "#2c1e16";
        ctx.beginPath();
        ctx.ellipse(0, headSize * 0.22, headSize * 0.08, headSize * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function renderRiggedArm(shoulderX, shoulderY, angleUpper, angleLower, lengthUpper, lengthLower, handSize) {
    const armRatio = 506 / 1024; 
    const upperWidth = lengthUpper * armRatio;
    const lowerWidth = lengthLower * armRatio;

    const visualUpper = lengthUpper * 1.4; 
    const visualLower = lengthLower * 1.4;

    const elbowX = shoulderX + Math.cos(angleUpper) * lengthUpper;
    const elbowY = shoulderY + Math.sin(angleUpper) * lengthUpper;

    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(angleUpper - Math.PI/2);
    drawImg(images.upperArm, 0, lengthUpper/2 - (lengthUpper * 0.1), upperWidth, visualUpper);
    ctx.restore();

    const wristX = elbowX + Math.cos(angleLower) * lengthLower;
    const wristY = elbowY + Math.sin(angleLower) * lengthLower;

    ctx.save();
    ctx.translate(elbowX, elbowY);
    ctx.rotate(angleLower - Math.PI/2);
    drawImg(images.lowerArm, 0, lengthLower/2 - (lengthLower * 0.1), lowerWidth, visualLower);
    ctx.restore();

    ctx.save();
    ctx.translate(wristX, wristY);
    ctx.rotate(angleLower - Math.PI/2 + Math.PI); 
    drawImg(images.hand, 0, handSize * 0.15, handSize, handSize);
    ctx.restore();

    return { x: wristX, y: wristY };
}

// --- YARDIMCI FONKSİYONLAR ---
function drawImg(img, x, y, w, h) {
    if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    }
}

function lerp(a, b, n) { return (1 - n) * a + n * b; }

function initUI() {
    document.getElementById('start-btn').onclick = async () => {
        await Tone.start();
        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('loading').style.display = 'block';
        
        const videoElement = document.getElementById('webcam-preview');
        const camera = new Camera(videoElement, {
            onFrame: async () => { await pose.send({ image: videoElement }); },
            width: 640, height: 480
        });
        
        await camera.start();
        document.getElementById('loading').style.display = 'none';
        document.getElementById('game-screen').style.display = 'block';
        isPlaying = true;
    };

    document.getElementById('how-to-btn').onclick = () => {
        document.getElementById('how-to-popup').style.display = 'block';
    };
    document.getElementById('how-to-close').onclick = () => {
        document.getElementById('how-to-popup').style.display = 'none';
    };
}