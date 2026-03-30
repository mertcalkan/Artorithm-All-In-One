import * as THREE from 'three';
import { Game } from './game.js';
import { PoseTracker } from './poseTracker.js';

// Get the render target
const renderDiv = document.getElementById('renderDiv');

// --- UI Elements ---
// Create container for instructions and camera view
const uiContainer = document.createElement('div');
uiContainer.className = 'ui-container hidden'; // Start hidden
renderDiv.appendChild(uiContainer);

// Create the dynamic instruction text box
const instructionTextElement = document.createElement('div');
instructionTextElement.id = 'instruction-text';
instructionTextElement.className = 'text-box';
renderDiv.appendChild(instructionTextElement);

// --- Start Screen ---
const startScreenContainer = document.createElement('div');
startScreenContainer.className = 'start-screen';
renderDiv.appendChild(startScreenContainer);

const startTitle = document.createElement('h2');
startTitle.textContent = 'Yerler Lav';
startTitle.className = 'start-title';
startScreenContainer.appendChild(startTitle);

const startInstructions = document.createElement('p');
startInstructions.className = 'start-instructions';
startInstructions.innerHTML = `
    📸 Kamera erişimine izin verin<br/>
    🧍 Geriye doğru durun<br/>
    🤸 Sola/sağa hareket edin veya zıplayın!<br/>
    ♨️ Lavlardan kaçının<br/>
    🏎️ Oyun ilerledikçe hızlanır
`;
startScreenContainer.appendChild(startInstructions);

const startStatusText = document.createElement('p');
startStatusText.textContent = 'Başlatılıyor - Lütfen bekleyin...';
startStatusText.className = 'start-status';
startScreenContainer.appendChild(startStatusText);

const startButton = document.createElement('button');
startButton.textContent = 'Oyuna Başla';
startButton.className = 'game-button start-button';
startButton.disabled = true;
startScreenContainer.appendChild(startButton);

// Game Over Screen container (initially hidden)
const gameOverContainer = document.createElement('div');
gameOverContainer.className = 'game-over-screen';
renderDiv.appendChild(gameOverContainer);

const gameOverText = document.createElement('h2');
gameOverText.textContent = 'Oyun Bitti!';
gameOverText.className = 'game-over-title';
gameOverContainer.appendChild(gameOverText);

const finalScoreText = document.createElement('p');
finalScoreText.className = 'final-score';
gameOverContainer.appendChild(finalScoreText);

const restartButton = document.createElement('button');
restartButton.textContent = 'Yeniden Başlat';
restartButton.className = 'game-button restart-button';
gameOverContainer.appendChild(restartButton);

const scoreElement = document.createElement('span');
scoreElement.textContent = 'Skor: 0';
scoreElement.className = 'score-element';

const videoElement = document.createElement('video');
videoElement.className = 'video-element';
videoElement.autoplay = true;
videoElement.playsInline = true;
uiContainer.appendChild(videoElement);

// --- Score Container Setup ---
const scoreContainer = document.createElement('div');
scoreContainer.className = 'score-container hidden'; // Start hidden
renderDiv.appendChild(scoreContainer);
scoreContainer.appendChild(scoreElement);

// --- Initialization ---
let game = null;
let poseTracker = null;

// Variables for pose-based jump detection
let restingShoulderY = null;
const JUMP_DETECTION_THRESHOLD = 0.06;
let poseJumpCooldownTimer = 0;
const POSE_JUMP_COOLDOWN = 0.7;

// Function to show game instruction messages
function showInstructionMessage(message, duration) {
    if (!instructionTextElement) return;
    
    if (window.instructionTimeout) {
        clearTimeout(window.instructionTimeout);
    }
    
    instructionTextElement.textContent = message;
    instructionTextElement.classList.add('visible');
    
    window.instructionTimeout = setTimeout(() => {
        instructionTextElement.classList.remove('visible');
    }, duration);
}

async function initializeGame() {
    try {
        startStatusText.textContent = 'Kamera ve poz algılama ayarlanıyor... Lütfen kamera erişimine izin verin.';
        showInstructionMessage("kamera ve poz algılama başlatılıyor...", 3000); // Translated
        
        poseTracker = new PoseTracker(videoElement, handlePoseUpdate);
        await poseTracker.initialize();
        
        startStatusText.textContent = 'Hazır!';
        startButton.disabled = false;
    } catch (error) {
        console.error("Initialization failed:", error);
        startStatusText.textContent = `Hata: ${error.message}. Lütfen sayfayı yenileyin.`;
        showInstructionMessage("kamera bağlantı hatası!", 5000); // Translated
        
        startButton.disabled = true;
        startButton.textContent = 'Hata';
        if (game) game.stop();
    }
}

