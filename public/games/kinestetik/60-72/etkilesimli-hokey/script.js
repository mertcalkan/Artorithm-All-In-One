// --- 1. UI VE DURUM YÖNETİMİ ---
const mainMenu = document.getElementById('main-menu');
const gameContainer = document.getElementById('game-container');
const difficultyBtns = document.querySelectorAll('.menu-btn:not(.info)');
const scoreBoard = document.getElementById('score-board');
const statusText = document.getElementById('status-text');

// Popup Elemanları
const btnHowTo = document.getElementById('btn-how-to');
const howToModal = document.getElementById('how-to-modal');
const btnCloseHowTo = document.getElementById('btn-close-how-to');
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const btnSaveSettings = document.getElementById('btn-save-settings');

let playerScore = 0;
let aiScore = 0;
let gameActive = false;
let isPointActive = false; 
let controlMode = 'hand'; 

// Popup Event Listener'ları
btnHowTo.addEventListener('click', () => { howToModal.style.display = 'flex'; });
btnCloseHowTo.addEventListener('click', () => { howToModal.style.display = 'none'; });

settingsBtn.addEventListener('click', () => { settingsModal.style.display = 'flex'; });
btnSaveSettings.addEventListener('click', () => { 
    const selectedMode = document.querySelector('input[name="control-mode"]:checked').value;
    controlMode = selectedMode;
    settingsModal.style.display = 'none'; 
});

// Kamera Boyutlandırma Mantığı (Sol Üstten)
const cameraContainer = document.getElementById('camera-container');
const resizeHandle = document.getElementById('resize-handle');
let isResizing = false;
let startX, startY, startWidth, startHeight;

resizeHandle.addEventListener('mousedown', (e) => {
    isResizing = true;
    startX = e.clientX;
    startY = e.clientY;
    startWidth = cameraContainer.offsetWidth;
    startHeight = cameraContainer.offsetHeight;
    document.addEventListener('mousemove', doDrag, false);
    document.addEventListener('mouseup', stopDrag, false);
    e.preventDefault();
});

function doDrag(e) {
    if (!isResizing) return;
    const newWidth = startWidth + (startX - e.clientX);
    const newHeight = startHeight + (startY - e.clientY);
    
    if (newWidth > 150) cameraContainer.style.width = newWidth + 'px';
    if (newHeight > 100) cameraContainer.style.height = newHeight + 'px';
}

function stopDrag() {
    isResizing = false;
    document.removeEventListener('mousemove', doDrag, false);
    document.removeEventListener('mouseup', stopDrag, false);
}

// Zorluk Ayarları Algoritması
const difficultySettings = {
    easy: { aiSpeed: 0.03, aiReach: 2.0, ballSpeed: 0.35 },
    medium: { aiSpeed: 0.07, aiReach: 3.0, ballSpeed: 0.45 },
    hard: { aiSpeed: 0.12, aiReach: 4.5, ballSpeed: 0.55 },
    very_hard: { aiSpeed: 0.20, aiReach: 6.0, ballSpeed: 0.65 }
};

let currentDifficulty = difficultySettings.medium; 

difficultyBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        const level = e.target.getAttribute('data-level');
        if(level) {
            currentDifficulty = difficultySettings[level];
            mainMenu.style.display = 'none';
            gameContainer.style.display = 'block';
            gameActive = true; 
            initThreeJS();
            initMediaPipe();
        }
    });
});

function updateScore() { scoreBoard.innerText = `Sen ${playerScore} - ${aiScore} Rakip`; }

function showStatus(text, duration = 1000) {
    statusText.innerText = text;
    statusText.style.display = 'block';
    setTimeout(() => { statusText.style.display = 'none'; }, duration);
}

// --- 2. MEDIAPIPE ---
const videoElement = document.getElementById('input_video');
let isSwinging = false;
let rightWristPrev = { x: 0, y: 0 };
let rightHandWasVisible = false;
let targetPlayerX = 0; 
const SWING_THRESHOLD = 0.03; 

