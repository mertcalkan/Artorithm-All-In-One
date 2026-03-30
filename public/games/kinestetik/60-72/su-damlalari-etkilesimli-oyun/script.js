import * as THREE from 'three';

// --- CONFIG & STATE ---
const CONFIG = {
    platformRadius: 2.5,
    platformHeight: 5, 
    platformGap: 5,
    moveSpeed: 0.07,     
    jumpForce: 0.6,
    gravity: 0.025,
    limitX: 14
};

const state = {
    score: 0,
    isPlaying: false,
    isGameOver: false,
    isCountingDown: false,
    cameraY: 0,
    poseReady: false
};

// --- THREE.JS SETUP ---
const gamePanel = document.getElementById('game-panel');
const canvas = document.getElementById('three-canvas');

const scene = new THREE.Scene();
scene.background = null;

const camera = new THREE.PerspectiveCamera(50, gamePanel.clientWidth / gamePanel.clientHeight, 0.1, 1000);
camera.position.set(0, 8, 28);

const renderer = new THREE.WebGLRenderer({ 
    canvas, 
    alpha: true, 
    antialias: true,
    powerPreference: "high-performance"
});
renderer.setSize(gamePanel.clientWidth, gamePanel.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// --- IŞIKLANDIRMA ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
dirLight.position.set(10, 20, 15);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
scene.add(dirLight);

const rimLight = new THREE.SpotLight(0x00ffff, 2.0);
rimLight.position.set(0, 10, -10);
rimLight.lookAt(0, 0, 0);
scene.add(rimLight);

// --- PLATFORM MATERIAL (Düz Mavi - Gradient Yok) ---
const platformMaterial = new THREE.MeshStandardMaterial({
    color: 0x66a6ff, 
    roughness: 0.4,
    metalness: 0.1
});

// --- BULUT SİSTEMİ ---
let clouds = [];
const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.1,
    emissive: 0x333333,
    transparent: true,
    opacity: 0.95
});
const cloudGeometry = new THREE.SphereGeometry(1, 16, 16);

function createCloudSystem() {
    const positions = [
        [0, 0, 0, 1.5], [-1.2, 0.2, 0, 1.2], [1.2, 0.2, 0, 1.2],
        [0, 0.5, 0.8, 1], [0, 0.5, -0.8, 1],
        [-0.6, -0.3, 0.5, 0.9], [0.6, -0.3, 0.5, 0.9]
    ];

    for(let i=0; i<5; i++) {
        const cloudGroup = new THREE.Group();
        positions.forEach(([x, y, z, scale]) => {
            const sphere = new THREE.Mesh(cloudGeometry, cloudMaterial);
            sphere.position.set(x, y, z);
            sphere.scale.setScalar(scale);
            cloudGroup.add(sphere);
        });

        cloudGroup.userData = {
            offsetX: (Math.random() - 0.5) * 30,
            offsetY: Math.random() * 10 - 5,
            offsetZ: -20 - Math.random() * 15,
            speed: 0.5 + Math.random() * 0.5,
            swayRange: 3 + Math.random() * 2
        };
        scene.add(cloudGroup);
        clouds.push(cloudGroup);
    }
}

