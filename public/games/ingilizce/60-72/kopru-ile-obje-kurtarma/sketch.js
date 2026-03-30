/*
  Interactive English Object Game
  - Refactored by Gemini for Clean Code & State Management
*/

// ------------------------------------------
// --- Global Variables & Constants
// ------------------------------------------

// ml5.js
let handPose;
let video;
let hands = [];
const THUMB_TIP = 4;
const INDEX_FIGNER_TIP = 8;

// Matter.js
const {
    Engine,
    Body,
    Bodies,
    Composite,
    Constraint,
    Vector,
    Events,
    Query
} = Matter;
let engine;
let bridge;
let num = 10;
let radius = 8;
let length = 20;

// Game Logic
let objectList = {};
let tempImages = {};
let objectImages = {};
let currentObject = null;
let targetObjectName = '';
let isCorrectObjectFalling = false;
let gameState = 'START_SCREEN'; // START_SCREEN, START_TURN, OBJECT_FALLING, CAUGHT_CHECKING, CAUGHT, MISSED
let gameMode = 'camera';
let score = 0;

// Mouse Mode
let mousePoint1 = null;
let mousePoint2 = null;

// UI Elements
let commandDisplay;
let feedbackDisplay;
let instructionOverlay;
let startButton;

// Voice Assistant
let speech;


// ------------------------------------------
// --- p5.js Core Functions
// ------------------------------------------

function preload() {
    objectList = {
        'armchair': 'armchair.jpg',
        'ball': 'ball.png',
        'chair': 'chair.jpg',
        'sofa': 'sofa.png',
        'table': 'table.jpg'
    };

    handPose = ml5.handPose({
        maxHands: 1,
        flipped: true
    });
    for (let name in objectList) {
        let filename = objectList[name];
        tempImages[name] = loadImage(`assets/${filename}`);
    }
}

function setup() {
    createCanvas(800, 600);

    // Setup webcam
    video = createCapture(VIDEO, {
        flipped: true
    });
    video.size(800, 600);
    video.hide();
    handPose.detectStart(video, gotHands);

    // Setup Matter.js
    engine = Engine.create();
    bridge = new Bridge(num, radius, length, 100, 200, 540, 200);

    // Setup UI
    commandDisplay = select('#command-display');
    feedbackDisplay = select('#feedback-display');
    instructionOverlay = select('#instruction-overlay');
    startButton = select('#start-btn');
    startButton.mousePressed(startGame);

    // Setup Mode Buttons
    select('#camera-btn').mousePressed(() => setMode('camera'));
    select('#mouse-btn').mousePressed(() => setMode('mouse'));

    // Setup Voice Assistant
    speech = new p5.Speech();
    speech.setLang('en-US');
    speech.onEnd = () => {}; // Varsayılan onEnd

    // --- Image Masking (Ball creation) ---
    for (let name in tempImages) {
        let img = tempImages[name];
        let size = 90; // Top boyutu
        let pg = createGraphics(size, size);
        pg.ellipse(size / 2, size / 2, size, size);
        pg.drawingContext.globalCompositeOperation = 'source-in';
        pg.imageMode(CENTER);
        pg.image(img, size / 2, size / 2, size, size);
        pg.drawingContext.globalCompositeOperation = 'source-over';
        objectImages[name] = pg;
    }

    // Listen for collisions
    Events.on(engine, 'collisionStart', handleCollisions);
}

function draw() {
    background(220);
    image(video, 0, 0, width, height);
    
    // Don't run game logic if instructions are on-screen
    if (gameState === 'START_SCREEN') {
        return;
    }

    Engine.update(engine);

    // Update bridge position
    if (gameMode === 'camera') {
        updateBridgeFromCamera();
    } else {
        updateBridgeFromMouse();
    }
    bridge.display();

    // Update & check falling object
    if (currentObject) {
        currentObject.display();
        // Check for off-screen only if the ball is in a falling or checking state
        if (gameState === 'OBJECT_FALLING' || gameState === 'CAUGHT_CHECKING') {
            currentObject.checkDone();
        }
    }
}


