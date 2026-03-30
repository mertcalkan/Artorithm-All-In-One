/**
 * SquatTracker - Handles squat specific movement detection and tracking
 * Uses the hip-to-knee distance to detect squat movements
 * Simplified approach without baseline - detects squats based on distance changes
 */
export class SquatTracker {
    constructor(game) {
        this.game = game; // Reference to the main game instance
        
        // Squat tracking variables
        this.squatState = 'standing'; // 'standing', 'squatting'
        this.distanceHistory = [];
        this.ratioHistory = []; // Store hip-to-knee / shoulder distance ratios
        this.historyLength = 10;
        this.squatStartRatio = 0.84; // Ratio threshold for squat start (hip-knee distance relative to shoulder distance)
        this.squatCompleteRatio = 1.16; // Ratio threshold for squat completion
        this.consecutiveFramesRequired = 3;
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.minTimeBetweenStateChanges = 150;
        this.squatStarted = false;
    }

    /**
     * Reset the tracker state (called when game resets)
     */
    reset() {
        this.squatState = 'standing';
        this.distanceHistory = [];
        this.ratioHistory = [];
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.squatStarted = false;
    }

    /**
     * Check if all required landmarks are visible for squat tracking
     * @param {Array} landmarks - Array of pose landmarks from MediaPipe
     * @returns {Object|null} Returns landmark positions if all visible, null otherwise
     */
    _checkLandmarkVisibility(landmarks) {
        const leftShoulder = landmarks[11];
        const rightShoulder = landmarks[12];
        const leftHip = landmarks[23];
        const rightHip = landmarks[24];
        const leftKnee = landmarks[25];
        const rightKnee = landmarks[26];

        // Check visibility of required landmarks - all must be visible
        const requiredLandmarks = [leftShoulder, rightShoulder, leftHip, rightHip, leftKnee, rightKnee];
        if (requiredLandmarks.some(lm => !lm || lm.visibility < 0.6)) {
            return null;
        }

        return {
            leftShoulder,
            rightShoulder,
            leftHip,
            rightHip,
            leftKnee,
            rightKnee
        };
    }

    /**
     * Main tracking method called by the game with pose landmarks
     * @param {Array} landmarks - Array of pose landmarks from MediaPipe
     */
    trackMovement(landmarks) {
        if (!landmarks || landmarks.length === 0) return;

        // Check if all required landmarks are visible
        const visibleLandmarks = this._checkLandmarkVisibility(landmarks);
        if (!visibleLandmarks) {
            return;
        }

        const { leftShoulder, rightShoulder, leftHip, rightHip, leftKnee, rightKnee } = visibleLandmarks;

        // Calculate average positions
        const avgHipY = (leftHip.y + rightHip.y) / 2;
        const avgKneeY = (leftKnee.y + rightKnee.y) / 2;

        // Calculate the hip-to-knee distance
        const hipToKneeDistance = Math.abs(avgHipY - avgKneeY);

        // Calculate shoulder distance (width) for normalization
        const shoulderDistance = Math.sqrt(
            Math.pow(rightShoulder.x - leftShoulder.x, 2) + 
            Math.pow(rightShoulder.y - leftShoulder.y, 2)
        );

        // Calculate the ratio of hip-to-knee distance to shoulder distance
        // This normalizes for distance from camera
        const ratio = shoulderDistance > 0 ? hipToKneeDistance / shoulderDistance : 0;

        // Store distance and ratio history for smoothing
        this.distanceHistory.push(hipToKneeDistance);
        this.ratioHistory.push(ratio);
        
        if (this.distanceHistory.length > this.historyLength) {
            this.distanceHistory.shift();
            this.ratioHistory.shift();
        }

        // Get smoothed values
        const smoothedDistance = this._getSmoothedDistance();
        const smoothedRatio = this._getSmoothedRatio();
        
        // Process the squat state machine using the normalized ratio
        this._processSquatStateMachine(smoothedRatio, smoothedDistance, avgHipY, avgKneeY, shoulderDistance);
    }

    /**
     * Get smoothed distance from history
     * @returns {number} Smoothed distance value
     */
    _getSmoothedDistance() {
        if (this.distanceHistory.length === 0) return 0;
        
        // Use weighted average with more weight on recent values
        let weightedSum = 0;
        let totalWeight = 0;
        
        for (let i = 0; i < this.distanceHistory.length; i++) {
            const weight = i + 1; // More recent values get higher weight
            weightedSum += this.distanceHistory[i] * weight;
            totalWeight += weight;
        }
        
        return weightedSum / totalWeight;
    }

    /**
     * Get smoothed ratio from history
     * @returns {number} Smoothed ratio value
     */
    _getSmoothedRatio() {
        if (this.ratioHistory.length === 0) return 0;
        
        // Use weighted average with more weight on recent values
        let weightedSum = 0;
        let totalWeight = 0;
        
        for (let i = 0; i < this.ratioHistory.length; i++) {
            const weight = i + 1; // More recent values get higher weight
            weightedSum += this.ratioHistory[i] * weight;
            totalWeight += weight;
        }
        
        return weightedSum / totalWeight;
    }