// --- OYUNCU (PLAYER - DÜZELTİLDİ) ---
class Player {
    constructor() {
        this.group = new THREE.Group();

        // 1. GÖVDE (Yukarı taşındı: y=2.3)
        // Bacaklar uzadığı için gövdeyi yukarı alıyoruz ki bacakların üstüne otursun.
        const bodyGeo = new THREE.CylinderGeometry(0.85, 0.85, 2.2, 32);
        const bodyMat = new THREE.MeshPhysicalMaterial({ 
            color: 0x00ffff,
            emissive: 0x008888,
            emissiveIntensity: 0.6,
            metalness: 0.3,
            roughness: 0.1
        });
        this.body = new THREE.Mesh(bodyGeo, bodyMat);
        this.body.position.y = 2.3; // Eski değeri 1.6 idi, +0.7 arttırdık
        this.body.castShadow = true;
        this.group.add(this.body);

        // 2. YÜZ (Koordinatlar gövdeye göre güncellendi: +0.7 eklendi)
        const eyeGeo = new THREE.SphereGeometry(0.12, 8, 8);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat); 
        leftEye.position.set(-0.3, 2.7, 0.82); // y: 2.0 -> 2.7
        
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat); 
        rightEye.position.set(0.3, 2.7, 0.82); // y: 2.0 -> 2.7
        
        this.group.add(leftEye); this.group.add(rightEye);

        // --- GAMZELER (BELİRGİNLEŞTİRİLDİ) ---
        const cheekGeo = new THREE.SphereGeometry(0.12, 16, 16); 
        const cheekMat = new THREE.MeshBasicMaterial({ color: 0xffaaaa }); 
        
        const leftCheek = new THREE.Mesh(cheekGeo, cheekMat); 
        leftCheek.position.set(-0.45, 2.55, 0.88); // Hafif dışarı çıkarıldı (z: 0.88) ve yukarı alındı
        
        const rightCheek = new THREE.Mesh(cheekGeo, cheekMat); 
        rightCheek.position.set(0.45, 2.55, 0.88);
        
        this.group.add(leftCheek); this.group.add(rightCheek);

        // Ağız
        const mouthGeo = new THREE.TorusGeometry(0.1, 0.03, 8, 16, Math.PI);
        const mouth = new THREE.Mesh(mouthGeo, eyeMat);
        mouth.position.set(0, 2.5, 0.82); // y: 1.8 -> 2.5
        mouth.rotation.x = Math.PI; 
        this.group.add(mouth);

        // 3. BACAKLAR (DÜZELTİLDİ: AŞAĞI DOĞRU UZAMA)
        // Yükseklik 1.6 (Uzun bacak). 
        // Pozisyon y=0.8 (Merkez). Böylece alt kısım y=0 (Zemin) olur.
        const legGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.6, 8);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
        
        this.leftLeg = new THREE.Mesh(legGeo, legMat); 
        this.leftLeg.position.set(-0.3, 0.8, 0); 
        this.leftLeg.castShadow = true;
        
        this.rightLeg = new THREE.Mesh(legGeo, legMat); 
        this.rightLeg.position.set(0.3, 0.8, 0); 
        this.rightLeg.castShadow = true;
        
        this.group.add(this.leftLeg); this.group.add(this.rightLeg);

        scene.add(this.group);

        this.velocity = new THREE.Vector3(0, 0, 0);
        this.isJumping = false;
        this.onPlatform = null;
        this.legAngle = 0;
    }

    jump() {
        if (!state.isPlaying || state.isGameOver || state.isCountingDown) return;
        if (this.isJumping) return;
        
        const sound = document.getElementById('jump-sound');
        if (sound) {
            sound.currentTime = 0; 
            sound.play().catch(e => {}); 
        }

        this.velocity.y = CONFIG.jumpForce;
        this.isJumping = true;
        this.onPlatform = null;
    }

    update() {
        if (!state.isPlaying) return;

        this.velocity.y -= CONFIG.gravity;
        this.group.position.y += this.velocity.y;

        if (this.onPlatform) {
            this.group.position.x = this.onPlatform.mesh.position.x;
            this.velocity.y = 0;
            // Platform üstünde duruş: Bacaklar zeminde (y=0 relative) olduğu için platform yüksekliğine eşitliyoruz.
            this.group.position.y = this.onPlatform.mesh.position.y + CONFIG.platformHeight/2; 
            this.isJumping = false;
            this.leftLeg.rotation.x = 0; this.rightLeg.rotation.x = 0;
        } else {
            this.legAngle += 0.3;
            this.leftLeg.rotation.x = Math.sin(this.legAngle) * 0.5;
            this.rightLeg.rotation.x = -Math.sin(this.legAngle) * 0.5;
        }

        if (this.velocity.y < 0) {
            for (let p of platforms) {
                const pTop = p.mesh.position.y + CONFIG.platformHeight/2;
                const charBottom = this.group.position.y;
                
                if (charBottom <= pTop + 0.5 && charBottom > pTop - 1.0) {
                    const dist = Math.abs(this.group.position.x - p.mesh.position.x);
                    if (dist < CONFIG.platformRadius * 1.2) {
                        this.land(p);
                        return;
                    }
                }
            }
            
            if (this.group.position.y < state.cameraY - 20) {
                gameOver();
            }
        }
    }

    land(platform) {
        this.isJumping = false;
        this.velocity.y = 0;
        this.onPlatform = platform;
        this.group.position.y = platform.mesh.position.y + CONFIG.platformHeight/2;
        
        if (!platform.visited) {
            platform.visited = true;
            platform.stop();
            state.score++;
            document.getElementById('score-display').innerText = state.score;
            spawnNextPlatform();
        }
    }
}

