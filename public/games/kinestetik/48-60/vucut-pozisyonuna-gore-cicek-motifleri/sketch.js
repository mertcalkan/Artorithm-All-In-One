let video;
let bodyPose;
let poses = [];

let lerpedX = 0;
let lerpedY = 0;
let petalCount = 5;

function preload() {
  bodyPose = ml5.bodyPose("MoveNet", { flipped: true });
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  video = createCapture(VIDEO, { flipped: true });
  video.size(windowWidth, windowHeight);
  video.hide();
  bodyPose.detectStart(video, gotPoses);
}

function draw() {
  image(video, 0, 0, width, height);

  if (poses.length > 0) {
    let pose = poses[0];
    let x = pose.nose.x;
    let y = pose.nose.y;

    lerpedX = lerp(lerpedX, x, 0.3);
    lerpedY = lerp(lerpedY, y, 0.3);

    let mappedPetals = int(map(lerpedX, 100, width - 100, 3, 12));
    petalCount = constrain(mappedPetals, 3, 12);

    drawRose(width / 2, height / 2, petalCount);
  }
}

function drawRose(cx, cy, n) {
  push();
  translate(cx, cy);
  stroke(255, 0, 100);
  strokeWeight(2);
  noFill();
  beginShape();
  for (let a = 0; a < TWO_PI; a += 0.02) {
    let r = 350 * cos(n * a);
    let x = r * cos(a);
    let y = r * sin(a);
    vertex(x, y);
  }
  endShape(CLOSE);
  pop();

  noStroke();
  fill(255);
  textSize(24);
  textAlign(CENTER);
  text("Petal Count: " + n, cx, cy + 180);
}

function gotPoses(results) {
  poses = results;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  video.size(windowWidth, windowHeight);
}