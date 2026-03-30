// --- ÇATIŞMA ÇÖZÜMÜ ---
const MediaPipeCamera = window.Camera;

let videoElement;
let pose;
let currentPose = null;
let isGameRunning = false;

// p5play grupları
let limbs;
let balls;
let borders;
let sensors; // Top yakalama alanları
let limbSprites = [];
let score = 0;

// Bağlayacağımız iskelet noktaları (MediaPipe Pose landmark indexleri)
const skeletonLines = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // Kollar ve Omuz
  [11, 23], [12, 24], [23, 24],                     // Gövde
  [23, 25], [24, 26], [25, 27], [26, 28]            // Bacaklar
];

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('game-container'); // Canvas'ı div içine alıyoruz

  world.gravity.y = 12; // Varsayılan yerçekimi/hız

  // Uzuvlar: 'kinematic' olmalı ki yerçekiminden etkilenmesinler ama topları sektirebilsinler
  limbs = new Group();
  limbs.collider = "kinematic";
  limbs.color = "blue";
  limbs.strokeWeight = 0;

  balls = new Group();

  borders = new Group();
  borders.collider = "static";
  borders.color = color(255, 204, 0); 
  borders.stroke = color(230, 115, 0); 
  borders.strokeWeight = 4; 

  // Topların yakalandığını saymak için görünmez sensörler
  sensors = new Group();
  sensors.collider = "static";
  sensors.visible = false; 

  drawBorders();

  for (let i = 0; i < skeletonLines.length; i++) {
    let s = new limbs.Sprite(-1000, -1000, 10, 10);
    limbSprites.push(s);
  }

  // --- MediaPipe Kurulumu ---
  videoElement = document.createElement('video');
  videoElement.style.display = 'none';

  pose = new Pose({
    locateFile: (file) => {
      return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
    }
  });

  pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    enableSegmentation: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  
  pose.onResults(onPoseResults);

  const mpCamera = new MediaPipeCamera(videoElement, {
    onFrame: async () => {
      if (isGameRunning) {
        await pose.send({ image: videoElement });
      }
    },
    width: 640,
    height: 480
  });
  
  mpCamera.start();

  noLoop(); 
}

function onPoseResults(results) {
  if (results.poseLandmarks) {
    currentPose = results.poseLandmarks;
  } else {
    currentPose = null;
  }
}

function draw() {
  if (!isGameRunning) return;

  background(50);

  push();
  translate(width, 0);
  scale(-1, 1);
  if (videoElement && videoElement.readyState >= 2) {
    drawingContext.drawImage(videoElement, 0, 0, width, height);
  }
  pop();

  if (random(100) < 3) { 
    let b = new balls.Sprite(random(width * 0.2, width * 0.8), -50, width * 0.03);
    b.color = color(random(255), random(255), random(255));
    b.bounciness = 0.6; 
  }

  updateSkeleton();

  balls.overlaps(sensors, collectBall);

  for (let i = balls.length - 1; i >= 0; i--) {
    if (balls[i].y > height + 100) {
      balls[i].remove();
    }
  }
}

function collectBall(ball, sensor) {
  score++;
  document.getElementById('score-text').innerText = score;
  ball.remove();
}

function updateSkeleton() {
  if (!currentPose) {
    for (let s of limbSprites) {
      s.x = -1000;
      s.y = -1000;
    }
    return;
  }

  for (let i = 0; i < skeletonLines.length; i++) {
    let ptA = currentPose[skeletonLines[i][0]];
    let ptB = currentPose[skeletonLines[i][1]];

    if (ptA.visibility > 0.5 && ptB.visibility > 0.5) {
      let x1 = width - (ptA.x * width);
      let y1 = ptA.y * height;
      let x2 = width - (ptB.x * width);
      let y2 = ptB.y * height;

      let cx = (x1 + x2) / 2;
      let cy = (y1 + y2) / 2;
      let d = dist(x1, y1, x2, y2);

      limbSprites[i].x = cx;
      limbSprites[i].y = cy;
      limbSprites[i].width = max(d, 5); 
      limbSprites[i].height = width * 0.015;
      
      angleMode(DEGREES);
      limbSprites[i].rotation = atan2(y2 - y1, x2 - x1);
    } else {
      limbSprites[i].x = -1000;
      limbSprites[i].y = -1000;
    }
  }
}

function drawBorders() {
  let w = width * 0.12;  
  let h = height * 0.15; 
  let thick = width * 0.015; 

  let xSpot1 = width * 0.08;
  new borders.Sprite(xSpot1, height * 0.98, w, thick); 
  new borders.Sprite(xSpot1 - w/2 + thick/2, height * 0.98 - h/2, thick, h); 
  new borders.Sprite(xSpot1 + w/2 - thick/2, height * 0.98 - h/2, thick, h); 
  new sensors.Sprite(xSpot1, height * 0.94, w * 0.8, h * 0.5); 

  let xSpot2 = width * 0.92;
  new borders.Sprite(xSpot2, height * 0.98, w, thick);
  new borders.Sprite(xSpot2 - w/2 + thick/2, height * 0.98 - h/2, thick, h);
  new borders.Sprite(xSpot2 + w/2 - thick/2, height * 0.98 - h/2, thick, h);
  new sensors.Sprite(xSpot2, height * 0.94, w * 0.8, h * 0.5);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  borders.removeAll();
  sensors.removeAll();
  drawBorders();
}

// --- HTML ARAYÜZ KONTROLLERİ ---

window.startGame = function() {
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('game-ui').style.display = 'flex';
  document.getElementById('game-container').style.display = 'block';
  isGameRunning = true;
  loop(); 
}

// Ayarlar açıldığında oyunu durdur
window.openSettings = function() {
  isGameRunning = false;
  noLoop(); 
  document.getElementById('speed-slider').value = world.gravity.y;
  document.getElementById('settings-modal').style.display = 'flex';
}

// Ayarlar Modalını Kapat
window.closeSettings = function() {
  document.getElementById('settings-modal').style.display = 'none';
  isGameRunning = true;
  loop(); 
}

// Ayarları Kaydet
window.saveSettings = function() {
  let newSpeed = document.getElementById('speed-slider').value;
  world.gravity.y = Number(newSpeed);
  closeSettings(); 
}

// NASIL OYNANIR EKRANI KONTROLLERİ (YENİ)
window.openHowToPlay = function() {
  document.getElementById('how-to-play-modal').style.display = 'flex';
}

window.closeHowToPlay = function() {
  document.getElementById('how-to-play-modal').style.display = 'none';
}