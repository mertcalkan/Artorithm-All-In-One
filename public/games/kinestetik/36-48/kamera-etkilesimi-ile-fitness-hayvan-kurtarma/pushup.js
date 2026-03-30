/**
 * PushUpTracker - Improved push-up detection using relative body positions
 * This approach uses the relationship between body parts rather than absolute positions
 */
export class PushUpTracker {
    constructor(game) {
        this.game = game; // Reference to the main game instance
        
        // Push-up tracking variables
        this.pushUpState = 'neutral'; // 'neutral', 'down', 'pushing_up', 'up'
        this.bodyPositionHistory = [];
        this.historyLength = 8;
        this.consecutiveFramesRequired = 3;
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.minTimeBetweenStateChanges = 200;
        this.pushUpStarted = false;
        
        // Key thresholds for push-up detection (made more lenient)
        this.downThreshold = 0.25; // How close head needs to be to hands to be "down"
        this.upThreshold = 0.38; // How far head needs to be from hands to be "up"
        this.armAngleThreshold = 140; // Degrees - bent arms indicate down position (more lenient)
        this.straightArmThreshold = 140; // Degrees - straight arms indicate up position (easier to reach)
        
        // Movement detection thresholds
        this.movementThreshold = 0.04; // Minimum change required to detect movement
        this.previousMetrics = null;

        if (this.game.isMobile) {
            this.downThreshold = 0.25;
            this.upThreshold = 0.29;
            //this.armAngleThreshold = 140;
            //this.straightArmThreshold = 140;
        }
    }

    /**
     * Reset the tracker state (called when game resets)
     */
    reset() {
        this.pushUpState = 'neutral';
        this.bodyPositionHistory = [];
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.pushUpStarted = false;
        this.previousMetrics = null;
    }

    /**
     * Main tracking method called by the game with pose landmarks
     * @param {Array} landmarks - Array of pose landmarks from MediaPipe
     */
    trackMovement(landmarks) {
        if (!landmarks || landmarks.length === 0) return;

        const nose = landmarks[0];
        const leftEye = landmarks[1];
        const rightEye = landmarks[2];
        const leftEar = landmarks[7];
        const rightEar = landmarks[8];
        const leftShoulder = landmarks[11];
        const rightShoulder = landmarks[12];
        const leftElbow = landmarks[13];
        const rightElbow = landmarks[14];
        const leftWrist = landmarks[15];
        const rightWrist = landmarks[16];
        const leftHip = landmarks[23];
        const rightHip = landmarks[24];
        const leftKnee = landmarks[25];
        const rightKnee = landmarks[26];
        const leftAnkle = landmarks[27];
        const rightAnkle = landmarks[28];

        // Check visibility of required landmarks - use fallback head position if nose not visible
        if ([leftShoulder, rightShoulder, leftElbow, rightElbow, leftWrist, rightWrist]
            .some(lm => lm.visibility < 0.5)) {
            return;
        }

        // Check if at least one lower body landmark is detected (to prevent false positives when sitting)
        const lowerBodyLandmarks = [leftHip, rightHip, leftKnee, rightKnee, leftAnkle, rightAnkle];
        const hasLowerBodyDetection = lowerBodyLandmarks.some(lm => lm && lm.visibility > 0.5);
        if (!hasLowerBodyDetection) {
            return;
        }

        // Get best available head position (nose preferred, but use eyes/ears as fallback)
        const headPosition = this._getBestHeadPosition(nose, leftEye, rightEye, leftEar, rightEar);
        if (!headPosition) {
            return; // No viable head landmarks
        }

        // Calculate key metrics for push-up detection
        const metrics = this._calculateBodyMetrics(headPosition, leftShoulder, rightShoulder, 
                                                  leftElbow, rightElbow, leftWrist, rightWrist,
                                                  leftHip, rightHip, leftKnee, rightKnee, leftAnkle, rightAnkle);
        
        // Store metrics history for smoothing
        this.bodyPositionHistory.push(metrics);
        if (this.bodyPositionHistory.length > this.historyLength) {
            this.bodyPositionHistory.shift();
        }

        // Need enough history to make decisions
        if (this.bodyPositionHistory.length < 5) return;

        // Process the push-up state machine
        this._processPushUpStateMachine(metrics);
    }

