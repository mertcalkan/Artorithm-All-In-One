let video;
let hands;
let handLandmarks = [];
let defaultOptionPositions = [];
let correctSound;
let wrongSound;
let wrongCooldown = 0;
let currentMode = "gesture"; // or "mouse"
let gestureButton, mouseButton;
let hoveredOption = null;
let hasPlayedCorrectSound = false;
let hasPlayedWrongSound = false;
let wrongSoundUntil = 0;
let currentQuestion = 0;
let options = [];
let draggedOption = null;
let dropZone = {
    x: 250,
    y: 100,
    w: 100,
    h: 100
};
let correctSoundCooldownUntil = 0;
let wrongSoundCooldownUntil = 0;
let questionImages = {};
let optionImages = {};
let correctStatus = 0;
let nextTimer = 0;

function preload() {
    correctSound = loadSound("assets/correct.mp3")
    wrongSound = loadSound("assets/false.mp3")
    for (let q of questions) {
    if (q.questionImage && !questionImages[q.questionImage]) {
      questionImages[q.questionImage] = loadImage(q.questionImage);
    }
    if (Array.isArray(q.options)) {
      for (let opt of q.options) {
        if (typeof opt === "object" && opt.image && !optionImages[opt.image]) {
          optionImages[opt.image] = loadImage(opt.image);
        }
      }
    }
  }


}

function setup() {
    createCanvas(640, 480);
    video = createCapture(VIDEO);
    video.size(width, height);
    video.hide();

    hands = new Hands({
        locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
    });

    hands.onResults(results => {
        handLandmarks = results.multiHandLandmarks;
    });

    const camera = new Camera(video.elt, {
        onFrame: async () => {
            await hands.send({
                image: video.elt
            });
        },
        width: 640,
        height: 480
    });
    camera.start();
    // --- Mode toggle buttons ---
    gestureButton = createButton("🖐 El İle Kontrol Modu");
    gestureButton.position(20, height + 20);
    gestureButton.mousePressed(() => switchMode("gesture"));
    gestureButton.style("font-size", "18px");
    gestureButton.style("padding", "8px 16px");
    gestureButton.style("border-radius", "8px");
    gestureButton.style("background-color", "#007bff");
    gestureButton.style("color", "white");
    gestureButton.style("border", "none");

    mouseButton = createButton("🖱 Fare ile Sürükle Bırak Modu");
    mouseButton.position(270, height + 20);
    mouseButton.mousePressed(() => switchMode("mouse"));
    mouseButton.style("font-size", "18px");
    mouseButton.style("padding", "8px 16px");
    mouseButton.style("border-radius", "8px");
    mouseButton.style("background-color", "#ccc");
    mouseButton.style("color", "#333");
    mouseButton.style("border", "none");
    resetButton = createButton("🔄 Cevapları Eski Yerine Yerleştir");
    resetButton.position(450, height + 20);
    resetButton.mousePressed(resetOptionPositions);
    resetButton.style("font-size", "18px");
    resetButton.style("padding", "8px 16px");
    resetButton.style("border-radius", "8px");
    resetButton.style("background-color", "#28a745");
    resetButton.style("color", "white");
    resetButton.style("border", "none");
    loadQuestion();

}

function loadQuestion() {
  let q = questions[currentQuestion];

  options = q.options.map((opt, i) => {
    if (typeof opt === "string") {
      return {
        label: opt,
        value: opt,
        x: 100 + i * 150,
        y: 300
      };
    } else {
      return {
        image: opt.image,
        value: opt.value,
        x: 100 + i * 150,
        y: 300
      };
    }
  });

  defaultOptionPositions = options.map(opt => ({
    x: opt.x,
    y: opt.y
  }));

  draggedOption = null;
  hoveredOption = null;
  correctStatus = 0;
  nextTimer = 0;
}
soundCooldownUntil = 0;

function draw() {
    background(220);

    // Aynalanmış video görüntüsü
    push();
    translate(width, 0);
    scale(-1, 1);
    image(video, 0, 0, width, height);
    pop();

    drawDropZone();
    drawQuestion();
    drawOptions();
    handleDrag();
    if (currentMode === "gesture") {
        handleDrag(); // your existing hand-tracking logic
    }
    if (correctStatus == 2) {
        fill("green");
        textSize(64);
        textAlign(CENTER, CENTER);
        text("✅ Tebrikler ", width / 2, height / 2);
        // Start timer only after correct sound has played
        if (millis() > correctSoundCooldownUntil - 3000) {
            nextTimer++;
        }

        if (nextTimer > 60) {
            currentQuestion = (currentQuestion + 1) % questions.length;
            loadQuestion();
        }

    } else if (correctStatus == 1) {
        fill("green");
        textSize(64);
        textAlign(CENTER, CENTER);
        text(" ❌ Bir daha dene ", width / 2, height / 2);
    }

}


