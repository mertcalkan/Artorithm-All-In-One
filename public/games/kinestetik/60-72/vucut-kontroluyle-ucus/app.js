import * as THREE from 'three';

// --- HTML ELEMENTLERİ ---
const video = document.getElementById('video');
const outputCanvas = document.getElementById('output-canvas');
const outputCtx = outputCanvas.getContext('2d');
const steerValSpan = document.getElementById('steer-val');
const altValSpan = document.getElementById('alt-val');
const pitchValSpan = document.getElementById('pitch-val');
const scoreValSpan = document.getElementById('score-val');
const loadingDiv = document.getElementById('loading');

// --- UÇUŞ VE DÜNYA DURUMU ---
const clock = new THREE.Clock();
let airplane = null;
let propeller = null;

let targetX = 0;       
let currentX = 0;
let currentY = 35; // Araziden kurtulmak için başlangıç yüksekliği artırıldı
let targetBank = 0;    
let currentBank = 0;
let targetPitch = 0;   
let currentPitch = 0;

let score = 0;
const forwardSpeed = 50.0; 
const worldDepth = 400;    

// --- SCENE KURULUMU ---
const canvas = document.getElementById('threejs-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Gökyüzü mavisini biraz daha canlandırdık
scene.fog = new THREE.Fog(0x87CEEB, 80, worldDepth - 50); 

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 800);
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// IŞIKLAR
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7);
scene.add(hemiLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
dirLight.position.set(100, 150, 50);
dirLight.castShadow = true;
dirLight.shadow.camera.top = 150;
dirLight.shadow.camera.bottom = -150;
dirLight.shadow.camera.left = -150;
dirLight.shadow.camera.right = 150;
scene.add(dirLight);

// --- 1. UÇAK OLUŞTURMA ---
function createAirplane() {
    airplane = new THREE.Group();
    airplane.rotation.order = "YXZ"; 
    
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.3, metalness: 0.6 }); 
    bodyMat.onBeforeCompile = (shader) => {
        shader.uniforms.time = { value: 0 };
        shader.fragmentShader = `uniform float time;\n` + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
            `#include <color_fragment>`,
            `#include <color_fragment>
             float sweep = sin(vViewPosition.z * 10.0 + time * 20.0) * 0.1;
             diffuseColor.rgb += vec3(sweep);
            `
        );
        bodyMat.userData.shader = shader; 
    };

    const accentMat = new THREE.MeshStandardMaterial({ color: 0x990000, roughness: 0.4, metalness: 0.3 }); 
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 }); 
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x111111, transmission: 0.9, opacity: 1, transparent: true, roughness: 0.05, clearcoat: 1.0 });

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.3, 6, 24), bodyMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.castShadow = true;
    airplane.add(fuselage);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 1.8), glassMat);
    cockpit.position.set(0, 0.7, 0.5);
    airplane.add(cockpit);

    const mainWing = new THREE.Mesh(new THREE.BoxGeometry(12, 0.15, 1.8), accentMat);
    mainWing.position.set(0, 0, 0.5);
    mainWing.castShadow = true;
    airplane.add(mainWing);

    const tailWing = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 1.2), accentMat);
    tailWing.position.set(0, 0.2, -2.5);
    airplane.add(tailWing);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 1.2), accentMat);
    tailFin.position.set(0, 0.9, -2.5);
    airplane.add(tailFin);

    propeller = new THREE.Group();
    const propHub = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 16), accentMat);
    propHub.rotation.x = Math.PI / 2;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(4, 0.05, 0.2), darkMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 4), darkMat);
    propeller.add(propHub); propeller.add(blade1); propeller.add(blade2);
    propeller.position.set(0, 0, 3.1); 
    airplane.add(propeller);

    airplane.position.set(0, currentY, 0);
    scene.add(airplane);
}
createAirplane();

// --- 2. ÇEVRE: MINECRAFT ARAZİSİ, VOXEL AĞAÇLAR VE GERÇEKÇİ BULUTLAR ---
const blockSize = 8;
const gridCols = 40; 
const gridRows = 50; 
const waterLevel = -8;

