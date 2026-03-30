// Coded by Shayan Taherkhani & Updated by Gemini
// IG : Coding1dea
// shayantaherkhani.ir

let handpose;
let video;
let hands = [];
let puppet;
let options = { maxHands: 2, flipHorizontal: true, runtime: "mediapipe" };
let xMax = 1*640;
let yMax = 1*480;
let whichHand;
let pScale = 0.5;  // Scale the puppet
let yGap = 150; 	 // Have the puppet hang below the hand

// Keith Haring Renk Paleti
const HARING_RED = '#FF0000';
const HARING_YELLOW = '#FFFF00';
const HARING_BLUE = '#0000FF';
const HARING_GREEN = '#00FF00';
const HARING_ORANGE = '#FF7F00';
const HARING_BLACK = '#000000';

let puppetColor;
let btnRefresh, btnSave; 

function preload() {
  handpose = ml5.handPose(options);
}

function setup() {
  createCanvas(xMax, yMax);
  world.gravity.y = 20;

  // Başlangıç rengi
  puppetColor = HARING_BLUE;

  video = createCapture(VIDEO);
  video.size(xMax, yMax);
  video.hide();
  handpose.detectStart(video, gotHands);
	
  pieces = new Group();
  // ÖNEMLİ DEĞİŞİKLİK: Varsayılan olarak stroke (kenar çizgisi) YOK.
  pieces.color = puppetColor; 
  pieces.stroke = HARING_BLACK;
  pieces.strokeWeight = 0; 
  pieces.overlaps(pieces);
  pieces.drag = 1;
	
  makePuppet();
  createInterfaceButtons(); 
}

function draw() {
    background(HARING_YELLOW); 

	showVideo();
	getHandedness();
	movePuppet();
	correctJointAngles();

 
}

// Arayüz Butonları - GÜNCELLENDİ
function createInterfaceButtons() {
    // Renk Değiştir Butonu
    btnRefresh = createButton('Renk Değiştir');
    btnRefresh.position(20, 20);
    btnRefresh.style('background-color', 'white'); // Arkaplan Beyaz
    btnRefresh.style('color', 'black');            // Yazı Siyah
    btnRefresh.style('font-family', '"Balsamiq Sans", cursive'); // Font Balzamiq
    btnRefresh.style('border', '3px solid black'); // Kalın çerçeve (Haring stili)
    btnRefresh.style('padding', '10px');
    btnRefresh.style('font-weight', 'bold');
    btnRefresh.style('cursor', 'pointer');
    btnRefresh.style('font-size', '16px');
    btnRefresh.mousePressed(changePuppetColor);

    // Resmi Kaydet Butonu
    btnSave = createButton('Resmi Kaydet');
    btnSave.position(160, 20); // Biraz daha sağa kaydırdım çakışmasın diye
    btnSave.style('background-color', 'white'); // Arkaplan Beyaz
    btnSave.style('color', 'black');            // Yazı Siyah
    btnSave.style('font-family', '"Balsamiq Sans", cursive'); // Font Balzamiq
    btnSave.style('border', '3px solid black'); // Kalın çerçeve
    btnSave.style('padding', '10px');
    btnSave.style('font-weight', 'bold');
    btnSave.style('cursor', 'pointer');
    btnSave.style('font-size', '16px');
    btnSave.mousePressed(() => saveCanvas('haring_puppet', 'png'));
}

function changePuppetColor() {
    let colors = [HARING_RED, HARING_BLUE, HARING_GREEN, HARING_ORANGE, '#FFFFFF'];
    let newColor = random(colors);
    puppetColor = newColor;
    
    for (let i = 0; i < pieces.length; i++) {
        if (pieces[i] !== box) {
            pieces[i].color = newColor;
        }
    }
}



