///Coded by Shayan Taherkhani
///IG : Coding1dea
///shayantaherkhani.ir
document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.getElementById("start-btn");
  const mainMenu = document.getElementById("main-menu");

  startBtn.addEventListener("click", () => {
    // Butona tıklandığında menüyü gizle ve kamerayı/oyunu görünür yap
    mainMenu.style.display = "none";
  });
});
let handpose;
let video;
let hands = [];
let puppet;
let options = { maxHands: 2, flipHorizontal: true, runtime: "mediapipe" };

// Kameranın orijinal okuma çözünürlüğünü sabit tutuyoruz
let xMax = 640; 
let yMax = 480; 

let pScaleOriginal = 0.5;
let yGapOriginal = 150;
let whichHand;
let pieces;

// Dinamik ölçekleme ve tam ekran için değişkenler
let canvasWidth, canvasHeight, currentPScale, currentYGap;

function preload() {
  // Load the handPose model.
  handpose = ml5.handPose(options);
}

function setup() {
  canvasWidth = windowWidth;
  canvasHeight = windowHeight;
  createCanvas(canvasWidth, canvasHeight);
  world.gravity.y = 20;

  // Orijinal kukla boyutunu korumak için orantılı ölçekleme.
  currentPScale = pScaleOriginal * (canvasHeight / yMax);
  currentYGap = yGapOriginal * (canvasHeight / yMax);

  // Video boyutunu orijinal oranında sabitliyoruz ki takip bozulmasın.
  video = createCapture(VIDEO);
  video.size(xMax, yMax);
  video.hide();
  
  // start detecting hands from the webcam video
  handpose.detectStart(video, gotHands);
	
  pieces = new Group();
  pieces.color = 'white';
  pieces.overlaps(pieces);
  pieces.stroke = 'white';
  pieces.drag = 1;
	
  rebuildPuppet();
}

// Pencere yeniden boyutlandırıldığında
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  canvasWidth = windowWidth;
  canvasHeight = windowHeight;
  
  currentPScale = pScaleOriginal * (canvasHeight / yMax);
  currentYGap = yGapOriginal * (canvasHeight / yMax);
  
  // Video girişini tekrar boyutlandırmıyoruz, sadece kuklayı yeniden yapıyoruz.
  rebuildPuppet();
}

function draw() {
  showVideo();
  getHandedness();
  // showHandPoints();
  movePuppet();
  correctJointAngles();
}

function movePuppet() {		
  stroke('white');
  if (hands.length > 0) {
    // Ekrana gerdirilmiş görüntü ile kameranın gerçek boyutu arasındaki oranı hesaplıyoruz
    let scaleX = canvasWidth / xMax;
    let scaleY = canvasHeight / yMax;

    // Tip of middle finger, for head
    let jointToTrack = hands[0].keypoints[12];
    let targetX = jointToTrack.x * scaleX;
    let targetY = jointToTrack.y * scaleY;
    head.moveTowards(targetX, targetY + currentYGap, 0.5);
    line(head.x, head.y, targetX, targetY);
    
    // Tips of index and third fingers, for arms
    if (whichHand == 'Left') {
      jointToTrack = hands[0].keypoints[16];
    } else {
      jointToTrack = hands[0].keypoints[8];
    }	
    targetX = jointToTrack.x * scaleX;
    targetY = jointToTrack.y * scaleY;
    leftLowerArm.moveTowards(targetX, targetY + currentYGap, 0.5);
    line(leftLowerArm.x, leftLowerArm.y, targetX, targetY);
    
    // Other of index and third fingers, for other arm
    if (whichHand == 'Left') {
      jointToTrack = hands[0].keypoints[8];
    } else {
      jointToTrack = hands[0].keypoints[16];
    }	
    targetX = jointToTrack.x * scaleX;
    targetY = jointToTrack.y * scaleY;
    rightLowerArm.moveTowards(targetX, targetY + currentYGap, 0.5);
    line(rightLowerArm.x, rightLowerArm.y, targetX, targetY);
    
    // Pinky and thumb, for knees.
    if (whichHand == 'Left') {
      jointToTrack = hands[0].keypoints[20];
    } else {
      jointToTrack = hands[0].keypoints[4];
    }	
    targetX = jointToTrack.x * scaleX;
    targetY = jointToTrack.y * scaleY;
    leftKneeHingeB.moveTowards(targetX, targetY + currentYGap + 200 * currentPScale, 1);
    line(leftKneeHingeB.x, leftKneeHingeB.y, targetX, targetY);
    
    if (whichHand == 'Right') {
      jointToTrack = hands[0].keypoints[20];
    } else {
      jointToTrack = hands[0].keypoints[4];
    }	
    targetX = jointToTrack.x * scaleX;
    targetY = jointToTrack.y * scaleY;
    rightKneeHingeB.moveTowards(targetX, targetY + currentYGap + 200 * currentPScale, 1);
    line(rightKneeHingeB.x, rightKneeHingeB.y, targetX, targetY);
  }
}