    /**
     * Core squat detection state machine
     * @param {number} smoothedRatio - Smoothed hip-to-knee/shoulder ratio
     * @param {number} smoothedDistance - Smoothed hip-to-knee distance
     * @param {number} avgHipY - Average Y position of hips
     * @param {number} avgKneeY - Average Y position of knees
     * @param {number} shoulderDistance - Current shoulder distance for reference
     */
    _processSquatStateMachine(smoothedRatio, smoothedDistance, avgHipY, avgKneeY, shoulderDistance) {
        const currentTime = Date.now();
        
        // Prevent rapid state changes
        if (currentTime - this.lastStateChange < this.minTimeBetweenStateChanges) return;

        let newState = this.squatState;
        
        switch (this.squatState) {
            case 'standing':
                // Check if user starts squatting (ratio decreases - hips get closer to knees relative to shoulder width)
                if (!this.squatStarted && smoothedRatio < this.squatStartRatio) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'squatting';
                        this.squatStarted = true;
                        this._onSquatStarted(smoothedRatio, smoothedDistance, avgHipY, avgKneeY, shoulderDistance);
                        this.stateFrameCount = 0;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;

            case 'squatting':
                // Check if user stands back up (ratio increases - hips move away from knees relative to shoulder width)
                if (this.squatStarted && smoothedRatio > this.squatCompleteRatio) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'standing';
                        this._onSquatCompleted(smoothedRatio, smoothedDistance, shoulderDistance);
                        this.stateFrameCount = 0;
                        this.squatStarted = false;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;
        }

        // Update state if it changed
        if (newState !== this.squatState) {
            this.squatState = newState;
            this.lastStateChange = currentTime;
        }
    }

    /**
     * Called when a squat is started (ratio decreases - hips close to knees)
     * @param {number} ratio - Current hip-to-knee/shoulder ratio
     * @param {number} distance - Current hip-to-knee distance
     * @param {number} avgHipY - Average Y position of hips
     * @param {number} avgKneeY - Average Y position of knees
     * @param {number} shoulderDistance - Current shoulder distance
     */
    _onSquatStarted(ratio, distance, avgHipY, avgKneeY, shoulderDistance) {
        // Play start sound
        this.game.audioManager.playStartBeep();
        
        // Spawn animal at head position
        const headPosition = this.game.getHeadPosition();
        if (headPosition) {
            this.game.spawnAnimal(headPosition);
        }
        
        console.log(`Squat started! Ratio: ${ratio.toFixed(3)} (threshold: ${this.squatStartRatio})`);
        console.log(`Hip-to-knee distance: ${distance.toFixed(3)}, Shoulder distance: ${shoulderDistance.toFixed(3)}`);
        console.log(`Hips: ${avgHipY.toFixed(3)}, Knees: ${avgKneeY.toFixed(3)}`);
    }

    /**
     * Called when a squat is completed (ratio increases - hips move away from knees)
     * @param {number} ratio - Current hip-to-knee/shoulder ratio
     * @param {number} distance - Current hip-to-knee distance
     * @param {number} shoulderDistance - Current shoulder distance
     */
    _onSquatCompleted(ratio, distance, shoulderDistance) {
        // Increment the exercise counter
        this.game.incrementExerciseCount();
        
        // Play celebration sound
        this.game.audioManager.playCelebrationSound();
        
        // Save the animal
        this.game.saveAnimal();
        
        console.log(`Squat completed! Ratio: ${ratio.toFixed(3)} (threshold: ${this.squatCompleteRatio})`);
        console.log(`Hip-to-knee distance: ${distance.toFixed(3)}, Shoulder distance: ${shoulderDistance.toFixed(3)}`);
        console.log(`Total squats: ${this.game.exerciseCount}`);
    }

    /**
     * Get current tracking state information (for debugging or UI display)
     * @returns {Object} Current state information
     */
    getState() {
        const currentDistance = this.distanceHistory.length > 0 ? this.distanceHistory[this.distanceHistory.length - 1] : 0;
        const currentRatio = this.ratioHistory.length > 0 ? this.ratioHistory[this.ratioHistory.length - 1] : 0;
        
        return {
            state: this.squatState,
            started: this.squatStarted,
            frameCount: this.stateFrameCount,
            historyLength: this.distanceHistory.length,
            currentDistance: currentDistance,
            currentRatio: currentRatio,
            squatStartRatio: this.squatStartRatio,
            squatCompleteRatio: this.squatCompleteRatio
        };
    }

    /**
     * Get the exercise name for this tracker
     * @returns {string} Exercise name
     */
    getExerciseName() {
        return 'squat';
    }

    /**
     * Get tracking statistics (for debugging or analytics)
     * @returns {Object} Tracking statistics
     */
    getStats() {
        const state = this.getState();
        
        return {
            exerciseName: this.getExerciseName(),
            currentState: this.squatState,
            exerciseStarted: this.squatStarted,
            totalCompleted: this.game.exerciseCount,
            distanceSamples: this.distanceHistory.length,
            ratioSamples: this.ratioHistory.length,
            lastStateChange: this.lastStateChange,
            currentDistance: state.currentDistance,
            currentRatio: state.currentRatio,
            squatStartRatio: this.squatStartRatio,
            squatCompleteRatio: this.squatCompleteRatio
        };
    }
}