const terrainData = [];
let terrainMesh, trunkMesh, leavesMesh;
const maxTrees = 200;

const clouds = [];
const cloudGroup = new THREE.Group();
scene.add(cloudGroup);

const gems = [];
const gemCount = 15;

const dummy = new THREE.Object3D();
const tColor = new THREE.Color();

function getNoiseHeight(x, z) {
    // Tepe ve çukurları oluşturan sinüs dalgaları
    let y = Math.sin(x * 0.02) * Math.cos(z * 0.02) * 25; 
    y += Math.sin(x * 0.05 + z * 0.04) * 10; 
    
    // Voxel (Minecraft) basamak efekti
    y = Math.floor(y / blockSize) * blockSize; 
    
    // Deniz seviyesi sınırı
    if (y <= waterLevel) y = waterLevel; 
    return y;
}

function createEnvironment() {
    // A. VOXEL ARAZİ (Yer)
    const blockGeo = new THREE.BoxGeometry(blockSize, blockSize, blockSize);
    const blockMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.1 });
    terrainMesh = new THREE.InstancedMesh(blockGeo, blockMat, gridCols * gridRows);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // B. VOXEL AĞAÇLAR
    const trunkGeo = new THREE.BoxGeometry(blockSize * 0.4, blockSize * 2, blockSize * 0.4);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5C4033, roughness: 1.0 });
    trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
    trunkMesh.castShadow = true;
    scene.add(trunkMesh);

    const leavesGeo = new THREE.BoxGeometry(blockSize * 1.5, blockSize * 1.5, blockSize * 1.5);
    const leavesMat = new THREE.MeshStandardMaterial({ color: 0x228B22, roughness: 0.9, flatShading: true });
    leavesMesh = new THREE.InstancedMesh(leavesGeo, leavesMat, maxTrees);
    leavesMesh.castShadow = true;
    scene.add(leavesMesh);

    // Arazi verisini doldur
    for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
            let x = (c - gridCols / 2) * blockSize;
            let z = -r * blockSize;
            let y = getNoiseHeight(x, z);
            terrainData.push({ 
                x: x, y: y, z: z, 
                fixedX: x, fixedZ: z, 
                hasTree: (y >= 5 && Math.random() < 0.04) // Sadece yüksek çimenliklerde ağaç
            });
        }
    }

    // C. GERÇEKÇİ BULUTLAR
    const cloudGeo = new THREE.SphereGeometry(1, 16, 16);
    const cloudMat = new THREE.MeshPhysicalMaterial({ 
        color: 0xffffff, 
        roughness: 1.0, 
        transmission: 0.2, 
        opacity: 0.9, 
        transparent: true 
    });

    for (let i = 0; i < 15; i++) {
        const cloud = new THREE.Group();
        const clumps = 4 + Math.floor(Math.random() * 5); // Bulut başına küme sayısı
        for (let j = 0; j < clumps; j++) {
            const puff = new THREE.Mesh(cloudGeo, cloudMat);
            puff.position.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 8);
            puff.scale.setScalar(3 + Math.random() * 4);
            cloud.add(puff);
        }
        cloud.position.set((Math.random() - 0.5) * 300, 50 + Math.random() * 40, -Math.random() * worldDepth);
        cloudGroup.add(cloud);
        clouds.push(cloud);
    }

    // D. ELMASLAR
    const gemGeo = new THREE.OctahedronGeometry(1.5, 0);
    const gemMat = new THREE.MeshPhysicalMaterial({ color: 0x00FFFF, metalness: 0.8, roughness: 0.1, transmission: 0.2, emissive: 0x008888 });
    
    for (let i = 0; i < gemCount; i++) {
        const gem = new THREE.Mesh(gemGeo, gemMat);
        gem.castShadow = true;
        resetGem(gem, true); 
        gems.push({ mesh: gem, baseHeight: gem.position.y, offset: Math.random() * Math.PI });
        scene.add(gem);
    }
}
createEnvironment();

