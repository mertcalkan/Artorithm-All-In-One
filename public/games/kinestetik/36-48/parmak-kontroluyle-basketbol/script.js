// --- Basic Setup ---
const scene = new THREE.Scene();

// Gökyüzü Rengi ve Derinlik (Sis) Efekti
const skyColor = 0x8ae5ff;
scene.background = new THREE.Color(skyColor); 
scene.fog = new THREE.FogExp2(skyColor, 0.015);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#game-canvas'), antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const world = new CANNON.World();
world.gravity.set(0, -9.82, 0);

// Shader Animasyonu İçin Zaman Değişkeni
const customUniforms = {
    uTime: { value: 0.0 }
};

// --- Game State ---
let ball, ballBody;
let hoop, backboard, ground, netMesh;
let aimingEnabled = true;
let shotInProgress = false;
let waitingForGroundHit = false;
let originalCameraPosition = new THREE.Vector3(0, 5, 12);
let failsafeResetTimeout = null;

const ZONES = {
    GOOD: [0.40, 0.55],
    PERFECT: [0.55, 0.60],
    BACKBOARD: [0.60, 0.70]
};

let originalNetPositions;
let netAnimation = { active: false, time: 0, duration: 0.5 };

// --- UI Elements ---
const powerBar = document.getElementById('power-bar');
const message = document.getElementById('message');
const videoElement = document.getElementById('video-feed');

// --- Lighting (Güneş Işığı ve Ortam eklendi) ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

// Güneş Işığı (Açık hava hissiyatı için)
const sunLight = new THREE.DirectionalLight(0xffffff, 0.7);
sunLight.position.set(20, 40, 20);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.left = -30;
sunLight.shadow.camera.right = 30;
sunLight.shadow.camera.top = 30;
sunLight.shadow.camera.bottom = -30;
scene.add(sunLight);

function createSpotlight(x, z) {
    const spotlight = new THREE.SpotLight(0xffffff, 0.5, 100, Math.PI / 4, 0.5);
    spotlight.position.set(x, 30, z);
    spotlight.target.position.set(0, 0, -5);
    spotlight.castShadow = true;
    scene.add(spotlight);
    scene.add(spotlight.target);
}
createSpotlight(-15, 10);
createSpotlight(15, 10);

// --- Environment Textures & Materials ---
function createCourtTexture() {
    const canvas = document.createElement('canvas');
    const aspectRatio = 1.8; 
    canvas.width = 1024;
    canvas.height = canvas.width * aspectRatio;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#cf8f5d'; // Biraz daha açık bir saha rengi
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';

    const keyWidth = canvas.width * 0.4;
    const keyHeight = canvas.height * 0.3;
    ctx.strokeRect((canvas.width - keyWidth) / 2, 0, keyWidth, keyHeight);
    
    ctx.beginPath();
    ctx.arc(canvas.width / 2, keyHeight, keyWidth / 2, 0, Math.PI, false);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height * 0.08, canvas.width * 0.7, 0.10 * Math.PI, 0.90 * Math.PI, false);
    ctx.stroke();

    return new THREE.CanvasTexture(canvas);
}

function createBackboardTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 341; 
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
    
    const targetW = 160;
    const targetH = 120;
    const targetX = (canvas.width - targetW) / 2;
    const targetY = canvas.height - targetH - 30; 
    
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 10;
    ctx.strokeRect(targetX, targetY, targetW, targetH);
    
    return new THREE.CanvasTexture(canvas);
}

// Algoritmik Tel (Chain-link Fence) Dokusu
function createFenceTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128; 
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 128, 128);
    
    ctx.strokeStyle = '#dddddd';
    ctx.lineWidth = 4;
    ctx.beginPath();
    // Baklava dilimi deseni çizimi
    ctx.moveTo(0, 64); ctx.lineTo(64, 128); ctx.lineTo(128, 64); ctx.lineTo(64, 0); ctx.closePath();
    ctx.stroke();
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

const HOOP_CENTER = new CANNON.Vec3(0, 10, -8.5);
const RIM_VISUAL_RADIUS = 1.5;        
const RIM_PHYS_RADIUS = 1.25;        
const RIM_THICKNESS = 0.12;          
const HOOP_TOP_Y = 10.4;             
const HOOP_BOTTOM_Y = 8.6;           
const SCORE_DOWNWARD_VEL = -1.0;     
const UNSTUCK_VEL_THRESHOLD = 0.45;  
const UNSTUCK_IMPULSE_SCALE = 0.6;   

let hasPassedTopSensor = false; 
let hasScoredThisShot = false;  