function showVideo() {
  background(255);
  push();
  if (options.flipHorizontal){
    translate(width,0); 
    scale(-1,1);
  }
  let transparency = 255; 
  tint(255, 255, 255, transparency); 
  // Videoyu tam kanvas boyutuna çiz, böylece ekranı kaplar.
  image(video, 0, 0, canvasWidth, canvasHeight);
  pop();
}

function showHandPoints() {
  let scaleX = canvasWidth / xMax;
  let scaleY = canvasHeight / yMax;
  for (let i = 0; i < hands.length; i++) {
    let hand = hands[i];
    for (let j = 0; j < hand.keypoints.length; j++) {
      let keypoint = hand.keypoints[j];
      fill(0,255,0);
      textSize(16);
      text(j, keypoint.x * scaleX, keypoint.y * scaleY);
    }
  }
}

function getHandedness() {
  let scaleX = canvasWidth / xMax;
  let scaleY = canvasHeight / yMax;
  for (let i = 0; i < hands.length; i++) {
    let hand = hands[i];
    whichHand = hand.handedness;
    let wx = hand.keypoints[ML5HAND_WRIST].x * scaleX;
    let wy = hand.keypoints[ML5HAND_WRIST].y * scaleY;
    textSize(24); 
    fill('lime');
  }
}