function drawQuestion() {
  let q = questions[currentQuestion];

  if (q.questionImage) {
    image(questionImages[q.questionImage], width / 2 - 50, 60, 100, 100);
  }

  fill("white");
  textSize(24);
  textAlign(CENTER, CENTER);
  text(q.question, width / 2, 180);
}


function drawDropZone() {
    fill("lightgray");
    rect(dropZone.x, dropZone.y, dropZone.w, dropZone.h);
    fill(0);
    textSize(16);
    textAlign(CENTER, CENTER);
    text("Bırak", dropZone.x + dropZone.w / 2, dropZone.y + dropZone.h / 2);
}

function drawOptions() {
  for (let opt of options) {
    if (opt.image && optionImages[opt.image]) {
      image(optionImages[opt.image], opt.x, opt.y, 80, 80);
    } else if (opt.label) {
      fill(255);
      stroke(0);
      rect(opt.x, opt.y, 80, 80);
      fill(0);
      textSize(32);
      textAlign(CENTER, CENTER);
      text(opt.label, opt.x + 40, opt.y + 40);
    }
  }
}

function handleDrag() {
    if (currentMode == "gesture") {
        if (handLandmarks.length === 0 || correctStatus === 2) return;

        const hand = handLandmarks[0];
        const indexTip = hand[8];
        const x = width - indexTip.x * width;
        const y = indexTip.y * height;

        let newHover = null;
        for (let opt of options) {
            if (dist(x, y, opt.x + 40, opt.y + 40) < 40) {
                newHover = opt;
                break;
            }
        }

        if (newHover !== hoveredOption) {
            hoveredOption = newHover;
            draggedOption = newHover;
        }

        if (!draggedOption) return;

        draggedOption.x = x - 40;
        draggedOption.y = y - 40;

        const optCenterX = draggedOption.x + 40;
        const optCenterY = draggedOption.y + 40;
        const zoneCenterX = dropZone.x + dropZone.w / 2;
        const zoneCenterY = dropZone.y + dropZone.h / 2;
        const d = dist(optCenterX, optCenterY, zoneCenterX, zoneCenterY);

        // 🔍 Tolerans: 3/4 oranında yakınlık yeterli
        const insideZone = d < dropZone.w * 0.35;

        const now = millis();

        if (insideZone) {
            if (draggedOption.value === questions[currentQuestion].answer) {
                if (now > correctSoundCooldownUntil) {
                    correctStatus = 2;
                    correctSound.play();
                    correctSoundCooldownUntil = now + 3000;
                }
            } else {
                if (now > wrongSoundCooldownUntil) {
                    correctStatus = 1;
                    wrongSound.play();
                    wrongSoundCooldownUntil = now + 2000;
                }
            }
        } else {
            if (correctStatus !== 2) {
                correctStatus = 0;
            }
        }
    }
}

function switchMode(mode) {
    currentMode = mode;

    if (mode === "gesture") {
        gestureButton.style("background-color", "#007bff");
        gestureButton.style("color", "white");
        mouseButton.style("background-color", "#ccc");
        mouseButton.style("color", "#333");
    } else {
        mouseButton.style("background-color", "#007bff");
        mouseButton.style("color", "white");
        gestureButton.style("background-color", "#ccc");
        gestureButton.style("color", "#333");
    }
}

function mousePressed() {
    if (currentMode !== "mouse") return;
    for (let opt of options) {
        if (mouseX > opt.x && mouseX < opt.x + 80 && mouseY > opt.y && mouseY < opt.y + 80) {
            draggedOption = opt;
            break;
        }
    }
}



function mouseDragged() {
    if (currentMode !== "mouse" || !draggedOption) return;
    draggedOption.x = mouseX - 40;
    draggedOption.y = mouseY - 40;
}

function mouseReleased() {
    if (currentMode !== "mouse" || !draggedOption) return;

    const optCenterX = draggedOption.x + 40;
    const optCenterY = draggedOption.y + 40;
    const zoneCenterX = dropZone.x + dropZone.w / 2;
    const zoneCenterY = dropZone.y + dropZone.h / 2;
    const d = dist(optCenterX, optCenterY, zoneCenterX, zoneCenterY);
    const insideZone = d < dropZone.w * 0.35;

    const now = millis();
    if (insideZone) {
        if (draggedOption.value === questions[currentQuestion].answer &&
            now > correctSoundCooldownUntil) {
            correctStatus = 2;
            correctSound.play();
            correctSoundCooldownUntil = now + 1000;
        } else if (now > wrongSoundCooldownUntil) {
            correctStatus = 1;
            wrongSound.play();
            wrongSoundCooldownUntil = now + 2000;
        }
    } else if (correctStatus !== 2) {
        correctStatus = 0;
    }

    draggedOption = null;
}


function resetOptionPositions() {
    for (let i = 0; i < options.length; i++) {
        options[i].x = defaultOptionPositions[i].x;
        options[i].y = defaultOptionPositions[i].y;
    }
    draggedOption = null;
    hoveredOption = null;
    correctStatus = 0;
}