const ballMaterial = new CANNON.Material('ball');
const rimMaterial = new CANNON.Material('rim');
const contactMaterial = new CANNON.ContactMaterial(ballMaterial, rimMaterial, {
    friction: 0.2,
    restitution: 0.55 
});
world.addContactMaterial(contactMaterial);

// --- Scene Objects & Physics ---
function createEnvironment() {
    // 1. Zemin (Saha)
    const courtWidth = 30;
    const courtLength = 54;
    const groundGeo = new THREE.PlaneGeometry(courtWidth, courtLength);
    const groundMat = new THREE.MeshStandardMaterial({ map: createCourtTexture(), roughness: 0.8 });
    
    groundMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = customUniforms.uTime;
        shader.fragmentShader = `
            uniform float uTime;
            ` + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>
             varying vec2 vMyUv;`
        );
        shader.vertexShader = shader.vertexShader.replace(
            '#include <common>',
            `#include <common>
             varying vec2 vMyUv;`
        );
        shader.vertexShader = shader.vertexShader.replace(
            '#include <uv_vertex>',
            `#include <uv_vertex>
             vMyUv = uv;`
        );
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <output_fragment>',
            `#include <output_fragment>
             float dist = distance(vMyUv, vec2(0.5));
             float vignette = smoothstep(0.8, 0.2, dist);
             float wave = sin(dist * 20.0 - uTime * 3.0) * 0.05;
             gl_FragColor.rgb += vec3(wave * 0.8, wave, wave * 1.5); 
             gl_FragColor.rgb *= vignette;
            `
        );
    };

    ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const groundBody = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    world.addBody(groundBody);

    // 2. Çim Alan (Bahçe Zemini)
    const grassGeo = new THREE.PlaneGeometry(200, 200);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4a7c36, roughness: 1.0 });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.05; 
    grass.receiveShadow = true;
    scene.add(grass);

    // 3. Teller (Fences)
    const fenceHeight = 15;
    const baseFenceTex = createFenceTexture();
    
    const sideFenceTex = baseFenceTex.clone();
    sideFenceTex.repeat.set(courtLength / 2, fenceHeight / 2);
    const backFenceTex = baseFenceTex.clone();
    backFenceTex.repeat.set(courtWidth / 2, fenceHeight / 2);

    const sideFenceMat = new THREE.MeshStandardMaterial({ 
        map: sideFenceTex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5
    });
    const backFenceMat = new THREE.MeshStandardMaterial({ 
        map: backFenceTex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5
    });

    const backFence = new THREE.Mesh(new THREE.PlaneGeometry(courtWidth, fenceHeight), backFenceMat);
    backFence.position.set(0, fenceHeight / 2, -courtLength / 2);
    scene.add(backFence);

    const leftFence = new THREE.Mesh(new THREE.PlaneGeometry(courtLength, fenceHeight), sideFenceMat);
    leftFence.position.set(-courtWidth / 2, fenceHeight / 2, 0);
    leftFence.rotation.y = Math.PI / 2;
    scene.add(leftFence);

    const rightFence = new THREE.Mesh(new THREE.PlaneGeometry(courtLength, fenceHeight), sideFenceMat);
    rightFence.position.set(courtWidth / 2, fenceHeight / 2, 0);
    rightFence.rotation.y = -Math.PI / 2;
    scene.add(rightFence);

    // 4. Ağaçlar (Procedural)
    const trunkGeo = new THREE.CylinderGeometry(0.5, 0.7, 4, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const leavesGeo = new THREE.IcosahedronGeometry(3.5, 1);
    const leavesMat = new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.8 });

    function placeTree(x, z) {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 2;
        trunk.castShadow = true;
        
        const leaves = new THREE.Mesh(leavesGeo, leavesMat);
        leaves.position.y = 5;
        leaves.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        leaves.castShadow = true;
        
        tree.add(trunk);
        tree.add(leaves);
        
        // Rastgele ufak konum/boyut sapmaları ile doğallık
        tree.position.set(x + (Math.random() - 0.5) * 2, 0, z + (Math.random() - 0.5) * 2);
        
        // Ağaçların boyutları küçültüldü
        const scale = 0.5 + Math.random() * 0.4; // Önceden: 0.8 + Math.random() * 0.5
        tree.scale.set(scale, scale, scale);
        
        scene.add(tree);
    }

    // Ağaç sayısı azaltıldı (döngü adımı büyütüldü) ve sahaya uzaklaştırıldı (x ve z değerleri artırıldı)
    // Sol ve sağ kenarlara ağaçlar
    for(let i = -25; i <= 20; i += 12) {
        placeTree(-25, i); // x: -18'den -25'e alındı (daha uzak)
        placeTree(25, i);  // x: 18'den 25'e alındı (daha uzak)
    }
    // Arka kenara ağaçlar
    for(let i = -20; i <= 20; i += 12) {
        placeTree(i, -35); // z: -30'dan -35'e alındı (daha uzak)
    }

    // 5. Panya ve Direk
    const backboardGeo = new THREE.BoxGeometry(6, 4, 0.2);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const frontMat = new THREE.MeshStandardMaterial({ map: createBackboardTexture(), roughness: 0.4 });
    const backboardMaterials = [
        sideMat, sideMat, 
        sideMat, sideMat, 
        frontMat, sideMat 
    ];
    
    backboard = new THREE.Mesh(backboardGeo, backboardMaterials);
    backboard.position.set(0, 12.2, -10);
    backboard.castShadow = true;
    scene.add(backboard);

    const poleGeo = new THREE.CylinderGeometry(0.2, 0.2, 10, 16);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(0, 5, -10.2);
    pole.castShadow = true;
    scene.add(pole);

    const backboardBody = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(3, 2, 0.1)), position: new CANNON.Vec3(0, 12.2, -10) });
    world.addBody(backboardBody);

    // 6. Çember ve File
    const hoopGeo = new THREE.TorusGeometry(RIM_VISUAL_RADIUS, 0.2, 16, 100);
    const hoopMat = new THREE.MeshStandardMaterial({ color: 0xff4500 });
    hoop = new THREE.Mesh(hoopGeo, hoopMat);
    hoop.position.set(HOOP_CENTER.x, HOOP_CENTER.y, HOOP_CENTER.z);
    hoop.rotation.x = Math.PI / 2;
    hoop.castShadow = true;
    scene.add(hoop);

    const netGeo = new THREE.CylinderGeometry(RIM_VISUAL_RADIUS, RIM_VISUAL_RADIUS - 0.3, 2, 16, 5, true);
    const netMat = new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
    netMesh = new THREE.Mesh(netGeo, netMat);
    netMesh.position.set(HOOP_CENTER.x, HOOP_CENTER.y - 1, HOOP_CENTER.z); 
    scene.add(netMesh);
    originalNetPositions = new Float32Array(netMesh.geometry.attributes.position.array);

    const rimParts = 12;
    for (let i = 0; i < rimParts; i++) {
        const angle = (i / rimParts) * Math.PI * 2;
        const x = Math.cos(angle) * RIM_PHYS_RADIUS + HOOP_CENTER.x;
        const z = Math.sin(angle) * RIM_PHYS_RADIUS + HOOP_CENTER.z;
        const cylShape = new CANNON.Cylinder(RIM_THICKNESS, RIM_THICKNESS, 0.18, 8);
        const rimPart = new CANNON.Body({ mass: 0, shape: cylShape, position: new CANNON.Vec3(x, HOOP_CENTER.y, z) });

        const q = new CANNON.Quaternion();
        q.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), Math.PI / 2);
        rimPart.quaternion.copy(q);

        rimPart.material = rimMaterial;
        rimPart.collisionResponse = true;
        world.addBody(rimPart);
    }
}

function createBasketballTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const context = canvas.getContext('2d');
    context.fillStyle = '#f97316';
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = '#000000'; context.lineWidth = 4;
    context.beginPath(); context.moveTo(128, 0); context.lineTo(128, 256); context.stroke();
    context.beginPath(); context.moveTo(0, 128); context.lineTo(256, 128); context.stroke();
    context.beginPath(); context.arc(128, 128, 90, Math.PI * 0.2, Math.PI * 0.8); context.stroke();
    context.beginPath(); context.arc(128, 128, 90, Math.PI * 1.2, Math.PI * 1.8); context.stroke();
    return new THREE.CanvasTexture(canvas);
}

function createBall() {
    const ballGeo = new THREE.SphereGeometry(0.8, 32, 32);
    const ballMat = new THREE.MeshStandardMaterial({ map: createBasketballTexture(), roughness: 0.5, metalness: 0.2 });
    
    ballMat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
            '#include <common>',
            `#include <common>
             varying vec3 vWorldPosCustom;`
        );
        shader.vertexShader = shader.vertexShader.replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>
             vWorldPosCustom = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>
             varying vec3 vWorldPosCustom;`
        );
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <output_fragment>',
            `#include <output_fragment>
             vec3 viewDirection = normalize(cameraPosition - vWorldPosCustom);
             float rimIntensity = 1.0 - max(dot(viewDirection, normal), 0.0);
             rimIntensity = smoothstep(0.6, 1.0, rimIntensity);
             vec3 rimColor = vec3(1.0, 0.6, 0.2); 
             gl_FragColor = vec4(gl_FragColor.rgb + rimColor * rimIntensity * 0.5, gl_FragColor.a);
            `
        );
    };

    ball = new THREE.Mesh(ballGeo, ballMat);
    ball.castShadow = true;
    scene.add(ball);

    const ballShape = new CANNON.Sphere(0.8);
    ballBody = new CANNON.Body({ mass: 1, shape: ballShape });
    ballBody.material = ballMaterial; 
    world.addBody(ballBody);

    resetBall();
}