    /**
     * Get the best available head position, using fallbacks when nose isn't visible
     */
    _getBestHeadPosition(nose, leftEye, rightEye, leftEar, rightEar) {
        // Priority order: nose -> average of eyes -> average of ears -> null
        
        if (nose && nose.visibility > 0.5) {
            return nose;
        }
        
        // Try using eyes
        const visibleEyes = [leftEye, rightEye].filter(eye => eye && eye.visibility > 0.5);
        if (visibleEyes.length > 0) {
            if (visibleEyes.length === 2) {
                // Use average of both eyes
                return {
                    x: (leftEye.x + rightEye.x) / 2,
                    y: (leftEye.y + rightEye.y) / 2,
                    z: (leftEye.z + rightEye.z) / 2,
                    visibility: Math.min(leftEye.visibility, rightEye.visibility)
                };
            } else {
                // Use single visible eye
                return visibleEyes[0];
            }
        }
        
        // Try using ears
        const visibleEars = [leftEar, rightEar].filter(ear => ear && ear.visibility > 0.5);
        if (visibleEars.length > 0) {
            if (visibleEars.length === 2) {
                // Use average of both ears
                return {
                    x: (leftEar.x + rightEar.x) / 2,
                    y: (leftEar.y + rightEar.y) / 2,
                    z: (leftEar.z + rightEar.z) / 2,
                    visibility: Math.min(leftEar.visibility, rightEar.visibility)
                };
            } else {
                // Use single visible ear
                return visibleEars[0];
            }
        }
        
        return null; // No viable head landmarks
    }

    /**
     * Calculate relative body position metrics for push-up detection
     */
    _calculateBodyMetrics(headPosition, leftShoulder, rightShoulder, leftElbow, rightElbow, leftWrist, rightWrist,
                         leftHip, rightHip, leftKnee, rightKnee, leftAnkle, rightAnkle) {
        // Average positions
        const avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
        const avgWristY = (leftWrist.y + rightWrist.y) / 2;
        const headY = headPosition.y;

        // Key metric 1: Head-to-hand distance (normalized by shoulder width)
        const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);
        const headToHandDistance = Math.abs(headY - avgWristY) / Math.max(shoulderWidth, 0.1);

        // Key metric 2: Arm angles (shoulder-elbow-wrist)
        const leftArmAngle = this._calculateAngle(leftShoulder, leftElbow, leftWrist);
        const rightArmAngle = this._calculateAngle(rightShoulder, rightElbow, rightWrist);
        const avgArmAngle = (leftArmAngle + rightArmAngle) / 2;

        // Key metric 3: Body alignment (head should be roughly aligned with hands in push-up)
        const headWristAlignment = Math.abs(headPosition.x - (leftWrist.x + rightWrist.x) / 2) / Math.max(shoulderWidth, 0.1);

        // Key metric 4: Shoulder-to-wrist vertical relationship
        const shoulderWristRatio = (avgShoulderY - avgWristY) / Math.max(shoulderWidth, 0.1);

        // NEW: Check if hands are the lowest body part (required for valid push-up position)
        const handsAreLowest = this._areHandsLowest(leftWrist, rightWrist, headPosition, leftShoulder, rightShoulder,
                                                   leftElbow, rightElbow, leftHip, rightHip, leftKnee, rightKnee, leftAnkle, rightAnkle);

