import * as THREE from 'three';

/**
 * CurlTracker - Handles dumbbell curl specific movement detection and tracking
 * Supports tracking both arms simultaneously for independent curl detection
 */
export class CurlTracker {
    constructor(game) {
        this.game = game; // Reference to the main game instance
        
        // Two-arm tracking system
        this.leftArm = this._createArmTracker('left');
        this.rightArm = this._createArmTracker('right');
        
        this.historyLength = 8;
        this.consecutiveFramesRequired = 3;
        this.minTimeBetweenStateChanges = 200;
        
        // Global curl tracking
        this.totalCurls = 0;
    }

    /**
     * Create a tracker object for an individual arm
     * @param {string} side - 'left' or 'right'
     * @returns {Object} Arm tracker object
     */
    _createArmTracker(side) {
        return {
            side,
            state: 'extended', // 'extended', 'curling'
            wristPositionHistory: [],
            elbowPositionHistory: [],
            shoulderPositionHistory: [],
            stateFrameCount: 0,
            lastStateChange: Date.now(),
            curlStarted: false,
            currentAnimal: null, // Animal attached to this arm
            currentAnimalData: null // Wandering animal data for this arm
        };
    }

    /**
     * Reset the tracker state (called when game resets)
     */
    reset() {
        this.leftArm = this._createArmTracker('left');
        this.rightArm = this._createArmTracker('right');
        this.totalCurls = 0;
        
        // Clear any animals attached to arms
        this._clearArmAnimals();
    }

    /**
     * Clear animals attached to arms
     */
    _clearArmAnimals() {
        [this.leftArm, this.rightArm].forEach(arm => {
            if (arm.currentAnimal && arm.currentAnimalData) {
                this.game._returnAnimalToWandering(arm.currentAnimalData, arm.currentAnimal);
                arm.currentAnimal = null;
                arm.currentAnimalData = null;
            }
        });
    }

    /**
     * Get wrist position for a specific arm
     * @param {string} side - 'left' or 'right'
     * @param {Array} landmarks - MediaPipe landmarks
     * @returns {THREE.Vector3|null} Wrist position or null
     */
    getWristPosition(side, landmarks) {
        if (!landmarks || landmarks.length === 0) return null;
        
        const wristIndex = side === 'left' ? 15 : 16;
        const wrist = landmarks[wristIndex];
        
        if (!wrist || wrist.visibility < 0.5) return null;
        
        const videoParams = this.game._getVisibleVideoParameters();
        if (!videoParams) return null;
        
        const { clientWidth: canvasWidth, clientHeight: canvasHeight } = this.game.renderDiv;
        const lmOriginalX = wrist.x * videoParams.videoNaturalWidth;
        const lmOriginalY = wrist.y * videoParams.videoNaturalHeight;
        const normX_visible = (lmOriginalX - videoParams.offsetX) / videoParams.visibleWidth;
        const normY_visible = (lmOriginalY - videoParams.offsetY) / videoParams.visibleHeight;
        const x = (1 - normX_visible) * canvasWidth - canvasWidth / 2;
        const y = (1 - normY_visible) * canvasHeight - canvasHeight / 2;
        
        return new THREE.Vector3(x, y, 1);
    }

    /**
     * Check if required landmarks are visible for a specific arm
     * @param {Array} landmarks - Array of pose landmarks from MediaPipe
     * @param {string} side - 'left' or 'right'
     * @returns {Object|null} Returns arm data if tracking conditions are met
     */
    _checkArmLandmarkVisibility(landmarks, side) {
        const shoulderIndex = side === 'left' ? 11 : 12;
        const elbowIndex = side === 'left' ? 13 : 14;
        const wristIndex = side === 'left' ? 15 : 16;
        
        const shoulder = landmarks[shoulderIndex];
        const elbow = landmarks[elbowIndex];
        const wrist = landmarks[wristIndex];

        // Check basic visibility
        if (!shoulder || !elbow || !wrist || 
            [shoulder, elbow, wrist].some(lm => lm.visibility < 0.6)) {
            return null;
        }

        return this._calculateArmMetrics(wrist, elbow, shoulder, side);
    }

