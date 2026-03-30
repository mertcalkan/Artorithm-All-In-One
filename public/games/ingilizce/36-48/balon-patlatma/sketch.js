import {
    HandLandmarker,
    FilesetResolver,
} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/vision_bundle.mjs';

let popSound
let handLandmarker;
let video;
let canvas;
let balloons = [];
let lastVideoTime = -1;
let isHandLandmarkerReady = false;

let gameState = 'loading';
let instructionPauseTimer;

const colors = {
    red: '#e74c3c',
    yellow: '#f1c40f',
    green: '#2ecc71',
    blue: '#3498db',
    purple: '#9b59b6',
};
const colorNames = Object.keys(colors);
let targetColor = '';
let lastTargetColor = '';

let congratsMessage = '';
let congratsTimer = 0;

let fingerTip = {
    x: 0,
    y: 0,
    present: false
};

const startButton = document.getElementById('start-button');
const loadingMessage = document.getElementById('loading-message');
const uiContainer = document.getElementById('ui-container');

async function createHandLandmarker() {
    const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
    );
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
    });
    console.log('HandLandmarker model loaded.');
    isHandLandmarkerReady = true;
    loadingMessage.style.display = 'none';
    startButton.style.display = 'block';
    gameState = 'ready';
}

window.preload = () => {
    popSound = document.getElementById('pop-sound');
};
window.setup = () => {
    const gameContainer = document.getElementById('game-container');

    canvas = createCanvas(
        gameContainer.clientWidth,
        gameContainer.clientHeight
    );
    canvas.parent(gameContainer);
    textFont('Urbanist');
    textAlign(CENTER, CENTER);

    video = createCapture(VIDEO);
    video.size(width, height);
    video.hide();

    createHandLandmarker();

    video.elt.addEventListener('loadeddata', () => {
        console.log("Video loaded, prediction loop starting.");
        predictWebcam();
    });

    startButton.addEventListener('click', startGame);
};

function startGame() {
    uiContainer.style.display = 'none';
    nextRound();
}

window.draw = () => {
    background(248, 249, 250);

    push();
    translate(width, 0);
    scale(-1, 1);

    if (video.elt && video.elt.readyState >= 3) {
        tint(255, 180);
        image(video, 0, 0, width, height);
        noTint();
    }

    for (let b of balloons) {
        b.move();
        b.draw();
    }

    if (fingerTip.present) {
        drawFinger(fingerTip.x, fingerTip.y);
    }

    pop();

    if (gameState === 'correct') {
        drawCongrats();
    }
};

async function predictWebcam() {
    if (!isHandLandmarkerReady || !video.elt || video.elt.readyState < 3) {
        requestAnimationFrame(predictWebcam);
        return;
    }

    const startTimeMs = performance.now();
    if (lastVideoTime !== video.elt.currentTime) {
        lastVideoTime = video.elt.currentTime;
        const results = await handLandmarker.detectForVideo(
            video.elt,
            startTimeMs
        );

        if (results.landmarks && results.landmarks.length > 0) {
            const indexFingerTip = results.landmarks[0][8];

            fingerTip.x = indexFingerTip.x * width;
            fingerTip.y = indexFingerTip.y * height;
            fingerTip.present = true;

            if (gameState === 'playing') {
                checkCollision(fingerTip.x, fingerTip.y);
            }
        } else {
            fingerTip.present = false;
        }
    }

    requestAnimationFrame(predictWebcam);
}

function nextRound() {
    gameState = 'instruction';
    balloons = [];
    fingerTip.present = false;

    let shuffledColors = shuffle(colorNames);

    if (shuffledColors[0] === lastTargetColor) {
        let temp = shuffledColors[0];
        shuffledColors[0] = shuffledColors[1];
        shuffledColors[1] = temp;
    }

    targetColor = shuffledColors[0];
    lastTargetColor = targetColor;

    let balloonColors = [
        colors[shuffledColors[0]],
        colors[shuffledColors[1]],
        colors[shuffledColors[2]],
        colors[shuffledColors[3]],
    ];

    let positions = [{
            x: width * 0.2,
            y: height * 0.4
        },
        {
            x: width * 0.45,
            y: height * 0.5
        },
        {
            x: width * 0.7,
            y: height * 0.4
        },
        {
            x: width * 0.3,
            y: height * 0.7
        },
    ];
    positions = shuffle(positions);

    for (let i = 0; i < positions.length; i++) {
        balloons.push(
            new Balloon(positions[i].x, positions[i].y, balloonColors[i])
        );
    }

    speak(`Pop the ${targetColor} one!`);
}

function speak(text, purpose = 'instruction') {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1.2;

    if (purpose === 'instruction') {
        utterance.onstart = () => {
            gameState = 'instruction';
        };

        utterance.onend = () => {
            instructionPauseTimer = setTimeout(() => {
                gameState = 'playing';
            }, 1500);
        };
    }

    window.speechSynthesis.speak(utterance);
}

function checkCollision(x, y) {
    for (let i = balloons.length - 1; i >= 0; i--) {
        let b = balloons[i];
        let d = dist(x, y, b.x, b.y);

        if (d < b.size / 2) {
            if (b.color === colors[targetColor]) {
                correctPop(i);
            }
            break;
        }
    }
}

function correctPop(index) {
    balloons[index].pop();
    balloons.splice(index, 1);

    gameState = 'correct';
    congratsMessage = 'Congratulations!';
    congratsTimer = millis() + 2000;

    speak('Congratulations!', 'congrats');

    balloons = [];

    setTimeout(nextRound, 2000);
}

function drawFinger(x, y) {
    fill(colors['red']);
    noStroke();
    ellipse(x, y, 20, 20);
    fill(255, 255, 255, 150);
    ellipse(x, y, 10, 10);
}

function drawCongrats() {
    if (millis() < congratsTimer) {
        push();
        fill('#2ecc71');
        textSize(width / 15);
        textStyle(BOLD);
        text(congratsMessage, width / 2, height / 2);
        pop();
    }
}

window.windowResized = () => {
    const gameContainer = document.getElementById('game-container');
    resizeCanvas(gameContainer.clientWidth, gameContainer.clientHeight);
};

class Balloon {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = width / 10;
        this.stringLength = this.size * 0.7;
        this.popped = false;
        this.xOff = random(1000);
        this.yOff = random(2000);
    }

    move() {
        this.x += map(noise(this.xOff), 0, 1, -0.5, 0.5);
        this.y += map(noise(this.yOff), 0, 1, -0.5, 0.5);
        this.xOff += 0.01;
        this.yOff += 0.01;
        this.x = constrain(this.x, this.size / 2, width - this.size / 2);
        this.y = constrain(
            this.y,
            this.size / 2,
            height - (this.size + this.stringLength)
        );
    }

    draw() {
        if (this.popped) return;

        this.size = width / 10;
        this.stringLength = this.size * 0.7;

        stroke('#212529');
        strokeWeight(2);
        line(
            this.x,
            this.y + this.size / 2,
            this.x,
            this.y + this.size / 2 + this.stringLength
        );

        fill(this.color);
        noStroke();
        ellipse(this.x, this.y, this.size, this.size * 1.15);

        fill(255, 255, 255, 100);
        noStroke();
        ellipse(
            this.x - this.size * 0.15,
            this.y - this.size * 0.2,
            this.size * 0.2,
            this.size * 0.35
        );
    }

    pop() {
        this.popped = true;
        if (popSound) {
            popSound.play();
        }
    }
}