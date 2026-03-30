import * as THREE from 'three';

// --- CONFIG & STATE ---
const CONFIG = {
    platformRadius: 2.5,
    platformHeight: 5, // %15 Azaltıldı (18 -> 15.3)
    platformGap: 5,
    moveSpeed: 0.07,      // Hız düşürüldü (0.18 -> 0.12)
    jumpForce: 0.6,
    gravity: 0.025,
    limitX: 14
};

const state = {
    score: 0,
    lives: 3,             // CAN SAYISI
    isPlaying: false,
    isGameOver: false,
    cameraY: 0
};

// --- THREE.JS SETUP ---
const gamePanel = document.getElementById('game-panel');
const canvas = document.getElementById('three-canvas');

const scene = new THREE.Scene();
scene.background = null; // CSS arka planını kullan

const camera = new THREE.PerspectiveCamera(50, gamePanel.clientWidth / gamePanel.clientHeight, 0.1, 1000);
camera.position.set(0, 8, 28);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setSize(gamePanel.clientWidth, gamePanel.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// --- IŞIKLANDIRMA (Metalik parlamayı desteklemek için ayarlandı) ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
dirLight.position.set(10, 20, 15);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
scene.add(dirLight);

// Karakterin arkasından vuran mavi dolgu ışığı (Cyberpunk havası)
const rimLight = new THREE.SpotLight(0x00ffff, 2.0);
rimLight.position.set(0, 10, -10);
rimLight.lookAt(0, 0, 0);
scene.add(rimLight);

// --- PLATFORM SHADER ---
const platformShaderMaterial = new THREE.ShaderMaterial({
    uniforms: {
        topColor: { value: new THREE.Color(0x89f7fe) },
        bottomColor: { value: new THREE.Color(0x66a6ff) },
        rimColor: { value: new THREE.Color(0xffffff) }
    },
    vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying vec2 vUv;
        void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPosition = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
        }
    `,
    fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 rimColor;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying vec2 vUv;

        void main() {
            float h = smoothstep(0.0, 1.0, vUv.y);
            vec3 color = mix(bottomColor, topColor, h);
            
            vec3 normal = normalize(vNormal);
            vec3 viewDir = normalize(vViewPosition);
            float rim = 1.0 - max(dot(viewDir, normal), 0.0);
            rim = smoothstep(0.3, 1.0, rim);
            
            gl_FragColor = vec4(color + rimColor * rim * 0.4, 1.0);
        }
    `
});

// --- BULUT SİSTEMİ ---
let clouds = [];