    /**
     * Calculate metrics for an arm
     * @param {Object} wrist - Wrist landmark
     * @param {Object} elbow - Elbow landmark  
     * @param {Object} shoulder - Shoulder landmark
     * @param {string} armSide - 'left' or 'right'
     * @returns {Object} Arm metrics
     */
    _calculateArmMetrics(wrist, elbow, shoulder, armSide) {
        // Calculate distances
        const wristElbowDistance = Math.sqrt(
            Math.pow(wrist.x - elbow.x, 2) + 
            Math.pow(wrist.y - elbow.y, 2)
        );
        
        const elbowShoulderDistance = Math.sqrt(
            Math.pow(elbow.x - shoulder.x, 2) + 
            Math.pow(elbow.y - shoulder.y, 2)
        );

        // Calculate ratio of wrist-elbow to elbow-shoulder distance
        const wristElbowRatio = elbowShoulderDistance > 0 ? wristElbowDistance / elbowShoulderDistance : 0;

        // Calculate vertical positions relative to each other
        const wristBelowElbow = wrist.y > elbow.y; // Higher y = lower on screen
        const wristNearShoulder = Math.abs(wrist.y - shoulder.y) < 0.06; // Threshold for "near shoulder height"

        return {
            armSide,
            wrist,
            elbow,
            shoulder,
            wristElbowDistance,
            elbowShoulderDistance,
            wristElbowRatio,
            wristBelowElbow,
            wristNearShoulder,
            wristY: wrist.y,
            elbowY: elbow.y,
            shoulderY: shoulder.y
        };
    }

    /**
     * Main tracking method called by the game with pose landmarks
     * @param {Array} landmarks - Array of pose landmarks from MediaPipe
     */
    trackMovement(landmarks) {
        if (!landmarks || landmarks.length === 0) return;

        // Track both arms independently
        this._trackArm(landmarks, this.leftArm);
        this._trackArm(landmarks, this.rightArm);
        
        // Update animal positions for both arms
        this._updateArmAnimals(landmarks);
    }

    /**
     * Track movement for a specific arm
     * @param {Array} landmarks - MediaPipe landmarks
     * @param {Object} armTracker - Arm tracker object
     */
    _trackArm(landmarks, armTracker) {
        // Check landmark visibility for this arm
        const armData = this._checkArmLandmarkVisibility(landmarks, armTracker.side);
        if (!armData) {
            return;
        }

        // Store position history for smoothing
        armTracker.wristPositionHistory.push(armData.wristY);
        armTracker.elbowPositionHistory.push(armData.elbowY);
        armTracker.shoulderPositionHistory.push(armData.shoulderY);
        
        if (armTracker.wristPositionHistory.length > this.historyLength) {
            armTracker.wristPositionHistory.shift();
            armTracker.elbowPositionHistory.shift();
            armTracker.shoulderPositionHistory.shift();
        }

        // Process the curl state machine for this arm
        this._processCurlStateMachine(armData, armTracker);
    }

    /**
     * Update animal positions for both arms
     * @param {Array} landmarks - MediaPipe landmarks
     */
    _updateArmAnimals(landmarks) {
        [this.leftArm, this.rightArm].forEach(arm => {
            if (arm.currentAnimal) {
                const wristPosition = this.getWristPosition(arm.side, landmarks);
                if (wristPosition) {
                    // Position animal at wrist with slight offset
                    const offset = this.game.config.animalScale * 0.6;
                    arm.currentAnimal.position.x = wristPosition.x;
                    arm.currentAnimal.position.y = wristPosition.y + offset;
                    arm.currentAnimal.position.z = 10;
                }
            }
        });
    }