        return {
            headToHandDistance,
            avgArmAngle,
            headWristAlignment,
            shoulderWristRatio,
            handsAreLowest,
            timestamp: Date.now()
        };
    }

    /**
     * Check if hands are the lowest body part (highest Y value since Y increases downward)
     */
    _areHandsLowest(leftWrist, rightWrist, headPosition, leftShoulder, rightShoulder,
                   leftElbow, rightElbow, leftHip, rightHip, leftKnee, rightKnee, leftAnkle, rightAnkle) {
        const avgWristY = (leftWrist.y + rightWrist.y) / 2;
        
        // Get all other body landmarks that are visible
        const otherLandmarks = [
            headPosition,
            leftShoulder, rightShoulder,
            leftElbow, rightElbow,
            leftHip, rightHip,
            leftKnee, rightKnee,
            leftAnkle, rightAnkle
        ].filter(lm => lm && lm.visibility > 0.5);

        // Check if hands are lower than (have higher Y value than) all other landmarks
        for (const landmark of otherLandmarks) {
            if (landmark.y > avgWristY) {
                return false; // Found a landmark that's lower than hands
            }
        }
        
        return true; // Hands are the lowest part
    }

    /**
     * Calculate angle between three points
     */
    _calculateAngle(point1, point2, point3) {
        const a = Math.sqrt(Math.pow(point2.x - point3.x, 2) + Math.pow(point2.y - point3.y, 2));
        const b = Math.sqrt(Math.pow(point1.x - point3.x, 2) + Math.pow(point1.y - point3.y, 2));
        const c = Math.sqrt(Math.pow(point1.x - point2.x, 2) + Math.pow(point1.y - point2.y, 2));
        
        const angleRadians = Math.acos((a * a + c * c - b * b) / (2 * a * c));
        return angleRadians * (180 / Math.PI);
    }

    /**
     * Get smoothed average of recent metrics
     */
    _getSmoothedMetrics() {
        const recentHistory = this.bodyPositionHistory.slice(-5);
        const avgMetrics = {
            headToHandDistance: 0,
            avgArmAngle: 0,
            headWristAlignment: 0,
            shoulderWristRatio: 0,
            handsAreLowest: false
        };

        let handsLowestCount = 0;
        recentHistory.forEach(metrics => {
            avgMetrics.headToHandDistance += metrics.headToHandDistance;
            avgMetrics.avgArmAngle += metrics.avgArmAngle;
            avgMetrics.headWristAlignment += metrics.headWristAlignment;
            avgMetrics.shoulderWristRatio += metrics.shoulderWristRatio;
            if (metrics.handsAreLowest) handsLowestCount++;
        });

        const count = recentHistory.length;
        Object.keys(avgMetrics).forEach(key => {
            if (key !== 'handsAreLowest') {
                avgMetrics[key] /= count;
            }
        });
        
        // Hands are lowest if majority of recent frames show this
        avgMetrics.handsAreLowest = handsLowestCount > count / 2;

        return avgMetrics;
    }

    /**
     * Core push-up detection state machine using relative body positions
     */
    _processPushUpStateMachine(currentMetrics) {
        const currentTime = Date.now();
        
        // Prevent rapid state changes
        if (currentTime - this.lastStateChange < this.minTimeBetweenStateChanges) return;

        const smoothed = this._getSmoothedMetrics();
        let newState = this.pushUpState;
        
        // Detect if there's actual movement happening
        const isMoving = this._detectMovement(smoothed);

        switch (this.pushUpState) {
            case 'neutral':
                // Look for the down position of a push-up (arms bent, head close to hands)
                // ONLY if hands are the lowest body part
                if (smoothed.handsAreLowest && this._isInDownPosition(smoothed)) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'down';
                        this._onPushUpStarted();
                        this.stateFrameCount = 0;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;

            case 'down':
                // Must detect upward movement AND be moving toward up position
                // ONLY if hands are the lowest body part
                if (smoothed.handsAreLowest && isMoving && this._isMovingUp(smoothed)) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'pushing_up';
                        this.stateFrameCount = 0;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;

            case 'pushing_up':
                // Complete the push-up when reaching up position
                // ONLY if hands are the lowest body part
                if (smoothed.handsAreLowest && this._isInUpPosition(smoothed)) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'up';
                        this._onPushUpCompleted();
                        this.stateFrameCount = 0;
                    }
                } else if (this._isInDownPosition(smoothed)) {
                    // If they go back down while pushing up, return to down state
                    newState = 'down';
                    this.stateFrameCount = 0;
                } else {
                    this.stateFrameCount = 0;
                }
                break;

            case 'up':
                // Look for another down position or return to neutral after a pause
                // ONLY if hands are the lowest body part
                if (smoothed.handsAreLowest && this._isInDownPosition(smoothed)) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'down';
                        this._onPushUpStarted();
                        this.stateFrameCount = 0;
                    }
                } else {
                    this.stateFrameCount = 0;
                    // Auto-return to neutral after being in up position for a while
                    if (currentTime - this.lastStateChange > 2000) {
                        newState = 'neutral';
                        this.pushUpStarted = false;
                    }
                }
                break;
        }

        // Update state if it changed
        if (newState !== this.pushUpState) {
            this.pushUpState = newState;
            this.lastStateChange = currentTime;
            console.log(`Push-up state changed to: ${newState}`);
        }
        
        // Store current metrics for next frame's movement detection
        this.previousMetrics = { ...smoothed };
    }

    /**
     * Detect if the user is actually moving (not just holding position)
     */
    _detectMovement(currentMetrics) {
        if (!this.previousMetrics) return false;
        
        // Calculate changes in key metrics
        const headDistanceChange = Math.abs(currentMetrics.headToHandDistance - this.previousMetrics.headToHandDistance);
        const armAngleChange = Math.abs(currentMetrics.avgArmAngle - this.previousMetrics.avgArmAngle);
        
        // Movement detected if either metric changes significantly
        return headDistanceChange > this.movementThreshold || armAngleChange > 10; // 10 degrees
    }

    /**
     * Detect if the user is moving in the upward direction (pushing up)
     */
    _isMovingUp(currentMetrics) {
        if (!this.previousMetrics) return false;
        
        // Check if head is moving away from hands (positive direction)
        const headMovingUp = currentMetrics.headToHandDistance > this.previousMetrics.headToHandDistance;
        
        // Check if arms are straightening (angle increasing)
        const armsExtending = currentMetrics.avgArmAngle > this.previousMetrics.avgArmAngle;
        
        // Either indicator suggests upward movement
        return headMovingUp || armsExtending;
    }

    /**
     * Check if user is in the down position of a push-up
     */
    _isInDownPosition(metrics) {
        // Arms should be bent (more lenient threshold)
        const armsBent = metrics.avgArmAngle < this.armAngleThreshold;
        
        // Head should be closer to hands (more lenient)
        const headClose = metrics.headToHandDistance < this.downThreshold;
        
        // Use OR logic - either condition can trigger (more forgiving)
        return armsBent || headClose;
    }

    /**
     * Check if user is in the up position of a push-up
     */
    _isInUpPosition(metrics) {
        // Arms should be relatively straight (easier threshold)
        const armsStraight = metrics.avgArmAngle > this.straightArmThreshold;
        
        // Head should be farther from hands
        const headFar = metrics.headToHandDistance > this.upThreshold;
        
        // Use OR logic - either condition can trigger (more forgiving)
        return armsStraight || headFar;
    }

    /**
     * Called when a push-up is started (down position detected)
     */
    _onPushUpStarted() {
        if (!this.pushUpStarted) {
            // Play start sound
            this.game.audioManager.playStartBeep();
            
            // Spawn animal at appropriate position
            const headPosition = this.game.getHeadPosition();
            if (headPosition) {
                this.game.spawnAnimal(headPosition);
            }
            
            this.pushUpStarted = true;
            console.log(`Push-up started!`);
        }
    }

    /**
     * Called when a push-up is completed (up position reached)
     */
    _onPushUpCompleted() {
        // Increment the exercise counter
        this.game.incrementExerciseCount();
        
        // Play celebration sound
        this.game.audioManager.playCelebrationSound();
        
        // Save the animal
        this.game.saveAnimal();
        
        this.pushUpStarted = false;
        console.log(`Push-up completed! Total: ${this.game.exerciseCount}`);
    }

    /**
     * Get current tracking state information (for debugging or UI display)
     */
    getState() {
        const smoothed = this.bodyPositionHistory.length > 0 ? this._getSmoothedMetrics() : null;
        return {
            state: this.pushUpState,
            started: this.pushUpStarted,
            frameCount: this.stateFrameCount,
            historyLength: this.bodyPositionHistory.length,
            metrics: smoothed,
            isDown: smoothed ? this._isInDownPosition(smoothed) : false,
            isUp: smoothed ? this._isInUpPosition(smoothed) : false,
            isMoving: smoothed ? this._detectMovement(smoothed) : false,
            isMovingUp: smoothed ? this._isMovingUp(smoothed) : false,
            handsAreLowest: smoothed ? smoothed.handsAreLowest : false
        };
    }

    /**
     * Get the exercise name for this tracker
     */
    getExerciseName() {
        return 'push-up';
    }

    /**
     * Get tracking statistics (for debugging or analytics)
     */
    getStats() {
        const state = this.getState();
        return {
            exerciseName: this.getExerciseName(),
            currentState: this.pushUpState,
            exerciseStarted: this.pushUpStarted,
            totalCompleted: this.game.exerciseCount,
            positionSamples: this.bodyPositionHistory.length,
            lastStateChange: this.lastStateChange,
            currentMetrics: state.metrics,
            positionChecks: {
                inDown: state.isDown,
                inUp: state.isUp,
                handsAreLowest: state.handsAreLowest
            }
        };
    }
}