function resetBall() {
    ballBody.velocity.set(0, 0, 0);
    ballBody.angularVelocity.set(0, 0, 0);
    ballBody.position.set(0, 4, 8);
    ball.position.copy(ballBody.position);
    ball.quaternion.copy(ballBody.quaternion);
}

// --- Camera & Game Logic ---
camera.position.copy(originalCameraPosition);
camera.lookAt(0, 8, 0);

function shoot(power) {
    if (!aimingEnabled) return;

    aimingEnabled = false;
    shotInProgress = true;
    
    let forceMagnitude;
    let launchAngle;

    if (power >= ZONES.GOOD[0] && power < ZONES.GOOD[1]) {
        forceMagnitude = 35.5; launchAngle = Math.PI / 4.3;
    } else if (power >= ZONES.PERFECT[0] && power < ZONES.PERFECT[1]) {
        forceMagnitude = 36.5; launchAngle = Math.PI / 4.2;
    } else if (power >= ZONES.BACKBOARD[0] && power < ZONES.BACKBOARD[1]) {
        forceMagnitude = 39; launchAngle = Math.PI / 4.0;
    } else {
        if (power < ZONES.GOOD[0]) {
            forceMagnitude = 15 + (power * 35); 
        } else {
            forceMagnitude = 45;
        }
        launchAngle = Math.PI / 4.2;
    }

    ballBody.velocity.set( 0, forceMagnitude * Math.sin(launchAngle), -forceMagnitude * Math.cos(launchAngle) );
    ballBody.angularVelocity.set(Math.random() * 1.5, 0, 0);

    const startPos = camera.position.clone();
    const endPos = ball.position.clone().add(new THREE.Vector3(0, 1, 2));
    let t = 0; const duration = 0.3;
    function animateCam() {
        if (t > 1) return;
        t += 1 / (duration * 60);
        camera.position.lerpVectors(startPos, endPos, t);
        requestAnimationFrame(animateCam);
    }
    animateCam();

    waitingForGroundHit = true; 
    failsafeResetTimeout = setTimeout(() => {
        if(shotInProgress) resetShot();
    }, 7000); 
}