    /**
     * Core curl detection state machine for a specific arm
     * @param {Object} armData - Current arm metrics and positions
     * @param {Object} armTracker - Arm tracker object
     */
    _processCurlStateMachine(armData, armTracker) {
        const currentTime = Date.now();
        
        // Prevent rapid state changes
        if (currentTime - armTracker.lastStateChange < this.minTimeBetweenStateChanges) return;

        let newState = armTracker.state;
        
        switch (armTracker.state) {
            case 'extended':
                // Check if user starts curling
                // Start condition: wrist below elbow AND wrist-elbow distance >= elbow-shoulder distance
                if (!armTracker.curlStarted && 
                    armData.wristBelowElbow && 
                    armData.wristElbowRatio >= 0.75) { // Threshold for arm extension
                    
                    armTracker.stateFrameCount++;
                    if (armTracker.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'curling';
                        armTracker.curlStarted = true;
                        this._onCurlStarted(armData, armTracker);
                        armTracker.stateFrameCount = 0;
                    }
                } else {
                    armTracker.stateFrameCount = 0;
                }
                break;

            case 'curling':
                // Check if user completes curl
                // End condition: wrist moves up nearly to shoulder height
                if (armTracker.curlStarted && armData.wristNearShoulder) {
                    armTracker.stateFrameCount++;
                    if (armTracker.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'extended';
                        this._onCurlCompleted(armData, armTracker);
                        armTracker.stateFrameCount = 0;
                        armTracker.curlStarted = false;
                    }
                } else {
                    armTracker.stateFrameCount = 0;
                }
                break;
        }

        // Update state if it changed
        if (newState !== armTracker.state) {
            armTracker.state = newState;
            armTracker.lastStateChange = currentTime;
        }
    }

    /**
     * Called when a curl is started on a specific arm
     * @param {Object} armData - Current arm data
     * @param {Object} armTracker - Arm tracker object
     */
    _onCurlStarted(armData, armTracker) {
        // Play start sound
        this.game.audioManager.playStartBeep();
        
        // Spawn animal at wrist position for this arm
        const wristPosition = this.getWristPosition(armTracker.side, this.game.poses[0]?.landmarks);
        if (wristPosition) {
            this._spawnAnimalForArm(wristPosition, armTracker);
        }
        
        console.log(`Curl started with ${armData.armSide} arm!`);
        console.log(`Wrist: ${armData.wristY.toFixed(3)}, Elbow: ${armData.elbowY.toFixed(3)}, Shoulder: ${armData.shoulderY.toFixed(3)}`);
        console.log(`Wrist-Elbow ratio: ${armData.wristElbowRatio.toFixed(3)}`);
    }

    /**
     * Spawn an animal for a specific arm
     * @param {THREE.Vector3} wristPosition - Wrist position
     * @param {Object} armTracker - Arm tracker object
     */
    _spawnAnimalForArm(wristPosition, armTracker) {
        if (armTracker.currentAnimal) return; // Already has an animal
        
        const availableAnimals = this.game.wanderingAnimals.filter(animal => animal.isAvailable);
        if (availableAnimals.length === 0) return;
        
        const selectedAnimal = availableAnimals[Math.floor(Math.random() * availableAnimals.length)];
        selectedAnimal.isAvailable = false;
        
        // Create animal sprite for this arm
        const sprite = selectedAnimal.sprite;
        sprite.scale.set(this.game.config.animalScale, this.game.config.animalScale, 1);
        
        // Position at wrist with offset
        const offset = this.game.config.animalScale * 0.6;
        sprite.position.set(wristPosition.x, wristPosition.y + offset, 10);
        
        armTracker.currentAnimal = sprite;
        armTracker.currentAnimalData = selectedAnimal;
    }

