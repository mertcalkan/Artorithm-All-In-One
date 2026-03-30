// Coded by Shayan Taherkhani & Updated by Gemini
// Integrated with UI Manager and Segmentation (Stabilized & Persistence)

let handpose;
let video;
let hands = []; 
let rawHands = []; 
let puppet;

// --- AYARLAR ---
let options = { maxHands: 2, flipHorizontal: true, runtime: "mediapipe" };
let xMax = 640;
let yMax = 480;
let whichHand;
let pScale = 0.5;  
let yGap = 150; 	 

// Keith Haring Renk Paleti
const HARING_RED = '#FF0000';
const HARING_YELLOW = '#FFFF00';
const HARING_BLUE = '#0000FF';
const HARING_GREEN = '#00FF00';
const HARING_ORANGE = '#FF7F00';
const HARING_BLACK = '#000000';

let puppetColor;

// Global değişkenler (Fizik Parçaları)
let pieces;
let box;
let shoulders, head;
let leftUpperArm, leftLowerArm, leftElbowHingeA, leftElbowHingeB, shoulderHingeA, shoulderHingeB;
let rightUpperArm, rightLowerArm, rightElbowHingeA, rightElbowHingeB, shoulderHingeC, shoulderHingeD;
let torso, hips;
let leftThigh, leftLowerLeg, leftFoot, leftHipHingeA, leftHipHingeB, leftKneeHingeA, leftKneeHingeB;
let rightThigh, rightLowerLeg, rightFoot, rightHipHingeA, rightHipHingeB, rightKneeHingeA, rightKneeHingeB;

// --- PROJE BAZLI DEĞİŞKENLER (UI & Segmentation) ---
let imgGugu, imgArtorithm;
let bgImg1, bgImg2; 
let currentBgImageObj = null; 
let snapshotRequested = false; 
let selectedSaveMode = 'standard'; 
let selfieSegmentation;
let segmentationMask; 

// --- STABILIZASYON DEĞİŞKENLERİ (YENİ) ---
let framesSinceHandLost = 0; // El kaybolduğunda saymaya başlar
const HAND_PERSISTENCE_LIMIT = 15; // El kaybolsa bile 15 kare boyunca (yarım saniye) maskeyi tut

// --- GLSL SHADER DEĞİŞKENLERİ ---
let shaderLayer; 
let segShader;   

// Vertex Shader (Standart)
const vertShader = `
  attribute vec3 aPosition;
  attribute vec2 aTexCoord;
  varying vec2 vTexCoord;
  void main() {
    vTexCoord = aTexCoord;
    vec4 positionVec4 = vec4(aPosition, 1.0);
    positionVec4.xy = positionVec4.xy * 2.0 - 1.0;
    gl_Position = positionVec4;
  }
`;

// Fragment Shader (Yumuşak Geçişli)
const fragShader = `
  precision mediump float;
  varying vec2 vTexCoord;
  
  uniform sampler2D uVideo;
  uniform sampler2D uMask;
  uniform sampler2D uBackground;
  uniform float uHasBg;

  void main() {
    vec2 uv = vTexCoord;
    uv.y = 1.0 - uv.y; // P5 WEBGL koordinat düzeltmesi

    vec4 vidColor = texture2D(uVideo, uv);
    vec4 maskColor = texture2D(uMask, uv);
    
    // Varsayılan Arka Plan Rengi
    vec4 bgColor = vec4(1.0, 1.0, 0.0, 1.0); // Sarı

    if (uHasBg > 0.5) {
        bgColor = texture2D(uBackground, uv);
    }

    float alpha = maskColor.r;
    
    // Smoothstep aralığını genişlettik (0.1 -> 0.7)
    // Bu, kenarları daha yumuşak yapar ve titremeyi gizler
    alpha = smoothstep(0.1, 0.7, alpha);

    vec4 finalColor = mix(bgColor, vidColor, alpha);
    gl_FragColor = finalColor;
  }
`;

function preload() {
  handpose = ml5.handPose(options);
  
  imgGugu = loadImage('../assets/icons/guguArt.jpg');     
  imgArtorithm = loadImage('../assets/icons/artorithm.jpg'); 
  bgImg1 = loadImage('haring-bg-1.jpg');
  bgImg2 = loadImage('haring-bg-2.jpg');
}

