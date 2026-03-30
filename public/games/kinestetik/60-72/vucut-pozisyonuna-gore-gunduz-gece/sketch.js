let video;
let bodyPose;
let poses = [];
let lerpedX = 0;
let lerpedY = 0;

// Zaman ve manzara için değişkenler
let currentTime = 0; // 0-24 saat arası
let targetTime = 0;
let currentBgColor;
let targetBgColor;
let currentSkyColor;
let targetSkyColor;
let currentSunColor;
let targetSunColor;
let currentLandColor;
let targetLandColor;

// Zaman dilimleri (0-24 saat)
let timeZones = [
  { time: 0, name: "Gece", bg: [10, 10, 30], sky: [5, 5, 20], sun: [255, 255, 200], land: [10, 20, 15] },
  { time: 6, name: "Gün Doğuşu", bg: [255, 150, 100], sky: [255, 100, 50], sun: [255, 100, 0], land: [30, 60, 40] },
  { time: 12, name: "Öğlen", bg: [135, 206, 235], sky: [100, 180, 255], sun: [255, 255, 0], land: [50, 120, 60] },
  { time: 18, name: "Gün Batımı", bg: [255, 100, 50], sky: [200, 80, 80], sun: [255, 80, 0], land: [40, 80, 50] },
  { time: 24, name: "Gece", bg: [10, 10, 30], sky: [5, 5, 20], sun: [255, 255, 200], land: [10, 20, 15] }
];

function preload() {
  bodyPose = ml5.bodyPose("MoveNet", { flipped: true });
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  video = createCapture(VIDEO, { flipped: true });
  video.size(windowWidth, windowHeight);
  video.hide();
  bodyPose.detectStart(video, gotPoses);
  
  // Başlangıç renklerini ayarla (öğlen vakti)
  currentBgColor = color(135, 206, 235);
  currentSkyColor = color(100, 180, 255);
  currentSunColor = color(255, 255, 0);
  currentLandColor = color(50, 120, 60);
  currentTime = 12;
}

function draw() {
  // 1. Kafa pozisyonuna göre zamanı güncelle
  if (poses.length > 0) {
    let pose = poses[0];
    let noseX = pose.nose.x;
    
    // X pozisyonunu 0-24 saat aralığına map et
    targetTime = map(noseX, 0, width, 0, 24);
    targetTime = constrain(targetTime, 0, 24);
    
    // Zamanı yumuşak geçişle güncelle
    currentTime = lerp(currentTime, targetTime, 0.1);
  }
  
  // 2. Zamana göre renkleri belirle
  updateColorsForTime(currentTime);
  
  // 3. Manzarayı çiz (üst kısım)
  drawLandscape();
  
  // 4. Video görüntüsünü çiz (alt kısım)
  drawVideoFeed();
  
  // 5. Bilgi metnini çiz
  drawInfo();
}

function updateColorsForTime(hour) {
  // Mevcut ve sonraki zaman dilimini bul
  let currentZone, nextZone;
  
  for (let i = 0; i < timeZones.length - 1; i++) {
    if (hour >= timeZones[i].time && hour < timeZones[i + 1].time) {
      currentZone = timeZones[i];
      nextZone = timeZones[i + 1];
      break;
    }
  }
  
  if (!currentZone) {
    currentZone = timeZones[timeZones.length - 1];
    nextZone = timeZones[0];
  }
  
  // İlerleme miktarını hesapla
  let progress = map(hour, currentZone.time, nextZone.time, 0, 1);
  progress = constrain(progress, 0, 1);
  
  // Renkleri interpolate et
  targetBgColor = lerpColor(color(currentZone.bg), color(nextZone.bg), progress);
  targetSkyColor = lerpColor(color(currentZone.sky), color(nextZone.sky), progress);
  targetSunColor = lerpColor(color(currentZone.sun), color(nextZone.sun), progress);
  targetLandColor = lerpColor(color(currentZone.land), color(nextZone.land), progress);
  
  // Yumuşak geçiş
  currentBgColor = lerpColor(currentBgColor, targetBgColor, 0.05);
  currentSkyColor = lerpColor(currentSkyColor, targetSkyColor, 0.05);
  currentSunColor = lerpColor(currentSunColor, targetSunColor, 0.05);
  currentLandColor = lerpColor(currentLandColor, targetLandColor, 0.05);
}