function onResults(results) {
    if (!gameActive || !isPointActive) return; 

    if (results.poseLandmarks) {
        const leftWrist = results.poseLandmarks[15]; 
        const rightWrist = results.poseLandmarks[16]; 
        
        let playerXInput = 0.5;
        let hasValidInput = false;

        if (controlMode === 'hand') {
            if (leftWrist && leftWrist.visibility > 0.5) {
                playerXInput = leftWrist.x;
                hasValidInput = true;
            }
        } else if (controlMode === 'body') {
            const leftShoulder = results.poseLandmarks[11];
            const rightShoulder = results.poseLandmarks[12];
            if (leftShoulder && rightShoulder && leftShoulder.visibility > 0.5 && rightShoulder.visibility > 0.5) {
                playerXInput = (leftShoulder.x + rightShoulder.x) / 2;
                hasValidInput = true;
            }
        }

        if (hasValidInput) {
            targetPlayerX = (playerXInput - 0.5) * -COURT_WIDTH * 1.5;
            const maxX = COURT_WIDTH / 2 - 1;
            targetPlayerX = Math.max(-maxX, Math.min(maxX, targetPlayerX));
        }

        const isRightVisible = rightWrist && rightWrist.visibility > 0.5;

        if (isRightVisible) {
            const dx = rightWrist.x - rightWristPrev.x;
            const dy = rightWrist.y - rightWristPrev.y;
            const speed = Math.sqrt(dx * dx + dy * dy);

            if (!rightHandWasVisible || speed > SWING_THRESHOLD) {
                triggerSwing();
            }
            rightWristPrev = { x: rightWrist.x, y: rightWrist.y };
        } else {
            rightWristPrev = { x: 0, y: 0 };
        }
        rightHandWasVisible = isRightVisible;
    }
}

function triggerSwing() {
    if (isSwinging || !isPointActive) return;
    isSwinging = true;
    checkHit();
    setTimeout(() => { isSwinging = false; }, 300); 
}

const pose = new Pose({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
}});
pose.setOptions({
    modelComplexity: 0,
    smoothLandmarks: true,
    enableSegmentation: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});
pose.onResults(onResults);

function initMediaPipe() {
    const camera = new Camera(videoElement, {
        onFrame: async () => { await pose.send({image: videoElement}); },
        width: 320, height: 240
    });
    camera.start();
}

// --- 3. THREE.JS & GLSL SHADERLARI ---
let scene, camera, renderer;
let ball, playerRacket, aiPlayer;
let ballVelocity = new THREE.Vector3(0, 0, 0);

// GÜNCELLEMELER BURADA (Genişlik arttı, Yarıçap 1.5 katına çıktı)
const COURT_LENGTH = 40;
const COURT_WIDTH = 36; 
const GOAL_WIDTH = 10;  
const GRAVITY = -0.015; 
const BALL_RADIUS = 0.525; // Eski değer 0.35'in tam 1.5 katı

// Ortak GLSL Vertex Shader
const commonVertexShader = `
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
`;

// Metalik GLSL Fragment Shader (Raketler ve Kale Direkleri İçin)
const metalFragmentShader = `
    uniform vec3 baseColor;
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    
    void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
        
        float diff = max(dot(normal, lightDir), 0.0);
        vec3 reflectDir = reflect(-lightDir, normal);
        float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);
        
        vec3 ambient = baseColor * 0.4;
        vec3 diffuse = baseColor * diff;
        vec3 specular = vec3(0.8) * spec; // Metalik yansıma
        
        gl_FragColor = vec4(ambient + diffuse + specular, 1.0);
    }
`;

// Buz Zemin GLSL Fragment Shader (Puck ve Saha için revize edilebilir)
const iceFragmentShader = `
    uniform vec3 baseColor;
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    varying vec2 vUv;
    
    float rand(vec2 co){
        return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
    }

    void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        vec3 lightDir = normalize(vec3(0.5, 1.0, 0.5));
        
        float noise = rand(vUv * 5.0) * 0.08;
        float diff = max(dot(normal, lightDir), 0.0);
        vec3 reflectDir = reflect(-lightDir, normal);
        float spec = pow(max(dot(viewDir, reflectDir), 0.0), 64.0);
        
        vec3 color = baseColor - noise;
        gl_FragColor = vec4((color * (diff + 0.3)) + vec3(spec * 0.6), 1.0);
    }
`;