function setup() {
  createCanvas(xMax, yMax);
  world.gravity.y = 20;
  
  puppetColor = HARING_BLUE;

  video = createCapture(VIDEO);
  video.size(xMax, yMax);
  video.hide();
  
  handpose.detectStart(video, gotRawHands);
  
  // --- SHADER KURULUMU ---
  shaderLayer = createGraphics(xMax, yMax, WEBGL);
  segShader = shaderLayer.createShader(vertShader, fragShader);

  // --- MASK KURULUMU ---
  segmentationMask = createGraphics(xMax, yMax);
  
  const selfieSegmentation = new SelfieSegmentation({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`;
  }});
  // modelSelection 1 (Landscape) genellikle daha stabildir ama 0 (General) daha hızlıdır.
  // Titreme için 1'i deneyebilirsiniz, şimdilik 0'da stabilizasyon kodu ile çözeceğiz.
  selfieSegmentation.setOptions({ modelSelection: 0, selfieMode: false });
  selfieSegmentation.onResults(onSegmentationResults);
  cameraLoop(selfieSegmentation);
	
  pieces = new Group();
  pieces.color = puppetColor; 
  pieces.stroke = HARING_BLACK;
  pieces.strokeWeight = 0; 
  pieces.overlaps(pieces);
  pieces.drag = 1;
	
  makePuppet(); 
}

function draw() {
    // 1. GÖRÜNTÜYÜ ÇİZ
    if (selectedSaveMode === 'segmentation') {
        smoothHandsData(); // Stabilize edilmiş el verisi
        drawSegmentedEffectGLSL();
    } else {
        background(HARING_YELLOW); 
        showVideo();
        smoothHandsData(); 
        getHandedness(); 
    }

    // 2. KUKLA MANTIĞI
    movePuppet(); 
    correctJointAngles();
    
    if (snapshotRequested) {
        pieces.draw(); 
    }

    // 3. SNAPSHOT VE KAYDETME
    if (snapshotRequested) {
        let canvasSnapshot = get(); 
        if (typeof finalizeAndSave === 'function') {
            finalizeAndSave(canvasSnapshot, selectedSaveMode, currentBgImageObj);
        }
        snapshotRequested = false; 
    }
}

// ---------------------------------------------------------
// --- GELİŞMİŞ SMOOTHING VE PERSISTENCE (KARARLILIK) ---
// ---------------------------------------------------------

function gotRawHands(results) {
    rawHands = results;
}

function smoothHandsData() {
    // 1. DURUM: Yeni el verisi var
    if (rawHands.length > 0) {
        framesSinceHandLost = 0; // Sayacı sıfırla, el gördük
        
        // Eğer 'hands' boşsa (ilk kez gördüysek) direkt kopyala
        if (hands.length === 0) {
            hands = JSON.parse(JSON.stringify(rawHands));
        } else {
            // Var olan elleri yumuşatarak güncelle
            // LERP Miktarı: 0.2 (Daha düşük = Daha az titreme, biraz gecikme)
            let lerpAmount = 0.2; 

            for (let i = 0; i < rawHands.length; i++) {
                // Eğer önceki karede bu el yoksa, direkt ekle
                if (!hands[i]) {
                    hands[i] = JSON.parse(JSON.stringify(rawHands[i]));
                    continue;
                }

                let rawHand = rawHands[i];
                let smoothedHand = hands[i];

                for (let j = 0; j < rawHand.keypoints.length; j++) {
                    let rawKp = rawHand.keypoints[j];
                    let smoothKp = smoothedHand.keypoints[j];
                    
                    // Koordinatları yumuşat
                    smoothKp.x = lerp(smoothKp.x, rawKp.x, lerpAmount);
                    smoothKp.y = lerp(smoothKp.y, rawKp.y, lerpAmount);
                }
                smoothedHand.handedness = rawHand.handedness;
            }
            
            // Eğer yeni veri daha az el içeriyorsa (örn: 2 elden 1'e düştü),
            // 'hands' dizisini hemen küçültme! (Persistence burada devreye girmez,
            // sadece tam kayıpta girer, ama basitlik için uzunluğu eşitleyebiliriz)
            // Daha karmaşık persistence için ID takibi gerekir ama bu proje için:
            if (rawHands.length < hands.length) {
                hands = hands.slice(0, rawHands.length);
            }
        }
    } 
    // 2. DURUM: El verisi YOK (Kamera kaybetti veya el dışarı çıktı)
    else {
        framesSinceHandLost++;
        
        // Eğer limit aşılmadıysa, ESKİ 'hands' VERİSİNİ KORU
        if (framesSinceHandLost < HAND_PERSISTENCE_LIMIT) {
            // Hiçbir şey yapma, 'hands' dizisi olduğu gibi kalsın.
            // Bu sayede maske ekranda kalmaya devam eder (yanıp sönmez).
        } else {
            // Limit aşıldı, artık gerçekten el yok demektir.
            hands = [];
        }
    }
}

// ---------------------------------------------------------
// --- SEGMENTATION VE GLSL ---
// ---------------------------------------------------------

async function cameraLoop(segmenter) {
    if (video.elt.readyState >= 2) {
        await segmenter.send({image: video.elt});
    }
    requestAnimationFrame(() => cameraLoop(segmenter));
}

function onSegmentationResults(results) {
    segmentationMask.clear();
    segmentationMask.drawingContext.drawImage(results.segmentationMask, 0, 0, xMax, yMax);
}

function drawSegmentedEffectGLSL() {
    getHandedness(); 

    // ELLERİ MASKEYE DAHİL ET (Yumuşatılmış ve kalıcı veri ile)
    if (hands.length > 0) {
        segmentationMask.push();
        segmentationMask.fill(255); 
        segmentationMask.noStroke();
        
        for (let i = 0; i < hands.length; i++) {
            let hand = hands[i];
            for (let j = 0; j < hand.keypoints.length; j++) {
                let kp = hand.keypoints[j];
                let maskX = width - kp.x; 
                // Daire çapını biraz büyüttük (60 -> 80)
                // Bu, titremelerde boşluk oluşmasını daha iyi engeller
                segmentationMask.circle(maskX, kp.y, 80); 
            }
        }
        segmentationMask.pop();
    }

    shaderLayer.shader(segShader);
    segShader.setUniform('uVideo', video);
    segShader.setUniform('uMask', segmentationMask);
    
    if (currentBgImageObj) {
        segShader.setUniform('uBackground', currentBgImageObj);
        segShader.setUniform('uHasBg', 1.0); 
    } else {
        segShader.setUniform('uBackground', video); 
        segShader.setUniform('uHasBg', 0.0); 
    }

    shaderLayer.rect(0, 0, width, height);

    push();
    if (options.flipHorizontal){
        translate(width, 0); 
        scale(-1, 1);
    }
    image(shaderLayer, 0, 0, width, height);
    pop();
}

// ---------------------------------------------------------
// --- KUKLA OLUŞTURMA ---
// ---------------------------------------------------------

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
	
    // Kutu (Çerçeve)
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

function movePuppet() {		
	stroke(HARING_BLACK);
    strokeWeight(3);
    
    let jointToTrack;

	if (hands.length > 0) {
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

function correctJointAngles() {
	let lLegBendAngle = Math.round( (((leftThigh.rotation-leftLowerLeg.rotation) % 360) + 360) % 360 );
	if (lLegBendAngle > 180) {
		leftLowerLeg.rotate(-5, 30);
	} 
	
	let rLegBendAngle = Math.round( (((rightLowerLeg.rotation-rightThigh.rotation) % 360) + 360) % 360 );
	if (rLegBendAngle > 180) {
		rightLowerLeg.rotate(5, 30);
	} 
	
	let lArmBendAngle = Math.round( (((leftLowerArm.rotation-leftUpperArm.rotation) % 360) + 360) % 360 );
	if (lArmBendAngle > 180) {
		leftLowerArm.rotate(5, 30);
	} 
	
	let rArmBendAngle = Math.round( (((rightUpperArm.rotation-rightLowerArm.rotation) % 360) + 360) % 360 );
	if (rArmBendAngle > 180) {
		rightLowerArm.rotate(-5, 30);
	} 
}

// ---------------------------------------------------------
// --- YARDIMCI VE UI FONKSİYONLARI ---
// ---------------------------------------------------------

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

function gotHands(results) {
}

function getHandedness() {
	for (let i = 0; i < hands.length; i++) {
        let hand = hands[i];
		whichHand = hand.handedness;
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

// --- Segmentation ve UI Manager Entegrasyonu ---

// UI Manager'dan çağrılan fonksiyonlar
function setSketchBgMode(mode) {
    if (mode === 'bg1') currentBgImageObj = bgImg1;
    else if (mode === 'bg2') currentBgImageObj = bgImg2;
    else currentBgImageObj = null;
}

function setSketchSaveMode(mode) {
    selectedSaveMode = mode;
}

function triggerSaveSnapshot(mode) {
    selectedSaveMode = mode;
    snapshotRequested = true;
}