// --- PLATFORM ---
class Platform {
    constructor(y, isMoving = false) {
        const geometry = new THREE.CylinderGeometry(CONFIG.platformRadius, CONFIG.platformRadius, CONFIG.platformHeight, 32);
        const material = platformMaterial.clone();
        
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.y = y;
        this.mesh.receiveShadow = true;
        this.mesh.castShadow = true;
        scene.add(this.mesh);

        this.isMoving = isMoving;
        this.direction = Math.random() > 0.5 ? 1 : -1;
        this.speed = CONFIG.moveSpeed + (state.score * 0.003); 
        this.visited = false;

        if (isMoving) {
            this.mesh.position.x = this.direction * CONFIG.limitX;
        } else {
            this.mesh.position.x = 0;
            this.visited = true;
            this.mesh.material.color.setHex(0x4488cc);
        }
    }

    update() {
        if (this.isMoving && !this.visited) {
            this.mesh.position.x -= this.direction * this.speed;
            if (this.mesh.position.x > CONFIG.limitX || this.mesh.position.x < -CONFIG.limitX) {
                this.direction *= -1;
            }
        }
    }

    stop() {
        this.isMoving = false;
        // this.mesh.material.color.setHex(0x00ff00);
    }
}

// --- OYUN YÖNETİMİ ---
let platforms = [];
let player;

function startCountdown() {
    state.isCountingDown = true;
    const overlay = document.getElementById('countdown-overlay');
    const text = document.getElementById('countdown-text');
    
    document.getElementById('game-message').classList.add('hidden');
    overlay.classList.remove('hidden');
    
    let count = 3;
    text.innerText = count;

    const interval = setInterval(() => {
        count--;
        if (count > 0) {
            text.innerText = count;
        } else if (count === 0) {
            text.innerText = "BAŞLA!";
        } else {
            clearInterval(interval);
            overlay.classList.add('hidden');
            state.isCountingDown = false;
            state.isPlaying = true;
        }
    }, 1000);
}

function initGame() {
    platforms.forEach(p => scene.remove(p.mesh));
    if (player) scene.remove(player.group);
    platforms = [];

    state.score = 0;
    state.isGameOver = false;
    state.isPlaying = false;
    state.cameraY = 0;
    
    document.getElementById('score-display').innerText = '0';
    
    const startY = -14; 
    const p1 = new Platform(startY, false);
    platforms.push(p1);
    platforms.push(new Platform(startY + CONFIG.platformGap, true));

    player = new Player();
    player.onPlatform = p1; 
    player.group.position.x = p1.mesh.position.x;
    player.group.position.y = p1.mesh.position.y + CONFIG.platformHeight/2;

    camera.position.y = 6;
    
    startCountdown();
}

function spawnNextPlatform() {
    const lastP = platforms[platforms.length-1];
    const newY = lastP.mesh.position.y + CONFIG.platformGap;
    platforms.push(new Platform(newY, true));

    if (platforms.length > 8) {
        const oldP = platforms.shift();
        scene.remove(oldP.mesh);
    }
}

function gameOver() {
    state.isGameOver = true;
    state.isPlaying = false;
    const msg = document.getElementById('game-message');
    msg.classList.remove('hidden');
    msg.querySelector('h1').innerText = "OYUN BİTTİ";
    msg.querySelector('p').innerText = "Skor: " + state.score;
    msg.querySelector('button').innerText = "TEKRAR DENE";
}