function resetGem(gemMesh, initial = false) {
    gemMesh.position.x = (Math.random() - 0.5) * 30;
    gemMesh.position.y = 20 + Math.random() * 30; // Arazi yüksek olduğu için elmaslar yukarı taşındı
    gemMesh.position.z = initial ? -Math.random() * worldDepth : -worldDepth;
}

// --- 3. MEDIAPIPE POSE ---
const pose = new window.Pose({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}` });
pose.setOptions({ modelComplexity: 1, smoothLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });

pose.onResults((results) => {
    outputCanvas.width = results.image.width; 
    outputCanvas.height = results.image.height;
    outputCtx.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
    outputCtx.drawImage(results.image, 0, 0, outputCanvas.width, outputCanvas.height);

    if (results.poseLandmarks) {
        loadingDiv.style.display = 'none';
        const lms = results.poseLandmarks;
        
        // 1. DÖNÜŞ (Sağ/Sol Kanat Eğimi)
        const dx = lms[11].x - lms[12].x; 
        const dy = lms[11].y - lms[12].y; 
        let tiltAngle = Math.atan2(dy, dx) * (180 / Math.PI); 

        const deadzone = 8;
        if (Math.abs(tiltAngle) > deadzone) {
            // DEĞİŞİKLİK BURADA: Yönü ve metni tersine çevirmek için işaretler değiştirildi.
            targetBank = -Math.sign(tiltAngle) * Math.min((Math.abs(tiltAngle) - deadzone) / 35, 1.0);
            targetX = targetBank * 30; 
            steerValSpan.textContent = tiltAngle > 0 ? "SOLA" : "SAĞA";
        } else {
            targetBank = 0;
            targetX = 0;
            steerValSpan.textContent = "DÜZ";
        }

        // 2. TIRMANIŞ / DALIŞ 
        const nose = lms[0];
        const earsY = (lms[7].y + lms[8].y) / 2;
        const diffY = nose.y - earsY; 
        
        const pitchDeadzone = 0.015;
        if (Math.abs(diffY) > pitchDeadzone) {
            targetPitch = -Math.sign(diffY) * Math.min((Math.abs(diffY) - pitchDeadzone) * 4.0, 1.0); 
            pitchValSpan.textContent = (targetPitch > 0 ? "YUKARI: " : "AŞAĞI: ") + Math.abs(targetPitch).toFixed(2);
        } else {
            targetPitch = 0;
            pitchValSpan.textContent = "DÜZ";
        }

        window.drawConnectors(outputCtx, lms, window.POSE_CONNECTIONS, {color: '#ffffff', lineWidth: 2});
        window.drawLandmarks(outputCtx, [lms[11], lms[12]], {color: '#00FF00', lineWidth: 2, radius: 5});
        window.drawLandmarks(outputCtx, [lms[0], lms[7], lms[8]], {color: '#FFD700', lineWidth: 2, radius: 4});
    }
});

// --- 4. OYUN DÖNGÜSÜ ---
function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.1);
    const time = clock.getElapsedTime();

    if (airplane) {
        airplane.children.forEach(child => {
            if (child.material && child.material.userData.shader) {
                child.material.userData.shader.uniforms.time.value = time;
            }
        });

        propeller.rotation.z -= 20 * dt;

        // UÇAK FİZİĞİ 
        currentX += (targetX - currentX) * 0.03; 
        currentPitch += (targetPitch * (Math.PI / 4) - currentPitch) * 0.05; 
        
        const climbRate = Math.sin(currentPitch) * forwardSpeed; 
        currentY += climbRate * dt;
        currentY = Math.max(10, Math.min(100, currentY)); 

        altValSpan.textContent = currentY.toFixed(1);
        currentBank += (targetBank * (Math.PI / 3) - currentBank) * 0.05;

        airplane.position.x = currentX;
        airplane.position.y = currentY;
        airplane.rotation.z = -currentBank; 
        airplane.rotation.y = -currentBank * 0.4; 
        airplane.rotation.x = currentPitch; 

        // VOXEL ARAZİ VE AĞAÇ AKIŞI
        const moveDist = forwardSpeed * dt;
        let blockIndex = 0;
        let treeIndex = 0;

        for (let i = 0; i < terrainData.length; i++) {
            let t = terrainData[i];
            t.z += moveDist;
            
            // Kamera arkasında kalan blokları öne taşı
            if (t.z > 30) {
                t.z -= worldDepth;
                t.fixedZ -= worldDepth; 
                t.y = getNoiseHeight(t.fixedX, t.fixedZ); // Yeni yüksekliği hesapla
                t.hasTree = (t.y >= 5 && Math.random() < 0.04); // Ağaç çıkma ihtimali
            }
            
            // Arazi Bloğu
            dummy.position.set(t.x, t.y, t.z);
            dummy.updateMatrix();
            terrainMesh.setMatrixAt(blockIndex, dummy.matrix);
            
            // Renk Ataması
            if (t.y <= waterLevel) tColor.setHex(0x1E90FF); // Deniz
            else if (t.y <= waterLevel + blockSize) tColor.setHex(0xF4A460); // Kum
            else tColor.setHex(0x228B22); // Çimen
            terrainMesh.setColorAt(blockIndex, tColor);
            
            // Ağaçları yerleştir
            if (t.hasTree && treeIndex < maxTrees) {
                // Gövde
                dummy.position.set(t.x, t.y + blockSize, t.z);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                trunkMesh.setMatrixAt(treeIndex, dummy.matrix);
                
                // Yaprak
                dummy.position.set(t.x, t.y + blockSize * 2, t.z);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                leavesMesh.setMatrixAt(treeIndex, dummy.matrix);
                treeIndex++;
            }
            blockIndex++;
        }
        
        // Kullanılmayan ağaçları gizle
        for (let i = treeIndex; i < maxTrees; i++) {
            dummy.position.set(0, -1000, 0);
            dummy.updateMatrix();
            trunkMesh.setMatrixAt(i, dummy.matrix);
            leavesMesh.setMatrixAt(i, dummy.matrix);
        }

        terrainMesh.instanceMatrix.needsUpdate = true;
        terrainMesh.instanceColor.needsUpdate = true;
        trunkMesh.instanceMatrix.needsUpdate = true;
        leavesMesh.instanceMatrix.needsUpdate = true;

        // BULUTLARIN HAREKETİ
        for (let i = 0; i < clouds.length; i++) {
            clouds[i].position.z += moveDist * 0.4;
            if (clouds[i].position.z > 50) {
                clouds[i].position.z -= worldDepth;
                clouds[i].position.x = (Math.random() - 0.5) * 300;
            }
        }

        // ELMASLAR
        for (let i = 0; i < gems.length; i++) {
            const gemObj = gems[i];
            const mesh = gemObj.mesh;
            
            mesh.position.z += moveDist;
            mesh.rotation.y += 2 * dt; 
            mesh.position.y = gemObj.baseHeight + Math.sin(time * 3 + gemObj.offset) * 1.5; 

            if (airplane.position.distanceTo(mesh.position) < 4.5) {
                score += 10;
                scoreValSpan.textContent = score;
                resetGem(mesh); 
                gemObj.baseHeight = mesh.position.y;
            } else if (mesh.position.z > 30) {
                resetGem(mesh);
                gemObj.baseHeight = mesh.position.y;
            }
        }

        // KAMERA TAKİBİ
        const idealCamPos = new THREE.Vector3(
            currentX * 0.5,
            currentY + 8,
            airplane.position.z + 25
        );
        camera.position.lerp(idealCamPos, 0.08);
        camera.lookAt(currentX * 0.2, currentY, airplane.position.z - 20);
    }

    renderer.render(scene, camera);
}

// --- KAMERA BAŞLATMA ---
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        video.onloadedmetadata = () => { 
            video.play(); 
            predictLoop();
        };
    } catch(err) {
        console.error("Kamera açılamadı:", err);
    }
}

async function predictLoop() {
    if (video.readyState >= 2 && !video.paused) {
        await pose.send({ image: video });
    }
    requestAnimationFrame(predictLoop);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

startCamera();
animate();