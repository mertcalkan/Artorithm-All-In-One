// main.js

import * as THREE from 'three';
// Gerekli Three.js eklentileri (örneğin OrbitControls, GLTFLoader)
// import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Oluşturduğumuz özel sınıfları içe aktaralım
import {
    GestureInputManager
} from './GestureInputManager.js';
import {
    PlayerController
} from './PlayerController.js';
import {
    CameraManager
} from './CameraManager.js';
import {
    GameUIManager
} from './GameUIManager.js';

// Mediapipe kütüphanesini içe aktaralım
import {
    HandLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/vision_bundle.js";

// --- GLOBAL DEĞİŞKENLER ---
let scene, camera, renderer, clock;
let playerController, cameraManager, gestureInputManager, gameUIManager;
let handLandmarker;
const video = document.getElementById("webcam");



// --- UYGULAMAYI BAŞLATMA ---
init();

function createCityEnvironment() {
    const environment = new THREE.Group();

    const roadGeometry = new THREE.PlaneGeometry(8, 1000);
    const roadMaterial = new THREE.MeshStandardMaterial({
        color: 0x404040
    });
    const road = new THREE.Mesh(roadGeometry, roadMaterial);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.01;
    environment.add(road);
    const stripGeometry = new THREE.PlaneGeometry(0.4, 1000);
    const stripMaterial = new THREE.MeshStandardMaterial({
        color: 0xFFFF00
    });
    const roadStrip = new THREE.Mesh(stripGeometry, stripMaterial);
    roadStrip.rotation.x = -Math.PI / 2;
    roadStrip.position.y = 0.02;
    environment.add(roadStrip);
    // --- BİTTİ ---
    const buildingCount = 500; // Bina sayısını korkmadan artırabiliriz!
    const buildingGeometry = new THREE.BoxGeometry(1, 1, 1); // Temel birim geometri
    const buildingColors = [0xFFC300, 0xFF5733, 0xC70039, 0x900C3F, 0x581845];
    scene.fog = new THREE.Fog(0x87CEEB, 50, 200);
    const buildingMaterials = buildingColors.map(color => new THREE.MeshStandardMaterial({
        color: color
    }));

    buildingColors.forEach(color => {
        const buildingMaterial = new THREE.MeshStandardMaterial({
            color: color
        });
        const instancedMesh = new THREE.InstancedMesh(buildingGeometry, buildingMaterial, buildingCount / buildingColors.length);

        const matrix = new THREE.Matrix4();
        for (let i = 0; i < buildingCount / buildingColors.length; i++) {
            const height = THREE.MathUtils.randFloat(5, 40);
            const width = THREE.MathUtils.randFloat(4, 10);
            const depth = THREE.MathUtils.randFloat(4, 10);

            const position = new THREE.Vector3(
                (Math.random() < 0.5 ? -1 : 1) * THREE.MathUtils.randFloat(8, 40),
                height / 2,
                THREE.MathUtils.randFloat(-480, 480)
            );
            const scale = new THREE.Vector3(width, height, depth);

            // Her bir binanın pozisyonunu ve ölçeğini bir matrise işliyoruz
            matrix.compose(position, new THREE.Quaternion(), scale);
            instancedMesh.setMatrixAt(i, matrix);
        }
        environment.add(instancedMesh);
    });

    return environment;
}

function createHeroCharacter() {
    const hero = new THREE.Group();

    // Gövde (Mavi)
    const torsoGeometry = new THREE.CapsuleGeometry(0.4, 1.0, 4, 8);
    const torsoMaterial = new THREE.MeshStandardMaterial({
        color: 0x0055ff
    });
    const torso = new THREE.Mesh(torsoGeometry, torsoMaterial);
    torso.position.y = 1.4; // Gövdenin merkezini ayarla
    hero.add(torso);

    // Kafa
    const headGeometry = new THREE.SphereGeometry(0.35, 16, 16);
    const headMaterial = new THREE.MeshStandardMaterial({
        color: 0xffddbb
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 2.3; // Gövdenin üzerine yerleştir
    hero.add(head);

    // Pelerin (Kırmızı)
    const capeGeometry = new THREE.PlaneGeometry(1.2, 1.5);
    const capeMaterial = new THREE.MeshStandardMaterial({
        color: 0xff0000,
        side: THREE.DoubleSide
    });
    const cape = new THREE.Mesh(capeGeometry, capeMaterial);
    cape.position.set(0, 1.5, 0.3); // Omuzların arkasına
    cape.rotation.x = Math.PI / 12; // Hafifçe dalgalanma efekti
    hero.add(cape);

    // Pelerini dalgalanma animasyonu için saklayalım
    hero.userData.cape = cape;

    // --- YENİ: AYAKKABILAR ---
    const shoeMaterial = new THREE.MeshStandardMaterial({
        color: 0x990000
    }); // Koyu kırmızı
    const shoeGeometry = new THREE.BoxGeometry(0.3, 0.25, 0.5);

    const leftShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
    leftShoe.position.set(-0.2, 0.5, 0); // Vücudun altına
    hero.add(leftShoe);

    const rightShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
    rightShoe.position.set(0.2, 0.5, 0);
    hero.add(rightShoe);
    // --- BİTTİ ---

    return hero;
}
async function init() {
    // Sahne kurulumu
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // Açık mavi gökyüzü
    clock = new THREE.Clock();

    // Renderer kurulumu
    renderer = new THREE.WebGLRenderer({
        canvas: document.getElementById('game-canvas'),
        alpha: true // Arka planın şeffaf olması için
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    document.body.appendChild(renderer.domElement);

    // Kamera kurulumu
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

    // Işıklandırma
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 10, 7);
    scene.add(directionalLight);

    // Zemin
    const city = createCityEnvironment();
    scene.add(city);

    // Karakter objesini oluşturma (basit bir kutu)
    const character = createHeroCharacter();
    scene.add(character);

    // Yönetici sınıflarını oluşturma
    gameUIManager = new GameUIManager();
    cameraManager = new CameraManager(camera, character, {
        runModeOffset: new THREE.Vector3(0, 4, -8),
        flyModeOffset: new THREE.Vector3(0, 6, -12)
    });
    gestureInputManager = new GestureInputManager();
    playerController = new PlayerController(character, gestureInputManager, cameraManager, gameUIManager);

    // Mediapipe'i kur ve başlat
    await setupMediapipe();

    // Pencere yeniden boyutlandırma olayını dinle
    window.addEventListener('resize', onWindowResize);

    // Animasyon döngüsünü başlat
    animate();
}

async function setupMediapipe() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: `hand_landmarker.task`, // Bu dosyayı projenize indirmeniz gerekiyor
            delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.6,
    });

    // Webcam'i etkinleştir
    navigator.mediaDevices.getUserMedia({
        video: true
    }).then((stream) => {
        video.srcObject = stream;
        video.addEventListener("loadeddata", predictWebcam);
    });
}

async function predictWebcam() {
    if (renderer && video.readyState >= 2) {
        const results = handLandmarker.detectForVideo(video, performance.now());
        if (results) {
            // BU SATIRI EKLEYİN:
            // console.log("MediaPipe Ham Verisi:", results);

            gestureInputManager.processMediapipeResults(results);
        }
    }
    window.requestAnimationFrame(predictWebcam);
}


function animate() {
    requestAnimationFrame(animate);
    const deltaTime = clock.getDelta();

    // Yöneticileri güncelle
    playerController.update(deltaTime);
    cameraManager.update(deltaTime);

    // Sahneyi render et
    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}