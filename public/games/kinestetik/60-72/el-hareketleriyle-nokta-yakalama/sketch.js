let videoElement;
let hands;
let camera;
let pointsToCatch = [];
const numPoints = 15;
let gameWon = false;
let popSound; 

function setup() {
    // DEĞİŞİKLİK: Canvas'ı oluştur ve bir değişkene ata
    const canvas = createCanvas(800, 600);
    // DEĞİŞİKLİK: Canvas'ı HTML'de oluşturduğumuz div'in içine yerleştir
    canvas.parent('canvas-container'); 
    
    textFont('Plus Jakarta Sans');

    videoElement = document.querySelector('.input_video');
    camera = createCapture(VIDEO);
    camera.size(width, height);
    camera.hide();

    popSound = document.getElementById('pop-sound');

    hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    hands.onResults(onResults);

    const mpCamera = new Camera(videoElement, {
        onFrame: async () => {
            await hands.send({ image: videoElement });
        },
        width: width,
        height: height
    });
    mpCamera.start();

    generatePoints();
    
    const restartButton = document.getElementById('restart-button');
    restartButton.addEventListener('click', restartGame);
}

// Geri kalan kodun tamamı aynı, değişiklik yok...
// draw(), onResults(), drawHandLandmarks(), playSound(), restartGame(), generatePoints()
// fonksiyonları öncekiyle aynı kalabilir.
// ... (geri kalan tüm fonksiyonlar burada) ...

// p5.js draw function - runs in a continuous loop
function draw() {
    translate(width, 0);
    scale(-1, 1);
    image(camera, 0, 0, width, height);
    translate(width, 0);
    scale(-1, 1);

    if (!gameWon && handLandmarks) {
        drawHandLandmarks(handLandmarks);
    }
    
    if (gameWon) {
        fill(0, 200, 0);
        stroke(0);
        strokeWeight(4);
        textAlign(CENTER, CENTER);
        textSize(80);
        text("You Win!", width / 2, height / 2);
    } else {
        for (let pt of pointsToCatch) {
            fill(80, 4, 204);
            noStroke();
            circle(pt.x, pt.y, 25);
        }
    }
}

let handLandmarks;

function onResults(results) {
    handLandmarks = results.multiHandLandmarks;

    if (gameWon || !handLandmarks) {
        return;
    }

    for (const landmarks of handLandmarks) {
        const fingerTipIndices = [4, 8, 12, 16, 20];
        const catchThreshold = 25;

        for (let i = pointsToCatch.length - 1; i >= 0; i--) {
            const targetPoint = pointsToCatch[i];
            
            for (const tipIndex of fingerTipIndices) {
                const tip = landmarks[tipIndex];
                const tipX = width - (tip.x * width);
                const tipY = tip.y * height;
                const distance = dist(tipX, tipY, targetPoint.x, targetPoint.y);

                if (distance < catchThreshold) {
                    pointsToCatch.splice(i, 1);
                    playSound();
                    break; 
                }
            }
        }
    }
    
    if (pointsToCatch.length === 0 && !gameWon) {
        gameWon = true;
        handLandmarks = null;
    }
}

function drawHandLandmarks(landmarkData) {
    for (const landmarks of landmarkData) {
        for (const point of landmarks) {
            let x = point.x * width;
            let y = point.y * height;
            fill(255, 0, 0);
            noStroke();
            circle(width - x, y, 5); 
        }
    }
}

function playSound() {
    if (popSound) {
        popSound.currentTime = 0;
        popSound.play();
    }
}

function restartGame() {
    console.log("Restarting game...");
    gameWon = false;
    generatePoints();
    loop();
}

function generatePoints() {
    pointsToCatch = [];
    let margin = 50;
    for (let i = 0; i < numPoints; i++) {
        pointsToCatch.push(
            createVector(
                random(margin, width - margin),
                random(margin, height - margin)
            )
        );
    }
}