function resetShot() {
    if (!shotInProgress) return;
    shotInProgress = false;
    waitingForGroundHit = false;
    hasPassedTopSensor = false; 
    if (failsafeResetTimeout) {
        clearTimeout(failsafeResetTimeout);
        failsafeResetTimeout = null;
    }
    
    const startPos = camera.position.clone();
    let t = 0; const duration = 0.5;
    function animateCamBack() {
        if (t >= 1) {
            aimingEnabled = true;
            resetBall();
            return;
        }
        t += 1 / (duration * 60);
        camera.position.lerpVectors(startPos, originalCameraPosition, Math.min(t, 1));
        requestAnimationFrame(animateCamBack);
    }
    animateCamBack();
}

function showScoreMessage() {
    if (!shotInProgress) return;
    message.style.display = 'block';
    
    if (failsafeResetTimeout) {
        clearTimeout(failsafeResetTimeout);
        failsafeResetTimeout = null;
    }

    netAnimation.active = true;
    netAnimation.time = 0;

    setTimeout(() => {
        message.style.display = 'none';
    }, 1500); 
}

// --- Hand Tracking ---
const hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
hands.onResults(onResults);

const cameraUtil = new Camera(videoElement, {
    onFrame: async () => { await hands.send({ image: videoElement }); },
    width: 640, height: 480
});

let currentPower = 0;