// ------------------------------------------
// --- Game State Management (The Core Logic)
// ------------------------------------------

/**
 * Hides instructions and starts the first turn.
 */
function startGame() {
    instructionOverlay.hide();
    startNewTurn();
}

/**
 * Resets state, picks a new object, and speaks the command.
 */
function startNewTurn() {
    gameState = 'START_TURN';
    feedbackDisplay.html('');

    let objectNames = Object.keys(objectList);
    targetObjectName = random(objectNames);

    let command = `Hold the ${targetObjectName} on the rope bridge.`;
    commandDisplay.html(command);
    speech.speak(command); 

    // 50/50 chance to drop the correct object or a wrong one
    if (random() < 0.5) {
        isCorrectObjectFalling = true;
        spawnObject(targetObjectName);
    } else {
        isCorrectObjectFalling = false;
        let wrongObjectList = objectNames.filter(objName => objName !== targetObjectName);
        let wrongObjectName = random(wrongObjectList);
        spawnObject(wrongObjectName);
    }
}

/**
 * Creates a new GameObject and sets the game state to 'FALLING'.
 */
function spawnObject(name) {
    if (currentObject) {
        currentObject.remove();
    }
    let img = objectImages[name];
    currentObject = new GameObject(name, img);
    gameState = 'OBJECT_FALLING';
}

/**
 * Called by Matter.js on collision. Triggers the 4-second validation.
 */
function handleCollisions(event) {
    // Only trigger if an object is falling (prevents multiple triggers)
    if (gameState !== 'OBJECT_FALLING' || !currentObject) return;

    let pairs = event.pairs;
    for (let i = 0; i < pairs.length; i++) {
        let bodyA = pairs[i].bodyA;
        let bodyB = pairs[i].bodyB;
        let objectBody = currentObject.body;
        let bridgeBodies = bridge.bodies;

        if ((bridgeBodies.includes(bodyA) && bodyB === objectBody) ||
            (bridgeBodies.includes(bodyB) && bodyA === objectBody)) {

            // 1. Set state to 'CHECKING'. This stops handleCollisions
            //    from firing again and allows handleMiss to work correctly.
            gameState = 'CAUGHT_CHECKING';

            // 2. Do NOT freeze the ball. Let physics continue.

            // 3. Wait 4 seconds, then check if the ball is still on the bridge.
            setTimeout(validateCatch, 4000); 

            break; // Collision found, stop looping
        }
    }
}

/**
 * Runs 4 seconds after collision to see if the ball is still on the bridge.
 */
function validateCatch() {
    // If the ball fell off and handleMiss was already called, gameState
    // will be 'MISSED', so this function will do nothing.
    if (gameState !== 'CAUGHT_CHECKING' || !currentObject) {
        return;
    }

    // Check: Is the object *still* colliding with the bridge?
    let collision = Query.collides(currentObject.body, bridge.bodies);

    if (collision.length > 0) {
        // YES: Ball is still on the bridge. Success!
        // Freeze it now so it doesn't roll away during feedback.
        Body.setStatic(currentObject.body, true);
        processCatch();
    } else {
        // NO: Ball bounced off and is gone (or will be soon).
        // Treat this as a miss.
        handleMiss();
    }
}

/**
 * Called by validateCatch on SUCCESS. Decides feedback and calls endTurn.
 */
function processCatch() {
    if (gameState !== 'CAUGHT_CHECKING') return; // Should not happen, but safe check
    gameState = 'CAUGHT';

    let feedback;
    if (isCorrectObjectFalling) {
        feedback = "Great job!";
        score++;
    } else {
        feedback = "You held the wrong object.";
    }
    
    // Pass the feedback to the centralized endTurn function
    endTurn(feedback);
}