function createCustomMaterial(colorHex, type = 'metal') {
    return new THREE.ShaderMaterial({
        uniforms: { baseColor: { value: new THREE.Color(colorHex) } },
        vertexShader: commonVertexShader,
        fragmentShader: type === 'metal' ? metalFragmentShader : iceFragmentShader
    });
}

function initThreeJS() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e); 
    scene.fog = new THREE.Fog(0x1a1a2e, 30, 90); 

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 14, 34); 
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true }); 
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; 
    document.getElementById('webgl-output').innerHTML = ''; 
    document.getElementById('webgl-output').appendChild(renderer.domElement);

    const courtGeo = new THREE.PlaneGeometry(COURT_WIDTH, COURT_LENGTH);
    const courtMat = createCustomMaterial(0xe0f7fa, 'ice');
    const court = new THREE.Mesh(courtGeo, courtMat);
    court.rotation.x = -Math.PI / 2;
    court.position.y = -0.01;
    scene.add(court);

    // Çizgiler ve SANTRA EKLENTİSİ
    function createLine(w, h, x, z, colorHex = 0xcc0000) {
        const lineGeo = new THREE.PlaneGeometry(w, h);
        const lineMat = new THREE.MeshBasicMaterial({ color: colorHex });
        const line = new THREE.Mesh(lineGeo, lineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(x, 0.00, z);
        scene.add(line);
    }

    const lineWidth = 0.4;
    createLine(COURT_WIDTH, lineWidth, 0, 0, 0xcc0000); // Orta Çizgi
    
    // Santra Yuvarlağı
    const circleGeo = new THREE.RingGeometry(3.5, 3.9, 64);
    const circleMat = new THREE.MeshBasicMaterial({ color: 0xcc0000, side: THREE.DoubleSide });
    const centerCircle = new THREE.Mesh(circleGeo, circleMat);
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.y = 0.005;
    scene.add(centerCircle);

    createLine(COURT_WIDTH, lineWidth, 0, COURT_LENGTH/4, 0x0000cc); 
    createLine(COURT_WIDTH, lineWidth, 0, -COURT_LENGTH/4, 0x0000cc); 
    createLine(COURT_WIDTH, lineWidth, 0, COURT_LENGTH/2 - 2, 0xcc0000); 
    createLine(COURT_WIDTH, lineWidth, 0, -COURT_LENGTH/2 + 2, 0xcc0000); 

    createRinkBoards();
    createTribunes();

    const netMatGLSL = new THREE.ShaderMaterial({
        vertexShader: `
            varying vec2 vUv;
            void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: `
            varying vec2 vUv;
            void main() {
                vec2 grid = fract(vUv * vec2(40.0, 15.0)); 
                if (grid.x > 0.15 && grid.y > 0.15) discard; 
                gl_FragColor = vec4(1.0, 1.0, 1.0, 0.8);
            }
        `,
        side: THREE.DoubleSide,
        transparent: true
    });

    createGoal(COURT_LENGTH/2 - 2, netMatGLSL);  
    createGoal(-COURT_LENGTH/2 + 2, netMatGLSL); 

    // Hokey Diski (Puck)
    const ballGeo = new THREE.CylinderGeometry(BALL_RADIUS, BALL_RADIUS, 0.2, 32);
    const ballMat = createCustomMaterial(0x222222, 'metal');
    ball = new THREE.Mesh(ballGeo, ballMat);
    scene.add(ball);

    function createRacket(colorHex) {
        const stickGroup = new THREE.Group();
        
        const shaftGeo = new THREE.CylinderGeometry(0.1, 0.1, 4);
        const shaftMat = createCustomMaterial(0x555555, 'metal');
        const shaft = new THREE.Mesh(shaftGeo, shaftMat);
        shaft.position.y = 1.5;
        shaft.rotation.z = Math.PI / 16;
        stickGroup.add(shaft);

        const bladeGeo = new THREE.BoxGeometry(0.2, 0.5, 2.5); 
        const bladeMat = createCustomMaterial(colorHex, 'metal');
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.set(0.4, -0.3, 0.6);
        stickGroup.add(blade);

        return stickGroup;
    }

    aiPlayer = createRacket(0xff0000);
    aiPlayer.position.set(0, 1, -COURT_LENGTH/2 + 4);
    scene.add(aiPlayer);

    playerRacket = createRacket(0x0066ff);
    playerRacket.position.set(0, 1, 16);
    scene.add(playerRacket);

    serveBall(true);
    animate();
}

function createRinkBoards() {
    const boardHeight = 1.5;
    const boardMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }); 
    const borderMat = createCustomMaterial(0xfddb3a, 'metal'); 

    function buildWall(w, d, x, z) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, boardHeight, d), boardMat);
        wall.position.set(x, boardHeight/2, z);
        scene.add(wall);
        
        const topBorder = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), borderMat);
        topBorder.position.set(x, boardHeight, z);
        scene.add(topBorder);
    }

    buildWall(0.5, COURT_LENGTH, COURT_WIDTH/2 + 0.25, 0);
    buildWall(0.5, COURT_LENGTH, -COURT_WIDTH/2 - 0.25, 0);
    buildWall(COURT_WIDTH, 0.5, 0, COURT_LENGTH/2 + 0.25);
    buildWall(COURT_WIDTH, 0.5, 0, -COURT_LENGTH/2 - 0.25);
}

// 6 Katmandan 3 Katmana Düşürüldü
function createTribunes() {
    const seatWidth = 1.6;
    const seatGeo = new THREE.BoxGeometry(seatWidth, 0.6, COURT_LENGTH * 0.9);
    
    const matRed = createCustomMaterial(0xaa0000, 'metal');
    const matWhite = createCustomMaterial(0xeeeeee, 'metal');
    
    // Yalnızca 3 katman
    for(let i = 0; i < 3; i++) {
        const currentMat = (i % 2 === 0) ? matRed : matWhite; 
        const heightPos = 1.5 + (i * 1.8); 
        
        const rightSeat = new THREE.Mesh(seatGeo, currentMat);
        rightSeat.position.set(COURT_WIDTH/2 + 2 + (i * seatWidth * 1.1), heightPos, 0);
        rightSeat.rotation.z = Math.PI / 12; 
        scene.add(rightSeat);

        const leftSeat = new THREE.Mesh(seatGeo, currentMat);
        leftSeat.position.set(-COURT_WIDTH/2 - 2 - (i * seatWidth * 1.1), heightPos, 0);
        leftSeat.rotation.z = -Math.PI / 12;
        scene.add(leftSeat);
    }
}

function createGoal(zPos, netMat) {
    const goalGroup = new THREE.Group();
    const isPlayerSide = zPos > 0;
    const depth = 2.5;
    const height = 2.5;
    
    const postMat = createCustomMaterial(0xcc0000, 'metal');
    const postGeo = new THREE.CylinderGeometry(0.1, 0.1, height);
    
    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(-GOAL_WIDTH/2, height/2, 0);
    const rightPost = new THREE.Mesh(postGeo, postMat);
    rightPost.position.set(GOAL_WIDTH/2, height/2, 0);
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, GOAL_WIDTH), postMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, height, 0);
    
    goalGroup.add(leftPost);
    goalGroup.add(rightPost);
    goalGroup.add(topBar);

    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_WIDTH, height), netMat);
    backNet.position.set(0, height/2, isPlayerSide ? depth : -depth);
    
    const sideNetGeo = new THREE.PlaneGeometry(depth, height);
    const leftNet = new THREE.Mesh(sideNetGeo, netMat);
    leftNet.rotation.y = Math.PI / 2;
    leftNet.position.set(-GOAL_WIDTH/2, height/2, isPlayerSide ? depth/2 : -depth/2);
    
    const rightNet = new THREE.Mesh(sideNetGeo, netMat);
    rightNet.rotation.y = Math.PI / 2;
    rightNet.position.set(GOAL_WIDTH/2, height/2, isPlayerSide ? depth/2 : -depth/2);

    goalGroup.add(backNet);
    goalGroup.add(leftNet);
    goalGroup.add(rightNet);

    goalGroup.position.set(0, 0, zPos);
    scene.add(goalGroup);
}

function serveBall(toPlayer) {
    ball.position.set(0, 3, toPlayer ? -COURT_LENGTH/2 + 5 : COURT_LENGTH/2 - 5);
    ballVelocity.set(
        (Math.random() - 0.5) * 0.2, 
        0.15, 
        toPlayer ? currentDifficulty.ballSpeed : -currentDifficulty.ballSpeed
    );
    isPointActive = true; 
}

function checkHit() {
    if (!isPointActive) return;

    const zDistance = ball.position.z;
    const xDistance = Math.abs(ball.position.x - playerRacket.position.x);

    if (zDistance > 8 && zDistance < 20 && xDistance < 7 && ball.position.y < 5) {
        showStatus("ŞUT!");
        
        playerRacket.rotation.x = -Math.PI / 3;
        playerRacket.position.z = 14;
        
        setTimeout(() => { 
            playerRacket.rotation.x = 0; 
            playerRacket.position.z = 16;
        }, 200);

        let hitAngle = (ball.position.x - playerRacket.position.x) * 0.15;

        ballVelocity.z = -currentDifficulty.ballSpeed * 1.6; 
        ballVelocity.y = 0.2; 
        ballVelocity.x = hitAngle + (Math.random() - 0.5) * 0.2; 
    }
}

function animate() {
    if (!gameActive) return;
    requestAnimationFrame(animate);

    if (isPointActive) {
        playerRacket.position.x += (targetPlayerX - playerRacket.position.x) * 0.15;
    }

    ballVelocity.y += GRAVITY; 
    ball.position.add(ballVelocity);

    if (ball.position.y <= BALL_RADIUS) {
        ball.position.y = BALL_RADIUS;
        ballVelocity.y *= -0.6; 
    }

    if (ball.position.x > COURT_WIDTH/2 - BALL_RADIUS) {
        ball.position.x = COURT_WIDTH/2 - BALL_RADIUS;
        ballVelocity.x *= -0.9;
    } else if (ball.position.x < -COURT_WIDTH/2 + BALL_RADIUS) {
        ball.position.x = -COURT_WIDTH/2 + BALL_RADIUS;
        ballVelocity.x *= -0.9;
    }

    if (Math.abs(ball.position.x) > GOAL_WIDTH/2) {
        if (ball.position.z > COURT_LENGTH/2 - BALL_RADIUS) {
            ball.position.z = COURT_LENGTH/2 - BALL_RADIUS;
            ballVelocity.z *= -0.9;
        } else if (ball.position.z < -COURT_LENGTH/2 + BALL_RADIUS) {
            ball.position.z = -COURT_LENGTH/2 + BALL_RADIUS;
            ballVelocity.z *= -0.9;
        }
    }

    if (ballVelocity.z < 0 && isPointActive) { 
        aiPlayer.position.x += (ball.position.x - aiPlayer.position.x) * currentDifficulty.aiSpeed;
        
        if(ball.position.z < -COURT_LENGTH/2 + 6 && ball.position.z > -COURT_LENGTH/2) {
             aiPlayer.rotation.x = Math.PI / 3;
             setTimeout(() => { aiPlayer.rotation.x = 0; }, 200);
        }
    }

    if (ball.position.z < -COURT_LENGTH/2 + 3 && ballVelocity.z < 0 && Math.abs(ball.position.x) < GOAL_WIDTH/2) {
        if (Math.abs(ball.position.x - aiPlayer.position.x) < currentDifficulty.aiReach && ball.position.y < 3) {
            ballVelocity.z = currentDifficulty.ballSpeed * 1.3; 
            ballVelocity.y = 0.2; 
            ballVelocity.x = (Math.random() - 0.5) * 0.4;
        } 
    }

    if (isPointActive) {
        if (ball.position.z < -COURT_LENGTH/2 + 1 && ballVelocity.z < 0 && Math.abs(ball.position.x) < GOAL_WIDTH/2) {
            isPointActive = false; 
            playerScore++;
            updateScore();
            showStatus("GOOOOL!", 2000);
            ballVelocity.set(0,0,0); 
            setTimeout(() => serveBall(false), 1500);
        }

        if (ball.position.z > COURT_LENGTH/2 - 1 && ballVelocity.z > 0 && Math.abs(ball.position.x) < GOAL_WIDTH/2) {
            isPointActive = false; 
            aiScore++;
            updateScore();
            showStatus("RAKİP GOL ATTI!", 2000);
            ballVelocity.set(0,0,0);
            setTimeout(() => serveBall(true), 1500);
        }
    }

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    if(camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
});