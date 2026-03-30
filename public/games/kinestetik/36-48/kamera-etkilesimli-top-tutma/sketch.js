// --- MAIN SKETCH (sketch.js) ---

// Değişkenler
let handPose;
let video;
let hands = [];
const THUMB_TIP = 4;
const INDEX_FINGER_TIP = 8;

// Fizik
let engine;
let bridge;
let activeBall = null;

// Oyun Durumu
let gameState = "LOADING"; 
let currentTask = null;

// Ses Yönetimi
let isSoundOn = true;
let volumeLevel = 1.0;
let sounds = {};

// Renk Görevleri
let tasks = [
    { name: "Kırmızı", hex: "#ef562f", audioKey: "red_task" },
    { name: "Mavi", hex: "#2b67af", audioKey: "blue_task" },
    { name: "Sarı", hex: "#f9d531", audioKey: "yellow_task" },
    { name: "Yeşil", hex: "#14976b", audioKey: "green_task" }
];

let startBtn, menuScreen, gameUI, taskText, popupText, loadingText;
let soundBtn, volumeSlider;

function preload() {
    handPose = ml5.handPose({ maxHands: 1, flipped: true });
    
    sounds["red_task"] = new Audio("assets/kirmizi_topu_yakala.mp3");
    sounds["blue_task"] = new Audio("assets/mavi_topu_yakala.mp3");
    sounds["yellow_task"] = new Audio("assets/sari_topu_yakala.mp3");
    sounds["green_task"] = new Audio("assets/yesil_topu_yakala.mp3");
    
    sounds["aferin"] = new Audio("assets/aferin.mp3");
    sounds["tebrikler"] = new Audio("assets/tebrikler.mp3");
    sounds["tryAgain"] = new Audio("assets/tryAgain.mp3");
}

function setup() {
    // --- GÜNCELLEME: ÇÖZÜNÜRLÜK ARTTIRILDI (800x600) ---
    let canvas = createCanvas(800, 600);
    canvas.parent('main-container');

    engine = Matter.Engine.create();
    engine.gravity.y = 0.5; 
    bridge = new Bridge(12, 10);

    // Video Boyutu da arttırıldı
    video = createCapture(VIDEO, { flipped: true });
    video.size(800, 600);
    video.hide();

    handPose.detectStart(video, gotHands);

    startBtn = document.getElementById('start-btn');
    menuScreen = document.getElementById('menu-screen');
    gameUI = document.getElementById('game-ui');
    taskText = document.getElementById('task-text');
    popupText = document.getElementById('popup-text');
    loadingText = document.getElementById('loading-text');
    
    soundBtn = document.getElementById('sound-btn');
    volumeSlider = document.getElementById('volume-slider');

    volumeSlider.addEventListener('input', function() {
        volumeLevel = this.value;
        updateVolume();
    });

    setTimeout(() => {
        loadingText.style.display = 'none';
        startBtn.style.display = 'inline-block';
    }, 2000);
}

function updateVolume() {
    for (let key in sounds) {
        sounds[key].volume = volumeLevel;
    }
}

function playSound(key) {
    if (isSoundOn && volumeLevel > 0 && sounds[key]) {
        sounds[key].currentTime = 0;
        sounds[key].play().catch(e => console.log("Ses hatası:", e));
    }
}

window.toggleSound = function() {
    isSoundOn = !isSoundOn;
    soundBtn.innerHTML = isSoundOn ? "🔊" : "🔇";
    
    if(!isSoundOn) {
        for (let key in sounds) {
            sounds[key].pause();
            sounds[key].currentTime = 0;
        }
    }
}

window.startGame = function() {
    menuScreen.style.display = 'none';
    gameUI.style.display = 'block';
    gameState = "PLAYING";
    startNextRound();
}

window.goBackToMenu = function() {
    gameState = "LOADING";
    gameUI.style.display = 'none';
    menuScreen.style.display = 'flex';
    if(activeBall) {
        activeBall.removeCircle();
        activeBall = null;
    }
}

function gotHands(results) {
    hands = results;
}

function startNextRound() {
    if (activeBall) {
        activeBall.removeCircle();
        activeBall = null;
    }

    currentTask = random(tasks);
    taskText.innerHTML = `<span style="color:${currentTask.hex}">●</span> ${currentTask.name} Topu Yakala!`;
    taskText.style.borderColor = currentTask.hex;
    
    playSound(currentTask.audioKey);
    
    setTimeout(() => {
        if(gameState === "PLAYING") {
            activeBall = new Circle(currentTask.hex);
        }
    }, 1500);
}

function showPopup(message, color, isSuccess) {
    popupText.innerText = message;
    popupText.style.color = color;
    popupText.style.display = 'block';
    
    if (isSuccess) {
        let successSound = random(["aferin", "tebrikler"]);
        playSound(successSound);
    } else {
        playSound("tryAgain");
    }
    
    setTimeout(() => {
        popupText.style.display = 'none';
        startNextRound();
    }, 2000);
}

function draw() {
    background(255);
    image(video, 0, 0, width, height);

    if (gameState !== "PLAYING") return;

    Matter.Engine.update(engine);

    if (hands.length > 0) {
        let thumb = hands[0].keypoints[THUMB_TIP];
        let index = hands[0].keypoints[INDEX_FINGER_TIP];
        
        fill(0, 255, 0);
        noStroke();
        circle(thumb.x, thumb.y, 15);
        circle(index.x, index.y, 15);
        
        bridge.updatePositions(thumb, index);
        bridge.display();
    } else {
        bridge.reset();
    }

    if (activeBall) {
        activeBall.display();
        let status = activeBall.checkStatus();

        if (status === 'failed') {
            showPopup("Tekrar Dene!", "#FF6B6B", false);
            activeBall.removeCircle();
            activeBall = null;
        } else {
            let caught = false;
            for (let part of bridge.bodies) {
                let d = dist(activeBall.body.position.x, activeBall.body.position.y, part.position.x, part.position.y);
                if (d < activeBall.r + bridge.radius + 10) {
                    caught = true;
                    break;
                }
            }

            if (caught) {
                activeBall.caughtTimer++;
                if (activeBall.caughtTimer > 30) {
                    showPopup("Harika!", "#4facfe", true);
                    activeBall.removeCircle();
                    activeBall = null;
                }
            } else {
                activeBall.caughtTimer = 0;
            }
        }
    }
}