// --- Keyboard Controls ---
function handleKeyDown(event) {
    if (game && game.isRunning()) {
        switch(event.key) {
            case 'ArrowLeft':
            case 'a':
                const currentLaneLeft = game.getPlayer().targetLane;
                game.getPlayer().setTargetLane(currentLaneLeft - 1);
                showInstructionMessage("hareket et!", 1500); // Translated
                break;
            case 'ArrowRight':
            case 'd':
                const currentLaneRight = game.getPlayer().targetLane;
                game.getPlayer().setTargetLane(currentLaneRight + 1);
                showInstructionMessage("hareket et!", 1500); // Translated
                break;
        }
    }
}

function handlePoseUpdate(normX, normShoulderY) {
    if (game && game.isRunning()) {
        const player = game.getPlayer();
        if (!player) return;
        
        // --- Horizontal Lane Switching ---
        const mirroredNormX = 1.0 - normX;
        if (mirroredNormX < 0.35) {
            player.setTargetLane(0);
        } else if (mirroredNormX > 0.65) {
            player.setTargetLane(2);
        } else {
            player.setTargetLane(1);
        }
        
        // --- Vertical Jump Detection ---
        if (poseJumpCooldownTimer > 0) {
            poseJumpCooldownTimer -= 1 / 60;
        }
        
        if (restingShoulderY === null && normShoulderY > 0 && normShoulderY < 1) {
            restingShoulderY = normShoulderY;
            console.log("Resting shoulder Y established:", restingShoulderY.toFixed(2));
        }
        
        if (restingShoulderY !== null && poseJumpCooldownTimer <= 0) {
            const yDifference = restingShoulderY - normShoulderY;
            if (yDifference > JUMP_DETECTION_THRESHOLD) {
                player.jump();
                showInstructionMessage("zıpla!", 1000); // Translated
                poseJumpCooldownTimer = POSE_JUMP_COOLDOWN;
                restingShoulderY = normShoulderY + JUMP_DETECTION_THRESHOLD * 0.5;
            } else if (normShoulderY > restingShoulderY + JUMP_DETECTION_THRESHOLD * 0.5 && !player.isJumping) {
                restingShoulderY = restingShoulderY * 0.99 + normShoulderY * 0.01;
            }
        }
    }
}

function updateScoreDisplay(score) {
    scoreElement.innerHTML = `Skor:<br>${score}`;
}

function showGameOverScreen(finalScore) {
    finalScoreText.textContent = `Final Skoru: ${Math.floor(finalScore)}`;
    gameOverContainer.classList.remove('hidden');
    gameOverContainer.classList.add('visible');
    uiContainer.classList.add('hidden');
    scoreContainer.classList.add('hidden');
    
    console.log("Game over screen shown with score:", Math.floor(finalScore));
}

function hideGameOverScreen() {
    gameOverContainer.classList.add('hidden');
    gameOverContainer.classList.remove('visible');
    uiContainer.classList.remove('hidden');
    scoreContainer.classList.remove('hidden');
}

function resetGameSession() {
    // Reset pose tracking variables
    restingShoulderY = null;
    poseJumpCooldownTimer = 0;
    
    // Reset score display to 0 immediately
    updateScoreDisplay(0);
    
    console.log("Game session reset");
}

// Restart Button Logic
restartButton.addEventListener('click', () => {
    console.log("Restart button clicked");
    
    if (game) {
        // Disable restart button temporarily to prevent double-clicks
        restartButton.disabled = true;
        restartButton.textContent = 'Yeniden Başlatılıyor...';
        
        // Stop current game completely
        game.stop();
        
        // Wait a brief moment to ensure everything is stopped
        setTimeout(() => {
            // Hide game over screen and show game UI
            hideGameOverScreen();
            
            // Reset session variables
            resetGameSession();
            
            // Start new game
            game.start();
            
            // Re-enable restart button
            restartButton.disabled = false;
            restartButton.textContent = 'Yeniden Başlat';
            
            console.log("Game restarted successfully");
        }, 100); // Short delay to ensure cleanup
    }
});

// Start Button Logic
startButton.addEventListener('click', () => {
    console.log("Start button clicked");
    
    startScreenContainer.classList.add('hidden');
    uiContainer.classList.remove('hidden');
    scoreContainer.classList.remove('hidden');
    
    // Create new game instance
    game = new Game(renderDiv, updateScoreDisplay, showGameOverScreen);
    
    // Reset session and start game
    resetGameSession();
    game.start();
    
    // Show start instruction
    showInstructionMessage("♨️ Lavlardan kaçının", 2000); // Translated and fixed positioning via CSS
    
    hideGameOverScreen();
});

// Start initialization
initializeGame();

// Add keyboard listener
window.addEventListener('keydown', handleKeyDown);