function updateCamera() {
    if (!player) return;
    const targetY = player.group.position.y + 10;
    if (targetY > state.cameraY) {
        state.cameraY += (targetY - state.cameraY) * 0.1;
    }
    camera.position.y = state.cameraY;
    camera.lookAt(0, state.cameraY - 4, 0);
}

// --- WINGMAN KONTROL (MEDIA PIPE) ---
let armState = 'DOWN';
const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('pose_canvas');
const canvasCtx = canvasElement.getContext('2d');
const armStateIndicator = document.getElementById('arm-state-indicator');

function onPoseResults(results) {
    if (!state.poseReady) {
        state.poseReady = true;
        const btn = document.getElementById('start-btn');
        btn.innerText = "OYUNA BAŞLA";
        btn.disabled = false;
        armStateIndicator.innerText = "DURUM: BEKLENİYOR";
    }

    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    
    if (results.poseLandmarks) {
        const landmarks = results.poseLandmarks;
        drawConnectors(canvasCtx, landmarks, POSE_CONNECTIONS, { color: armState === 'UP' ? '#00FF00' : '#FF0000', lineWidth: 4 });
        drawLandmarks(canvasCtx, landmarks, { color: '#FFFF00', lineWidth: 2, radius: 4 });

        const leftShoulder = landmarks[11];
        const rightShoulder = landmarks[12];
        const leftWrist = landmarks[15];
        const rightWrist = landmarks[16];

        if (leftShoulder && rightShoulder && leftWrist && rightWrist) {
            const wristsY = (leftWrist.y + rightWrist.y) / 2;
            const shouldersY = (leftShoulder.y + rightShoulder.y) / 2;
            
            const upThreshold = shouldersY + 0.05;  
            const downThreshold = shouldersY + 0.20; 

            if (armState === 'DOWN') {
                if (wristsY < upThreshold) {
                    armState = 'UP';
                    armStateIndicator.innerText = "DURUM: HAZIR (Yukarıda)";
                    armStateIndicator.style.color = "#00FF00";
                }
            } else if (armState === 'UP') {
                if (wristsY > downThreshold) {
                    armState = 'DOWN';
                    armStateIndicator.innerText = "DURUM: FLAP! (Aşağıda)";
                    armStateIndicator.style.color = "#FF0000";
                    triggerFlap();
                }
            }
        }
    }
    canvasCtx.restore();
}

function triggerFlap() {
    if (!state.isPlaying && !state.isGameOver && !state.isCountingDown) {
        if (!document.getElementById('start-btn').disabled) {
            document.getElementById('start-btn').click();
        }
        return;
    }
    if (state.isGameOver) {
        initGame();
        return;
    }
    if (state.isCountingDown) return;

    if (state.isPlaying) {
        player.jump();
    }
}

const pose = new Pose({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
}});

pose.setOptions({
    modelComplexity: 1, 
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});
pose.onResults(onPoseResults);

const cameraInput = new Camera(videoElement, {
    onFrame: async () => { 
        await pose.send({image: videoElement}); 
    },
    width: 640,
    height: 480
});
cameraInput.start();

// --- ANIMATION LOOP ---
createCloudSystem(); 

function animate() {
    requestAnimationFrame(animate);

    if (state.isPlaying && !state.isGameOver) {
        platforms.forEach(p => p.update());
        player.update();
        updateCamera();
        
        const time = Date.now() * 0.001;
        clouds.forEach(c => {
            c.position.y = camera.position.y + c.userData.offsetY;
            c.position.x = c.userData.offsetX + Math.sin(time * c.userData.speed) * c.userData.swayRange;
        });
    }

    renderer.render(scene, camera);
}
animate();

document.getElementById('start-btn').addEventListener('click', initGame);

const resizeObserver = new ResizeObserver(() => {
    const width = gamePanel.clientWidth;
    const height = gamePanel.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
});
resizeObserver.observe(gamePanel);