function movePuppet() {		
	stroke(HARING_BLACK);
    strokeWeight(3);
	if (hands.length>0) {
		jointToTrack = hands[0].keypoints[12];
		head.moveTowards(jointToTrack.x, jointToTrack.y + yGap, 0.5);
        line(head.x, head.y, jointToTrack.x, jointToTrack.y);
		
		if (whichHand=='Left') jointToTrack = hands[0].keypoints[16];
		else jointToTrack = hands[0].keypoints[8];
		
		leftLowerArm.moveTowards(jointToTrack.x, jointToTrack.y + yGap, 0.5);
		line(leftLowerArm.x, leftLowerArm.y, jointToTrack.x, jointToTrack.y);
		
		if (whichHand=='Left') jointToTrack = hands[0].keypoints[8];
		else jointToTrack = hands[0].keypoints[16];
		
		rightLowerArm.moveTowards(jointToTrack.x, jointToTrack.y + yGap, 0.5);
		line(rightLowerArm.x, rightLowerArm.y, jointToTrack.x, jointToTrack.y);
		
		if (whichHand=='Left') jointToTrack = hands[0].keypoints[20];
		else jointToTrack = hands[0].keypoints[4];
		
		leftKneeHingeB.moveTowards(jointToTrack.x, jointToTrack.y + yGap + 200*pScale, 1);
		line(leftKneeHingeB.x, leftKneeHingeB.y, jointToTrack.x, jointToTrack.y);
		
        if (whichHand=='Right') jointToTrack = hands[0].keypoints[20];
		else jointToTrack = hands[0].keypoints[4];
		
		rightKneeHingeB.moveTowards(jointToTrack.x, jointToTrack.y + yGap + 200*pScale, 1);
		line(rightKneeHingeB.x, rightKneeHingeB.y, jointToTrack.x, jointToTrack.y);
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
	tint(255,255,255,transparency); 
    image(video, 0, 0, width, height);
	pop();
	push();
	scale(width/xMax, height/yMax); 
	pop();
}

function getHandedness() {
	for (let i = 0; i < hands.length; i++) {
        let hand = hands[i];
		whichHand = hand.handedness;
	}
}

function makePuppet() {
	shoulders = new pieces.Sprite();
	shoulders.width = pScale*100;
	shoulders.height = pScale*30;
	shoulders.x = xMax/2;
	shoulders.y = yMax/2;
    shoulders.color = puppetColor;
    shoulders.strokeWeight = 4; 
	
	head = new pieces.Sprite();
	head.diameter = pScale*80;
	head.x = xMax/2;
	head.y = yMax/2 - pScale*40; 
    head.color = puppetColor; 
    head.strokeWeight = 4; 
	new GlueJoint(shoulders, head);
	
	// Left arm
	leftUpperArm = new pieces.Sprite();
	leftUpperArm.width = pScale*20;
	leftUpperArm.height = pScale*60;
	leftUpperArm.x = xMax/2 - pScale*40;
	leftUpperArm.y = yMax/2 + pScale*40;
	leftUpperArm.color = puppetColor;
    leftUpperArm.strokeWeight = 4; 
	
	shoulderHingeA = new pieces.Sprite();
	shoulderHingeA.diameter = pScale*20;
	shoulderHingeA.x = xMax/2 - pScale*40;
	shoulderHingeA.y = yMax/2;
    shoulderHingeA.color = puppetColor;
	new GlueJoint(shoulderHingeA, leftUpperArm);
	
	shoulderHingeB = new pieces.Sprite();
	shoulderHingeB.diameter = pScale*20;
	shoulderHingeB.x = xMax/2 - pScale*40;
	shoulderHingeB.y = yMax/2;
    shoulderHingeB.color = puppetColor;
	new GlueJoint(shoulderHingeB, shoulders);
	new HingeJoint(shoulderHingeA, shoulderHingeB);
	
	leftLowerArm = new pieces.Sprite();
	leftLowerArm.width = pScale*20;
	leftLowerArm.height = pScale*60;
	leftLowerArm.x = xMax/2 - pScale*40;
	leftLowerArm.y = yMax/2 + pScale*90;
	leftLowerArm.color = puppetColor;
    leftLowerArm.strokeWeight = 4; 
	
	leftElbowHingeA = new pieces.Sprite();
	leftElbowHingeA.diameter = pScale*20;
	leftElbowHingeA.x = xMax/2 - pScale*40;
	leftElbowHingeA.y = yMax/2 + pScale*60;
    leftElbowHingeA.color = puppetColor;
	new GlueJoint(leftElbowHingeA, leftUpperArm);
	
	leftElbowHingeB = new pieces.Sprite();
	leftElbowHingeB.diameter = pScale*20;
	leftElbowHingeB.x = xMax/2 - pScale*40;
	leftElbowHingeB.y = yMax/2 + pScale*60;
    leftElbowHingeB.color = puppetColor;
	new GlueJoint(leftElbowHingeB, leftLowerArm);
	new HingeJoint(leftElbowHingeA, leftElbowHingeB);
	
	// Right arm
	rightUpperArm = new pieces.Sprite();
	rightUpperArm.width = pScale*20;
	rightUpperArm.height = pScale*60;
	rightUpperArm.x = xMax/2 + pScale*40;
	rightUpperArm.y = yMax/2 + pScale*30;
	rightUpperArm.color = puppetColor;
    rightUpperArm.strokeWeight = 4; 
	
	shoulderHingeC = new pieces.Sprite();
	shoulderHingeC.diameter = pScale*20;
	shoulderHingeC.x = xMax/2 + pScale*40;
	shoulderHingeC.y = yMax/2;
    shoulderHingeC.color = puppetColor;
	new GlueJoint(shoulderHingeC, rightUpperArm);
	
	shoulderHingeD = new pieces.Sprite();
	shoulderHingeD.diameter = pScale*20;
	shoulderHingeD.x = xMax/2 + pScale*40;
	shoulderHingeD.y = yMax/2;
    shoulderHingeD.color = puppetColor;
	new GlueJoint(shoulderHingeD, shoulders);
	new HingeJoint(shoulderHingeC, shoulderHingeD);
	
	rightLowerArm = new pieces.Sprite();
	rightLowerArm.width = pScale*20;
	rightLowerArm.height = pScale*60;
	rightLowerArm.x = xMax/2 + pScale*40;
	rightLowerArm.y = yMax/2 + pScale*90;
	rightLowerArm.color = puppetColor;
    rightLowerArm.strokeWeight = 4; 
	
	rightElbowHingeA = new pieces.Sprite();
	rightElbowHingeA.diameter = pScale*20;
	rightElbowHingeA.x = xMax/2 + pScale*40;
	rightElbowHingeA.y = yMax/2 + pScale*60;
    rightElbowHingeA.color = puppetColor;
	new GlueJoint(rightElbowHingeA, rightUpperArm);
	
	rightElbowHingeB = new pieces.Sprite();
	rightElbowHingeB.diameter = pScale*20;
	rightElbowHingeB.x = xMax/2 + pScale*40;
	rightElbowHingeB.y = yMax/2 + pScale*60;
    rightElbowHingeB.color = puppetColor;
	new GlueJoint(rightElbowHingeB, rightLowerArm);
	new HingeJoint(rightElbowHingeA, rightElbowHingeB);
	
	// TORSO
	torso = new pieces.Sprite();
	torso.width = pScale*65; 
	torso.height = pScale*110;
	torso.x = xMax/2;
	torso.y = yMax/2 + pScale*50;
    torso.color = puppetColor;
    torso.strokeWeight = 4; 
	new GlueJoint(torso, shoulders);
	
	hips = new pieces.Sprite();
	hips.width = pScale*100;
	hips.height = pScale*30;
	hips.x = xMax/2;
	hips.y = yMax/2 + pScale*90;
    hips.color = puppetColor;
    hips.strokeWeight = 4; 
	new GlueJoint(torso, hips);
	
	// Left thigh
	leftThigh = new pieces.Sprite();
	leftThigh.width = pScale*30;
	leftThigh.height = pScale*90;
	leftThigh.x = xMax/2 - pScale*40;
	leftThigh.y = yMax/2 + pScale*130;
	leftThigh.color = puppetColor;
    leftThigh.strokeWeight = 4; 
	
	leftHipHingeA = new pieces.Sprite();
	leftHipHingeA.diameter = pScale*20;
	leftHipHingeA.x = xMax/2 - pScale*40;
	leftHipHingeA.y = yMax/2 + pScale*90;
    leftHipHingeA.color = puppetColor;
	new GlueJoint(leftHipHingeA, hips);
	
	leftHipHingeB = new pieces.Sprite();
	leftHipHingeB.diameter = pScale*20;
	leftHipHingeB.x = xMax/2 - pScale*40;
	leftHipHingeB.y = yMax/2 + pScale*90;
    leftHipHingeB.color = puppetColor;
	new GlueJoint(leftHipHingeB, leftThigh);
	new HingeJoint(leftHipHingeA, leftHipHingeB);
	
	// Left lower leg
	leftLowerLeg = new pieces.Sprite();
	leftLowerLeg.width = pScale*30;
	leftLowerLeg.height = pScale*90;
	leftLowerLeg.x = xMax/2 - pScale*40;
	leftLowerLeg.y = yMax/2 + pScale*200;
	leftLowerLeg.color = puppetColor;
    leftLowerLeg.strokeWeight = 4; 
	
	// Left knee
	leftKneeHingeA = new pieces.Sprite();
	leftKneeHingeA.diameter = pScale*20;
	leftKneeHingeA.x = xMax/2 - pScale*40;
	leftKneeHingeA.y = yMax/2 + pScale*170;
    leftKneeHingeA.color = puppetColor;
	new GlueJoint(leftKneeHingeA, leftThigh);

	leftKneeHingeB = new pieces.Sprite();
	leftKneeHingeB.diameter = pScale*20;
	leftKneeHingeB.x = xMax/2 - pScale*40;
	leftKneeHingeB.y = yMax/2 + pScale*170;
    leftKneeHingeB.color = puppetColor;
	new HingeJoint(leftKneeHingeA, leftKneeHingeB);
	new GlueJoint(leftKneeHingeB, leftLowerLeg);
	
	// Left foot
	leftFoot = new pieces.Sprite();
	leftFoot.width = pScale*60;
	leftFoot.height = pScale*30;
	leftFoot.x = xMax/2 - pScale*55;
	leftFoot.y = yMax/2 + pScale*240;
	new GlueJoint(leftFoot, leftLowerLeg);
	leftFoot.color = puppetColor;
    leftFoot.strokeWeight = 4; 
	leftFoot.collides(leftThigh);
	
	// Right thigh
	rightThigh = new pieces.Sprite();
	rightThigh.width = pScale*30;
	rightThigh.height = pScale*90;
	rightThigh.x = xMax/2 + pScale*40;
	rightThigh.y = yMax/2 + pScale*130;
	rightThigh.color = puppetColor;
    rightThigh.strokeWeight = 4; 
	
	rightHipHingeA = new pieces.Sprite();
	rightHipHingeA.diameter = pScale*20;
	rightHipHingeA.x = xMax/2 + pScale*40;
	rightHipHingeA.y = yMax/2 + pScale*90;
    rightHipHingeA.color = puppetColor;
	new GlueJoint(rightHipHingeA, hips);
	
	rightHipHingeB = new pieces.Sprite();
	rightHipHingeB.diameter = pScale*20;
	rightHipHingeB.x = xMax/2 + pScale*40;
	rightHipHingeB.y = yMax/2 + pScale*90;
    rightHipHingeB.color = puppetColor;
	new GlueJoint(rightHipHingeB, rightThigh);
	new HingeJoint(rightHipHingeA, rightHipHingeB);
	
	// Right lower leg
	rightLowerLeg = new pieces.Sprite();
	rightLowerLeg.width = pScale*30;
	rightLowerLeg.height = pScale*90;
	rightLowerLeg.x = xMax/2 + pScale*40;
	rightLowerLeg.y = yMax/2 + pScale*200;
	rightLowerLeg.color = puppetColor;
    rightLowerLeg.strokeWeight = 4; 
	
	// Right knee
	rightKneeHingeA = new pieces.Sprite();
	rightKneeHingeA.diameter = pScale*20;
	rightKneeHingeA.x = xMax/2 + pScale*40;
	rightKneeHingeA.y = yMax/2 + pScale*170;
    rightKneeHingeA.color = puppetColor;
	new GlueJoint(rightKneeHingeA, rightThigh);

	rightKneeHingeB = new pieces.Sprite();
	rightKneeHingeB.diameter = pScale*20;
	rightKneeHingeB.x = xMax/2 + pScale*40;
	rightKneeHingeB.y = yMax/2 + pScale*170;
    rightKneeHingeB.color = puppetColor;
	new HingeJoint(rightKneeHingeA, rightKneeHingeB);
	new GlueJoint(rightKneeHingeB, rightLowerLeg);
	
	// Right foot
	rightFoot = new pieces.Sprite();
	rightFoot.width = pScale*60;
	rightFoot.height = pScale*30;
	rightFoot.x = xMax/2 + pScale*55;
	rightFoot.y = yMax/2 + pScale*240;
	new GlueJoint(rightFoot, rightLowerLeg);
	rightFoot.color = puppetColor;
    rightFoot.strokeWeight = 4; 
	rightFoot.collides(rightThigh);
	
    // Kutu
	box = new Sprite([
		[1, 1],
		[xMax, 1],
		[xMax, yMax],
		[1, yMax],
		[1, 1]
	]);
	box.collider = "static";
	box.shape = "chain";
	box.color = HARING_BLUE; 
    box.stroke = HARING_BLACK;
    box.strokeWeight = 4;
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

function gotHands(results) {
  hands = results;
}