function drawLandscape() {
  // Gökyüzü
  background(currentSkyColor);
  
  // Güneş pozisyonu (saate göre hareket eder)
  let sunX = map(currentTime, 0, 24, -100, width + 100);
  let sunY = map(sin(map(currentTime, 0, 24, 0, PI)), 0, 1, height * 0.8, height * 0.2);
  
  // Güneş
  fill(currentSunColor);
  noStroke();
  ellipse(sunX, sunY, 80, 80);
  
  // Bulutlar (isteğe bağlı)
  fill(255, 255, 255, 150);
  drawCloud(sunX - 200, height * 0.3, 60);
  drawCloud(sunX + 150, height * 0.4, 40);
  drawCloud(sunX + 300, height * 0.25, 70);
  
  // Arazi/yer
  fill(currentLandColor);
  rect(0, height * 0.6, width, height * 0.4);
  
  // Ön plan çim/bitki
  fill(30, 80, 40, 200);
  for (let x = 0; x < width; x += 20) {
    let h = noise(x * 0.01 + frameCount * 0.02) * 30 + 10;
    rect(x, height * 0.6, 15, -h);
  }
}

function drawCloud(x, y, size) {
  ellipse(x, y, size, size * 0.6);
  ellipse(x + size * 0.5, y, size * 0.8, size * 0.7);
  ellipse(x + size, y, size * 0.7, size * 0.5);
  ellipse(x + size * 0.3, y - size * 0.2, size * 0.6, size * 0.6);
}

function drawVideoFeed() {
  // Video için çerçeve
  let videoHeight = height * 0.35;
  let videoY = height - videoHeight;
  
  // Video arka planı
  fill(0, 100);
  rect(0, videoY, width, videoHeight);
  
  // Video görüntüsü (ortala)
  let videoAspect = video.width / video.height;
  let drawWidth = videoHeight * videoAspect;
  let drawX = (width - drawWidth) / 2;
  
  image(video, drawX, videoY, drawWidth, videoHeight);
  
  // Video çerçevesi
  noFill();
  stroke(255, 200);
  strokeWeight(1);
  rect(drawX, videoY, drawWidth, videoHeight);
}

function drawInfo() {
  fill(255);
  textSize(18);
  textAlign(LEFT);
  
  let currentZone = getTimeZoneForHour(currentTime);
  text("Sanal Saat: " + nf(currentTime, 2, 1) + ":00", 20, 30);
  text("Zaman: " + currentZone.name, 20, 60);
  text("Kafa Pozisyonu X: " + nf(lerpedX, 3, 0), 20, 90);
  
  // Zaman çubuğu
  drawTimeBar();
}

function drawTimeBar() {
  let barWidth = width * 0.8;
  let barHeight = 10;
  let barX = (width - barWidth) / 2;
  let barY = height - 100;
  
  // Bar arka plan
  fill(255, 100);
  rect(barX, barY, barWidth, barHeight);
  
  // Mevcut zaman göstergesi
  fill(255, 255, 0);
  let indicatorX = map(currentTime, 0, 24, barX, barX + barWidth);
  rect(barX, barY, indicatorX - barX, barHeight);
  
  // Zaman etiketleri
  fill(255);
  textSize(18);
  textAlign(CENTER);
  text("Gece (0:00)", barX, barY + 25);
  text("Gün Doğuşu (6:00)", barX + barWidth * 0.25, barY + 25);
  text("Öğlen (12:00)", barX + barWidth * 0.5, barY + 25);
  text("Gün Batımı (18:00)", barX + barWidth * 0.75, barY + 25);
  text("Gece (24:00)", barX + barWidth, barY + 25);
}

function getTimeZoneForHour(hour) {
  for (let i = timeZones.length - 1; i >= 0; i--) {
    if (hour >= timeZones[i].time) {
      return timeZones[i];
    }
  }
  return timeZones[0];
}

function gotPoses(results) {
  poses = results;
  if (poses.length > 0) {
    let x = poses[0].nose.x;
    let y = poses[0].nose.y;
    lerpedX = lerp(lerpedX, x, 0.3);
    lerpedY = lerp(lerpedY, y, 0.3);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  video.size(windowWidth, windowHeight);
}