function rebuildPuppet() {
  if (typeof shoulders !== 'undefined') pieces.removeAll();

  shoulders = new pieces.Sprite();
  shoulders.width = currentPScale*100;
  shoulders.height = currentPScale*30;
  shoulders.x = canvasWidth/2;
  shoulders.y = canvasHeight/2;
	
  neck = new pieces.Sprite();
  neck.width = currentPScale*20;
  neck.height = currentPScale*50;
  neck.x = canvasWidth/2;
  neck.y = canvasHeight/2 - currentPScale*30;
  new GlueJoint(neck, shoulders);
	
  head = new pieces.Sprite();
  head.diameter = currentPScale*80;
  head.x = canvasWidth/2;
  head.y = canvasHeight/2 - currentPScale*70;
  head.img = '😀';
  head.textSize = currentPScale*40;
  new GlueJoint(neck, head);
	
  // Left arm
  leftUpperArm = new pieces.Sprite();
  leftUpperArm.width = currentPScale*20;
  leftUpperArm.height = currentPScale*60;
  leftUpperArm.x = canvasWidth/2 - currentPScale*40;
  leftUpperArm.y = canvasHeight/2 + currentPScale*40;
  leftUpperArm.color = 'cyan';
	
  shoulderHingeA = new pieces.Sprite();
  shoulderHingeA.diameter = currentPScale*20;
  shoulderHingeA.x = canvasWidth/2 - currentPScale*40;
  shoulderHingeA.y = canvasHeight/2;
  new GlueJoint(shoulderHingeA, leftUpperArm);
	
  shoulderHingeB = new pieces.Sprite();
  shoulderHingeB.diameter = currentPScale*20;
  shoulderHingeB.x = canvasWidth/2 - currentPScale*40;
  shoulderHingeB.y = canvasHeight/2;
  new GlueJoint(shoulderHingeB, shoulders);
  new HingeJoint(shoulderHingeA, shoulderHingeB);
	
  leftLowerArm = new pieces.Sprite();
  leftLowerArm.width = currentPScale*20;
  leftLowerArm.height = currentPScale*60;
  leftLowerArm.x = canvasWidth/2 - currentPScale*40;
  leftLowerArm.y = canvasHeight/2 + currentPScale*90;
  leftLowerArm.color = 'cyan';
	
  leftElbowHingeA = new pieces.Sprite();
  leftElbowHingeA.diameter = currentPScale*20;
  leftElbowHingeA.x = canvasWidth/2 - currentPScale*40;
  leftElbowHingeA.y = canvasHeight/2 + currentPScale*60;
  new GlueJoint(leftElbowHingeA, leftUpperArm);
	
  leftElbowHingeB = new pieces.Sprite();
  leftElbowHingeB.diameter = currentPScale*20;
  leftElbowHingeB.x = canvasWidth/2 - currentPScale*40;
  leftElbowHingeB.y = canvasHeight/2 + currentPScale*60;
  new GlueJoint(leftElbowHingeB, leftLowerArm);
  new HingeJoint(leftElbowHingeA, leftElbowHingeB);
	
  // Right arm
  rightUpperArm = new pieces.Sprite();
  rightUpperArm.width = currentPScale*20;
  rightUpperArm.height = currentPScale*60;
  rightUpperArm.x = canvasWidth/2 + currentPScale*40;
  rightUpperArm.y = canvasHeight/2 + currentPScale*30;
  rightUpperArm.color = 'cyan';
	
  shoulderHingeC = new pieces.Sprite();
  shoulderHingeC.diameter = currentPScale*20;
  shoulderHingeC.x = canvasWidth/2 + currentPScale*40;
  shoulderHingeC.y = canvasHeight/2;
  new GlueJoint(shoulderHingeC, rightUpperArm);
	
  shoulderHingeD = new pieces.Sprite();
  shoulderHingeD.diameter = currentPScale*20;
  shoulderHingeD.x = canvasWidth/2 + currentPScale*40;
  shoulderHingeD.y = canvasHeight/2;
  new GlueJoint(shoulderHingeD, shoulders);
  new HingeJoint(shoulderHingeC, shoulderHingeD);
	
  rightLowerArm = new pieces.Sprite();
  rightLowerArm.width = currentPScale*20;
  rightLowerArm.height = currentPScale*60;
  rightLowerArm.x = canvasWidth/2 + currentPScale*40;
  rightLowerArm.y = canvasHeight/2 + currentPScale*90;
  rightLowerArm.color = 'cyan';
	
  rightElbowHingeA = new pieces.Sprite();
  rightElbowHingeA.diameter = currentPScale*20;
  rightElbowHingeA.x = canvasWidth/2 + currentPScale*40;
  rightElbowHingeA.y = canvasHeight/2 + currentPScale*60;
  new GlueJoint(rightElbowHingeA, rightUpperArm);
	
  rightElbowHingeB = new pieces.Sprite();
  rightElbowHingeB.diameter = currentPScale*20;
  rightElbowHingeB.x = canvasWidth/2 + currentPScale*40;
  rightElbowHingeB.y = canvasHeight/2 + currentPScale*60;
  new GlueJoint(rightElbowHingeB, rightLowerArm);
  new HingeJoint(rightElbowHingeA, rightElbowHingeB);
	
  torso = new pieces.Sprite();
  torso.width = currentPScale*50;
  torso.height = currentPScale*90;
  torso.x = canvasWidth/2;
  torso.y = canvasHeight/2 + currentPScale*50;
  new GlueJoint(torso, shoulders);
	
  hips = new pieces.Sprite();
  hips.width = currentPScale*100;
  hips.height = currentPScale*30;
  hips.x = canvasWidth/2;
  hips.y = canvasHeight/2 + currentPScale*90;
  new GlueJoint(torso, hips);
	
  // Left thigh
  leftThigh = new pieces.Sprite();
  leftThigh.width = currentPScale*30;
  leftThigh.height = currentPScale*90;
  leftThigh.x = canvasWidth/2 - currentPScale*40;
  leftThigh.y = canvasHeight/2 + currentPScale*130;
  leftThigh.color = 'blue';
	
  leftHipHingeA = new pieces.Sprite();
  leftHipHingeA.diameter = currentPScale*20;
  leftHipHingeA.x = canvasWidth/2 - currentPScale*40;
  leftHipHingeA.y = canvasHeight/2 + currentPScale*90;
  new GlueJoint(leftHipHingeA, hips);
	
  leftHipHingeB = new pieces.Sprite();
  leftHipHingeB.diameter = currentPScale*20;
  leftHipHingeB.x = canvasWidth/2 - currentPScale*40;
  leftHipHingeB.y = canvasHeight/2 + currentPScale*90;
  new GlueJoint(leftHipHingeB, leftThigh);
  new HingeJoint(leftHipHingeA, leftHipHingeB);
	
  // Left lower leg
  leftLowerLeg = new pieces.Sprite();
  leftLowerLeg.width = currentPScale*30;
  leftLowerLeg.height = currentPScale*90;
  leftLowerLeg.x = canvasWidth/2 - currentPScale*40;
  leftLowerLeg.y = canvasHeight/2 + currentPScale*200;
  leftLowerLeg.color = 'blue';
	
  // Left knee
  leftKneeHingeA = new pieces.Sprite();
  leftKneeHingeA.diameter = currentPScale*20;
  leftKneeHingeA.x = canvasWidth/2 - currentPScale*40;
  leftKneeHingeA.y = canvasHeight/2 + currentPScale*170;
  new GlueJoint(leftKneeHingeA, leftThigh);
  
  leftKneeHingeB = new pieces.Sprite();
  leftKneeHingeB.diameter = currentPScale*20;
  leftKneeHingeB.x = canvasWidth/2 - currentPScale*40;
  leftKneeHingeB.y = canvasHeight/2 + currentPScale*170;	
  new HingeJoint(leftKneeHingeA, leftKneeHingeB);
  new GlueJoint(leftKneeHingeB, leftLowerLeg);
	
  // Left foot
  leftFoot = new pieces.Sprite();
  leftFoot.width = currentPScale*60;
  leftFoot.height = currentPScale*30;
  leftFoot.x = canvasWidth/2 - currentPScale*55;
  leftFoot.y = canvasHeight/2 + currentPScale*240;
  new GlueJoint(leftFoot, leftLowerLeg);
  leftFoot.color = 'blue';
  leftFoot.collides(leftThigh);
	
  // Right thigh
  rightThigh = new pieces.Sprite();
  rightThigh.width = currentPScale*30;
  rightThigh.height = currentPScale*90;
  rightThigh.x = canvasWidth/2 + currentPScale*40;
  rightThigh.y = canvasHeight/2 + currentPScale*130;
  rightThigh.color = 'blue';
	
  rightHipHingeA = new pieces.Sprite();
  rightHipHingeA.diameter = currentPScale*20;
  rightHipHingeA.x = canvasWidth/2 + currentPScale*40;
  rightHipHingeA.y = canvasHeight/2 + currentPScale*90;
  new GlueJoint(rightHipHingeA, hips);
	
  rightHipHingeB = new pieces.Sprite();
  rightHipHingeB.diameter = currentPScale*20;
  rightHipHingeB.x = canvasWidth/2 + currentPScale*40;
  rightHipHingeB.y = canvasHeight/2 + currentPScale*90;
  new GlueJoint(rightHipHingeB, rightThigh);
  new HingeJoint(rightHipHingeA, rightHipHingeB);
	
  // Right lower leg
  rightLowerLeg = new pieces.Sprite();
  rightLowerLeg.width = currentPScale*30;
  rightLowerLeg.height = currentPScale*90;
  rightLowerLeg.x = canvasWidth/2 + currentPScale*40;
  rightLowerLeg.y = canvasHeight/2 + currentPScale*200;
  rightLowerLeg.color = 'blue';
	
  // Right knee
  rightKneeHingeA = new pieces.Sprite();
  rightKneeHingeA.diameter = currentPScale*20;
  rightKneeHingeA.x = canvasWidth/2 + currentPScale*40;
  rightKneeHingeA.y = canvasHeight/2 + currentPScale*170;
  new GlueJoint(rightKneeHingeA, rightThigh);
  
  rightKneeHingeB = new pieces.Sprite();
  rightKneeHingeB.diameter = currentPScale*20;
  rightKneeHingeB.x = canvasWidth/2 + currentPScale*40;
  rightKneeHingeB.y = canvasHeight/2 + currentPScale*170;	
  new HingeJoint(rightKneeHingeA, rightKneeHingeB);
  new GlueJoint(rightKneeHingeB, rightLowerLeg);
	
  // Right foot
  rightFoot = new pieces.Sprite();
  rightFoot.width = currentPScale*60;
  rightFoot.height = currentPScale*30;
  rightFoot.x = canvasWidth/2 + currentPScale*55;
  rightFoot.y = canvasHeight/2 + currentPScale*240;
  new GlueJoint(rightFoot, rightLowerLeg);
  rightFoot.color = 'blue';
  rightFoot.collides(rightThigh);
	
  box = new Sprite([
    [1, 1],
    [canvasWidth, 1],
    [canvasWidth, canvasHeight],
    [1, canvasHeight],
    [1, 1]
  ]);
  box.collider = "static";
  box.shape = "chain";
  box.color = "skyblue";
}