function createCloudSystem() {
    const cloudMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.1,
        emissive: 0x333333,
        transparent: true,
        opacity: 0.95
    });
    
    const sphereGeometry = new THREE.SphereGeometry(1, 16, 16);
    const positions = [
        [0, 0, 0, 1.5], [-1.2, 0.2, 0, 1.2], [1.2, 0.2, 0, 1.2],
        [0, 0.5, 0.8, 1], [0, 0.5, -0.8, 1],
        [-0.6, -0.3, 0.5, 0.9], [0.6, -0.3, 0.5, 0.9]
    ];

    for(let i=0; i<5; i++) {
        const cloudGroup = new THREE.Group();
        positions.forEach(([x, y, z, scale]) => {
            const sphere = new THREE.Mesh(sphereGeometry, cloudMaterial);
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

// --- OYUNCU (PLAYER - GÜNCELLENDİ) ---
class Player {
    constructor() {
        this.group = new THREE.Group();

        // --- GÖVDE (Metalik Silindir Levha) ---
        // MeshPhysicalMaterial ile parlak, pürüzsüz yüzey
        const bodyGeo = new THREE.CylinderGeometry(0.85, 0.85, 2.2, 64);
        const bodyMat = new THREE.MeshPhysicalMaterial({ 
            color: 0xeefeff, 
            metalness: 0.7,   // Metalik his
            roughness: 0.1,   // Çok pürüzsüz (parlak)
            clearcoat: 1.0,   // Cila katmanı
            clearcoatRoughness: 0.1
        });
        this.body = new THREE.Mesh(bodyGeo, bodyMat);
        this.body.position.y = 1.6; 
        this.body.castShadow = true;
        this.group.add(this.body);

        // --- DETAY HALKALARI (Levha görünümü için) ---
        const ringGeo = new THREE.TorusGeometry(0.9, 0.05, 16, 64);
        const ringMat = new THREE.MeshStandardMaterial({ color: 0x00aaff, emissive: 0x002244 });
        
        const ring1 = new THREE.Mesh(ringGeo, ringMat); ring1.position.y = 2.2; ring1.rotation.x = Math.PI/2;
        const ring2 = new THREE.Mesh(ringGeo, ringMat); ring2.position.y = 1.6; ring2.rotation.x = Math.PI/2;
        const ring3 = new THREE.Mesh(ringGeo, ringMat); ring3.position.y = 1.0; ring3.rotation.x = Math.PI/2;
        
        this.group.add(ring1);
        this.group.add(ring2);
        this.group.add(ring3);

        // Yüz
        const eyeGeo = new THREE.SphereGeometry(0.12, 16, 16);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat); leftEye.position.set(-0.3, 2.0, 0.82);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat); rightEye.position.set(0.3, 2.0, 0.82);
        this.group.add(leftEye); this.group.add(rightEye);

        const cheekGeo = new THREE.SphereGeometry(0.1, 16, 16);
        const cheekMat = new THREE.MeshBasicMaterial({ color: 0xffaaaa });
        const leftCheek = new THREE.Mesh(cheekGeo, cheekMat); leftCheek.position.set(-0.4, 1.85, 0.84);
        const rightCheek = new THREE.Mesh(cheekGeo, cheekMat); rightCheek.position.set(0.4, 1.85, 0.84);
        this.group.add(leftCheek); this.group.add(rightCheek);

        const mouthGeo = new THREE.TorusGeometry(0.1, 0.03, 8, 16, Math.PI);
        const mouth = new THREE.Mesh(mouthGeo, eyeMat);
        mouth.position.set(0, 1.8, 0.82);
        mouth.rotation.x = Math.PI; 
        this.group.add(mouth);

        // Bacaklar
        const legGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.9, 16);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
        this.leftLeg = new THREE.Mesh(legGeo, legMat); this.leftLeg.position.set(-0.3, 0.45, 0); this.leftLeg.castShadow = true;
        this.rightLeg = new THREE.Mesh(legGeo, legMat); this.rightLeg.position.set(0.3, 0.45, 0); this.rightLeg.castShadow = true;
        this.group.add(this.leftLeg); this.group.add(this.rightLeg);

        scene.add(this.group);

        this.velocity = new THREE.Vector3(0, 0, 0);
        this.isJumping = false;
        this.onPlatform = null;
        this.legAngle = 0;
    }

    jump() {
        if (!state.isPlaying || state.isGameOver) return;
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
                
                // Zıplama toleransını ayarladık
                if (charBottom <= pTop + 0.5 && charBottom > pTop - 1.0) {
                    const dist = Math.abs(this.group.position.x - p.mesh.position.x);
                    if (dist < CONFIG.platformRadius * 1.2) {
                        this.land(p);
                        return;
                    }
                }
            }
            
            // --- DÜŞME & CAN KAYBETME MANTIĞI ---
            if (this.group.position.y < state.cameraY - 20) {
                this.loseLife();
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

    loseLife() {
        state.lives--;
        updateLivesUI();

        if (state.lives > 0) {
            // Can varsa yukarı fırlat (Kurtarma Zıplayışı)
            this.velocity.y = CONFIG.jumpForce * 1.5; 
            // X pozisyonunu sıfırla ki merkeze yakın bir yere düşme şansı olsun
            // Veya sadece yukarı fırlatıp şansını denesin (daha heyecanlı)
            this.isJumping = true;
            this.onPlatform = null;
        } else {
            gameOver();
        }
    }
}

// --- PLATFORM ---
class Platform {
    constructor(y, isMoving = false) {
        const geometry = new THREE.CylinderGeometry(CONFIG.platformRadius, CONFIG.platformRadius, CONFIG.platformHeight, 32);
        const material = platformShaderMaterial.clone();
        
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.y = y;
        this.mesh.receiveShadow = true;
        this.mesh.castShadow = true;
        scene.add(this.mesh);

        this.isMoving = isMoving;
        this.direction = Math.random() > 0.5 ? 1 : -1;
        this.speed = CONFIG.moveSpeed + (state.score * 0.003); // Hız artışını azalttım
        this.visited = false;

        if (isMoving) {
            this.mesh.position.x = this.direction * CONFIG.limitX;
        } else {
            this.mesh.position.x = 0;
            this.visited = true;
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
        this.mesh.material.uniforms.rimColor.value.set(0x00ff00);
    }
}

// --- OYUN YÖNETİMİ ---
let platforms = [];
let player;

function initGame() {
    platforms.forEach(p => scene.remove(p.mesh));
    if (player) scene.remove(player.group);
    platforms = [];

    state.score = 0;
    state.lives = 3; // Canı sıfırla
    state.isGameOver = false;
    state.cameraY = 0;
    
    document.getElementById('score-display').innerText = '0';
    updateLivesUI();
    document.getElementById('game-message').classList.add('hidden');

    const startY = -8; 
    const p1 = new Platform(startY, false);
    platforms.push(p1);
    platforms.push(new Platform(startY + CONFIG.platformGap, true));

    player = new Player();
    player.onPlatform = p1; 
    player.group.position.x = p1.mesh.position.x;
    player.group.position.y = p1.mesh.position.y + CONFIG.platformHeight/2;

    camera.position.y = 6;
    state.isPlaying = true;
}

function updateLivesUI() {
    const hearts = "❤".repeat(state.lives);
    document.getElementById('lives-display').innerText = hearts;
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
    if (!state.isPlaying && !state.isGameOver) {
        document.getElementById('start-btn').click();
        return;
    }
    if (state.isGameOver) {
        initGame();
        return;
    }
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
    onFrame: async () => { await pose.send({image: videoElement}); },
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