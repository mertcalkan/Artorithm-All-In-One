/**
 * ChinUpTracker - Handles chin-up specific movement detection and tracking
 * This class can be used as a template for other exercise trackers
 */
export class ChinUpTracker {
    constructor(game) {
        this.game = game; // Reference to the main game instance
        
        // Chin-up tracking variables
        this.chinUpState = 'hanging'; // 'hanging', 'pulling'
        this.headPositionHistory = [];
        this.handPositionHistory = [];
        this.historyLength = 10;
        this.completeThreshold = 0.04;
        this.consecutiveFramesRequired = 2;
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.minTimeBetweenStateChanges = 100;
        this.chinUpStarted = false;
    }

    /**
     * Reset the tracker state (called when game resets)
     */
    reset() {
        this.chinUpState = 'hanging';
        this.headPositionHistory = [];
        this.handPositionHistory = [];
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.chinUpStarted = false;
    }

    /**
     * Main tracking method called by the game with pose landmarks
     * @param {Array} landmarks - Array of pose landmarks from MediaPipe
     */
    trackMovement(landmarks) {
        if (!landmarks || landmarks.length === 0) return;

        const nose = landmarks[0];
        const leftElbow = landmarks[13];
        const rightElbow = landmarks[14];
        const leftWrist = landmarks[15];
        const rightWrist = landmarks[16];

        // Check visibility of required landmarks
        if ([nose, leftElbow, rightElbow, leftWrist, rightWrist].some(lm => lm.visibility < 0.5)) {
            return;
        }

        const headY = nose.y;
        const avgElbowY = (leftElbow.y + rightElbow.y) / 2;
        const avgWristY = (leftWrist.y + rightWrist.y) / 2;

        // Store position history for smoothing and analysis
        this.headPositionHistory.push(headY);
        this.handPositionHistory.push(avgElbowY);
        
        if (this.headPositionHistory.length > this.historyLength) {
            this.headPositionHistory.shift();
            this.handPositionHistory.shift();
        }

        // Process the chin-up state machine
        this._processChinUpStateMachine(headY, avgElbowY, avgWristY);
    }

    /**
     * Core chin-up detection state machine
     * @param {number} headY - Y position of the head (nose)
     * @param {number} avgElbowY - Average Y position of both elbows
     * @param {number} avgWristY - Average Y position of both wrists
     */
    _processChinUpStateMachine(headY, avgElbowY, avgWristY) {
        const currentTime = Date.now();
        
        // Prevent rapid state changes
        if (currentTime - this.lastStateChange < this.minTimeBetweenStateChanges) return;

        let newState = this.chinUpState;
        const finalStartThreshold = -0.02; // Threshold for detecting start of chin-up
        
        switch (this.chinUpState) {
            case 'hanging':
                // Check if user starts pulling up (head moves above elbows)
                if (!this.chinUpStarted && headY > avgElbowY + finalStartThreshold) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'pulling';
                        this.chinUpStarted = true;
                        this._onChinUpStarted(headY, avgElbowY);
                        this.stateFrameCount = 0;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;

            case 'pulling':
                // Check if user completes chin-up (head reaches wrist level)
                if (this.chinUpStarted && headY <= avgWristY + this.completeThreshold) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'hanging';
                        this._onChinUpCompleted();
                        this.stateFrameCount = 0;
                        this.chinUpStarted = false;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;
        }

        // Update state if it changed
        if (newState !== this.chinUpState) {
            this.chinUpState = newState;
            this.lastStateChange = currentTime;
        }
    }

    /**
     * Called when a chin-up is started (head moves above elbows)
     * @param {number} headY - Current head Y position
     * @param {number} avgElbowY - Current average elbow Y position
     */
    _onChinUpStarted(headY, avgElbowY) {
        // Play start sound
        this.game.audioManager.playStartBeep();
        
        // Spawn animal at head position
        const headPosition = this.game.getHeadPosition();
        if (headPosition) {
            this.game.spawnAnimal(headPosition);
        }
        
        console.log(`Chin-up started! Head: ${headY.toFixed(3)}, Elbows: ${avgElbowY.toFixed(3)}`);
    }

    /**
     * Called when a chin-up is completed (head reaches wrist level)
     */
    _onChinUpCompleted() {
        // Increment the exercise counter
        this.game.incrementExerciseCount();
        
        // Play celebration sound
        this.game.audioManager.playCelebrationSound();
        
        // Save the animal
        this.game.saveAnimal();
        
        console.log(`Chin-up completed! Total: ${this.game.exerciseCount}`);
    }

    /**
     * Get current tracking state information (for debugging or UI display)
     * @returns {Object} Current state information
     */
    getState() {
        return {
            state: this.chinUpState,
            started: this.chinUpStarted,
            frameCount: this.stateFrameCount,
            historyLength: this.headPositionHistory.length
        };
    }

    /**
     * Get the exercise name for this tracker
     * @returns {string} Exercise name
     */
    getExerciseName() {
        return 'chin-up';
    }

    /**
     * Get tracking statistics (for debugging or analytics)
     * @returns {Object} Tracking statistics
     */
    getStats() {
        return {
            exerciseName: this.getExerciseName(),
            currentState: this.chinUpState,
            exerciseStarted: this.chinUpStarted,
            totalCompleted: this.game.exerciseCount,
            headPositionSamples: this.headPositionHistory.length,
            lastStateChange: this.lastStateChange
        };
    }
}