function onResults(results) {
    if (!aimingEnabled) return;
    let leftHand = null, rightHand = null;
    if (results.multiHandedness) {
        for (let i = 0; i < results.multiHandedness.length; i++) {
            if (results.multiHandedness[i].label === 'Left') leftHand = results.multiHandLandmarks[i];
            else if (results.multiHandedness[i].label === 'Right') rightHand = results.multiHandLandmarks[i];
        }
    }

    if (leftHand) {
        const thumbTip = leftHand[4], indexTip = leftHand[8];
        const spreadDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y, thumbTip.z - indexTip.z);
        const maxDist = 0.25;
        currentPower = Math.min(spreadDist / maxDist, 1);
        powerBar.style.width = `${currentPower * 100}%`;
    }

    if (rightHand) {
        const thumbTip = rightHand[4];
        const indexTip = rightHand[8];
        const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y, thumbTip.z - indexTip.z);
        
        if (pinchDist < 0.06) {
            shoot(currentPower);
        }
    }
}

const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    const deltaTime = clock.getDelta();
    
    customUniforms.uTime.value += deltaTime;

    world.step(1 / 60, deltaTime, 3);

    if (ball && ballBody) {
        ball.position.copy(ballBody.position);
        ball.quaternion.copy(ballBody.quaternion);
    }

    if (shotInProgress && !hasPassedTopSensor) {
        const dx = ballBody.position.x - HOOP_CENTER.x;
        const dz = ballBody.position.z - HOOP_CENTER.z;
        const horizontalDist = Math.sqrt(dx * dx + dz * dz);

        if (ballBody.position.y > HOOP_TOP_Y && horizontalDist < (RIM_PHYS_RADIUS - 0.08)) {
            hasPassedTopSensor = true;
            hasScoredThisShot = false;
        }
    }

    if (shotInProgress && hasPassedTopSensor && !hasScoredThisShot) {
        const dx = ballBody.position.x - HOOP_CENTER.x;
        const dz = ballBody.position.z - HOOP_CENTER.z;
        const horizontalDist = Math.sqrt(dx * dx + dz * dz);

        if (ballBody.position.y < HOOP_BOTTOM_Y && horizontalDist < (RIM_PHYS_RADIUS - 0.08) && ballBody.velocity.y < SCORE_DOWNWARD_VEL) {
            hasScoredThisShot = true;
            showScoreMessage();
            setTimeout(() => {
                resetShot();
            }, 900); 
        }
    }

    if (ballBody.position.y < HOOP_TOP_Y && ballBody.position.y > HOOP_BOTTOM_Y) {
        const dx = ballBody.position.x - HOOP_CENTER.x;
        const dz = ballBody.position.z - HOOP_CENTER.z;
        const horizontalDist = Math.sqrt(dx * dx + dz * dz);

        if (horizontalDist < (RIM_PHYS_RADIUS + 0.15)) {
            const vel = ballBody.velocity;
            const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
            if (speed < UNSTUCK_VEL_THRESHOLD) {
                const impulse = new CANNON.Vec3(dx * UNSTUCK_IMPULSE_SCALE, 1.0, dz * UNSTUCK_IMPULSE_SCALE);
                ballBody.applyImpulse(impulse, ballBody.position);
            }
        }
    }

    if (shotInProgress && waitingForGroundHit && ballBody.position.y < 1.0) {
        resetShot();
    }

    if (netAnimation.active) {
        netAnimation.time += deltaTime;
        const progress = netAnimation.time / netAnimation.duration;
        const bulgeFactor = Math.sin(progress * Math.PI) * 0.5;
        const positions = netMesh.geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const originalY = originalNetPositions[i * 3 + 1];
            if (originalY < 0.1) {
                const originalX = originalNetPositions[i * 3];
                const originalZ = originalNetPositions[i * 3 + 2];
                const scale = 1 + bulgeFactor * (Math.abs(originalY) / 2);
                positions.setX(i, originalX * scale);
                positions.setZ(i, originalZ * scale);
            }
        }
        positions.needsUpdate = true;
        if (progress >= 1) {
            netAnimation.active = false;
            netMesh.geometry.setAttribute('position', new THREE.BufferAttribute(originalNetPositions.slice(), 3));
        }
    }

    if (shotInProgress) {
        camera.lookAt(ball.position);
    } else {
        camera.lookAt(0, 8, -10);
    }
    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Oyun ve Menü Listener'ları ---
document.getElementById('btn-oyna').addEventListener('click', () => {
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('game-container').style.display = 'block';
    cameraUtil.start();
});

const modal = document.getElementById('how-to-play-modal');

document.getElementById('btn-nasil-oynanir').addEventListener('click', () => {
    modal.style.display = 'flex';
});

document.getElementById('close-modal').addEventListener('click', () => {
    modal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
    }
});

createEnvironment();
createBall();
animate();