    /**
     * Called when a curl is completed on a specific arm
     * @param {Object} armData - Current arm data
     * @param {Object} armTracker - Arm tracker object
     */
    _onCurlCompleted(armData, armTracker) {
        // Increment the exercise counter
        this.game.incrementExerciseCount();
        this.totalCurls++;
        
        // Play celebration sound
        this.game.audioManager.playCelebrationSound();
        
        // Save the animal from this arm
        this._saveAnimalFromArm(armTracker);
        
        console.log(`Curl completed with ${armData.armSide} arm! Total: ${this.game.exerciseCount}`);
        console.log(`Final wrist position: ${armData.wristY.toFixed(3)}, Shoulder: ${armData.shoulderY.toFixed(3)}`);
    }

    /**
     * Save animal from a specific arm
     * @param {Object} armTracker - Arm tracker object
     */
    _saveAnimalFromArm(armTracker) {
        if (!armTracker.currentAnimal || !armTracker.currentAnimalData) return;
        
        const animalToSave = armTracker.currentAnimal;
        const animalData = armTracker.currentAnimalData;
        
        // Calculate target position for saved animals
        const { clientWidth: width, clientHeight: height } = this.game.renderDiv;
        const targetArea = { right: width / 2, left: width / 2 - 300, top: height / 2 - 50, bottom: height / 2 - 200 };
        
        const margin = 10;
        const spacing = 50;
        const animalsPerRow = Math.floor((targetArea.right - targetArea.left - margin * 2) / spacing);
        const animalIndex = this.game.savedAnimals.length;
        const row = Math.floor(animalIndex / animalsPerRow);
        const col = animalIndex % animalsPerRow;
        
        const targetX = targetArea.left + margin + (col * spacing);
        const targetY = targetArea.top - margin - (row * spacing);
        
        const savedAnimal = {
            sprite: animalToSave,
            targetPosition: { x: targetX, y: targetY, z: 40 },
            isMoving: true,
            startTime: Date.now(),
            startPosition: animalToSave.position.clone(),
            wanderingAnimalData: animalData,
            animationDuration: 2000
        };
        
        this.game.savedAnimals.push(savedAnimal);
        
        // Clear from arm tracker
        armTracker.currentAnimal = null;
        armTracker.currentAnimalData = null;
        
        // Clean up old saved animals
        if (this.game.savedAnimals.length > this.game.config.maxSavedAnimalsVisible) {
            const oldAnimal = this.game.savedAnimals.shift();
            oldAnimal.wanderingAnimalData ? 
                this.game._returnAnimalToWandering(oldAnimal.wanderingAnimalData, oldAnimal.sprite) :
                this.game._disposeAnimalSprite(oldAnimal.sprite);
        }
    }

    /**
     * Get current tracking state information (for debugging or UI display)
     * @returns {Object} Current state information
     */
    getState() {
        return {
            leftArm: {
                state: this.leftArm.state,
                started: this.leftArm.curlStarted,
                frameCount: this.leftArm.stateFrameCount,
                historyLength: this.leftArm.wristPositionHistory.length,
                hasAnimal: !!this.leftArm.currentAnimal
            },
            rightArm: {
                state: this.rightArm.state,
                started: this.rightArm.curlStarted,
                frameCount: this.rightArm.stateFrameCount,
                historyLength: this.rightArm.wristPositionHistory.length,
                hasAnimal: !!this.rightArm.currentAnimal
            },
            totalCurls: this.totalCurls
        };
    }

    /**
     * Get the exercise name for this tracker
     * @returns {string} Exercise name
     */
    getExerciseName() {
        return 'curl';
    }

    /**
     * Get tracking statistics (for debugging or analytics)
     * @returns {Object} Tracking statistics
     */
    getStats() {
        return {
            exerciseName: this.getExerciseName(),
            leftArmState: this.leftArm.state,
            rightArmState: this.rightArm.state,
            totalCompleted: this.game.exerciseCount,
            totalCurls: this.totalCurls,
            leftArmSamples: this.leftArm.wristPositionHistory.length,
            rightArmSamples: this.rightArm.wristPositionHistory.length
        };
    }
}