/**
 * Called on FAILURE (ball off-screen or failed validateCatch).
 * Decides feedback and calls endTurn.
 */
function handleMiss() {
    // Only run if the ball is 'FALLING' or 'CHECKING'
    if (gameState !== 'OBJECT_FALLING' && gameState !== 'CAUGHT_CHECKING') return;

    let feedback;
    
    if (isCorrectObjectFalling) {
        // You missed the CORRECT object (bad)
        feedback = "Oops, you missed.";
    } else {
        // You let the WRONG object fall (good)
        feedback = "Good, you let the wrong object fall.";
        score++;
    }

    gameState = 'MISSED'; // Set final state
    
    // Pass the feedback to the centralized endTurn function
    endTurn(feedback);
}

/**
 * *** YENİ TEMİZ FONKSİYON ***
 * Handles all turn-ending logic: UI, speech, timers, and starting the next turn.
 */
function endTurn(feedback) {
    // 1. Update UI
    feedbackDisplay.html(feedback);

    // 2. Set the speech callback
    speech.onEnd = () => {
        // 3. After speech ends, wait 1.5 seconds
        setTimeout(() => {
            // 4. Clean up the old object
            if (currentObject) {
                currentObject.remove();
                currentObject = null;
            }
            // 5. Start the next turn
            startNewTurn();
            
            // 6. Reset the callback to prevent old triggers
            speech.onEnd = () => {};
        }, 1500); 
    };
    
    // 3. Speak the feedback (which triggers onEnd when done)
    speech.speak(feedback);
}


// ------------------------------------------
// --- Input Controllers (Hand & Mouse)
// ------------------------------------------

/**
 * Callback function for when handPose outputs data.
 */
function gotHands(results) {
    hands = results;
}

/**
 * Switches between camera and mouse control modes.
 */
function setMode(mode) {
    gameMode = mode;
    if (mode === 'mouse') {
        mousePoint1 = null;
        mousePoint2 = null;
        feedbackDisplay.html('Click two points to create a bridge.');
    } else {
        feedbackDisplay.html('Use your thumb and index finger.');
    }
}

/**
 * Updates the bridge position based on hand tracking.
 */
function updateBridgeFromCamera() {
    if (hands.length > 0) {
        let thumb = hands[0].keypoints[THUMB_TIP];
        let index = hands[0].keypoints[INDEX_FIGNER_TIP];
        fill(0, 255, 0, 150);
        noStroke();
        circle(thumb.x, thumb.y, 15);
        circle(index.x, index.y, 15);
        Body.setPosition(bridge.bodies[0], { x: thumb.x, y: thumb.y });
        Body.setPosition(bridge.bodies[bridge.bodies.length - 1], { x: index.x, y: index.y });
    }
}

/**
 * Updates the bridge position based on mouse clicks.
 */
function updateBridgeFromMouse() {
    // Draw visual cues for mouse mode
    if (mousePoint1) {
        fill(0, 255, 0, 150); noStroke();
        circle(mousePoint1.x, mousePoint1.y, 15);
    }
    if (mousePoint2) {
        fill(0, 255, 0, 150); noStroke();
        circle(mousePoint2.x, mousePoint2.y, 15);
    }
}

/**
 * p5.js mousePressed event for mouse mode.
 */
function mousePressed() {
    if (gameMode === 'mouse' && mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height) {
        if (!mousePoint1) {
            mousePoint1 = { x: mouseX, y: mouseY };
            mousePoint2 = null;
            feedbackDisplay.html('Click the second point.');
        } else {
            mousePoint2 = { x: mouseX, y: mouseY };
            Body.setPosition(bridge.bodies[0], mousePoint1);
            Body.setPosition(bridge.bodies[bridge.bodies.length - 1], mousePoint2);
            mousePoint1 = null;
            feedbackDisplay.html('Click to set the first point.');
        }
    }
}