function correctJointAngles() {
  lLegBendAngle = Math.round( (((leftThigh.rotation-leftLowerLeg.rotation) % 360) + 360) % 360 );
  if (lLegBendAngle > 180) {
    leftLowerLeg.rotate(-5, 30);
  }
	
  rLegBendAngle = Math.round( (((rightLowerLeg.rotation-rightThigh.rotation) % 360) + 360) % 360 );
  if (rLegBendAngle > 180) {
    rightLowerLeg.rotate(5, 30);
  }
	
  lArmBendAngle = Math.round( (((leftLowerArm.rotation-leftUpperArm.rotation) % 360) + 360) % 360 );
  if (lArmBendAngle > 180) {
    leftLowerArm.rotate(5, 30);
  }
	
  rArmBendAngle = Math.round( (((rightUpperArm.rotation-rightLowerArm.rotation) % 360) + 360) % 360 );
  if (rArmBendAngle > 180) {
    rightLowerArm.rotate(-5, 30);
  }
}

// Callback function for when handpose outputs data
function gotHands(results) {
  hands = results;
}

const ML5HAND_WRIST = 0; 
const ML5HAND_THUMB_CMC = 1; 
const ML5HAND_THUMB_MCP = 2; 
const ML5HAND_THUMB_IP = 3; 
const ML5HAND_THUMB_TIP = 4; 
const ML5HAND_INDEX_FINGER_MCP = 5; 
const ML5HAND_INDEX_FINGER_PIP = 6; 
const ML5HAND_INDEX_FINGER_DIP = 7; 
const ML5HAND_INDEX_FINGER_TIP = 8; 
const ML5HAND_MIDDLE_FINGER_MCP = 9; 
const ML5HAND_MIDDLE_FINGER_PIP = 10; 
const ML5HAND_MIDDLE_FINGER_DIP = 11; 
const ML5HAND_MIDDLE_FINGER_TIP = 12; 
const ML5HAND_RING_FINGER_MCP = 13; 
const ML5HAND_RING_FINGER_PIP = 14; 
const ML5HAND_RING_FINGER_DIP = 15; 
const ML5HAND_RING_FINGER_TIP = 16; 
const ML5HAND_PINKY_MCP = 17; 
const ML5HAND_PINKY_PIP = 18; 
const ML5HAND_PINKY_DIP = 19; 
const ML5HAND_PINKY_TIP = 20;

