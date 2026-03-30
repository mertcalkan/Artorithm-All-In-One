/**
 * PlankTracker - Handles plank position detection and walking animal spawning
 * Animals walk across the user's back when they maintain plank position
 * FIXED: Animals now properly walk across the user's back from left to right
 */
export class PlankTracker {
    constructor(game) {
        this.game = game; // Reference to the main game instance
        
        // Plank tracking variables
        this.plankState = 'not_planking'; // 'not_planking', 'planking'
        this.bodyPositionHistory = [];
        this.historyLength = 10;
        this.consecutiveFramesRequired = 15; // Need to hold plank longer to activate
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.minTimeBetweenStateChanges = 100; // Prevent rapid state changes
        this.isPlankActive = false;
        this.wasPlankingBefore = false; // Track if we were planking in a previous session

        // Enhanced walking animals system
        this.lastAnimalSpawnTime = 0;
        this.animalSpawnInterval = 1000; // 1 second between animals
        this.walkingAnimals = []; // Animals currently walking across
        this.walkDuration = 7000; // 7 seconds to cross screen
        this.animalsPaused = false; // Track if animals are paused
        this.lastUpdateTime = Date.now();
        this.backHeightOffset = -100; // How much higher to position animals on back
        
        // Enhanced plank detection thresholds - ADJUSTABLE
        this.elbowLowestThreshold = 0.15; // How close elbows need to be to lowest point
        this.bodyHorizontalThreshold = 0.08; // How horizontal shoulders+hips+knees need to be
        this.stabilityThreshold = 0.04; // How stable the position needs to be
        this.minElbowVisibility = 0.4; // Minimum visibility required for elbows
        this.minLandmarkVisibility = 0.4; // Minimum visibility for other landmarks
        this.minElbowBodySeparation = 0.08; // % separation required

        if (this.game.isMobile) {
            this.minElbowBodySeparation = 0.04;
        }

        // Debug view system
        this.debugEnabled = false; // Set to false to hide debug
        this.debugContainer = null;
        this.debugMetrics = {};
        this._createDebugView();
    }

    /**
     * Create debug view UI elements
     */
    _createDebugView() {
        if (!this.debugEnabled) return;
        
        // Create debug container
        this.debugContainer = document.createElement('div');
        this.debugContainer.id = 'plank-debug';
        this.debugContainer.style.cssText = `
            position: fixed;
            top: 80px;
            right: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: #fff;
            padding: 15px;
            border-radius: 8px;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            line-height: 1.4;
            z-index: 1000;
            min-width: 280px;
            border: 2px solid #333;
        `;
        
        document.body.appendChild(this.debugContainer);
        
        // Create threshold controls
        this._createThresholdControls();
        
        console.log('Plank debug view created');
    }

    /**
     * Create interactive threshold controls
     */
    _createThresholdControls() {
        const controlsContainer = document.createElement('div');
        controlsContainer.style.cssText = `
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid #555;
        `;
        
        // Elbow lowest threshold control
        const elbowControl = this._createSliderControl(
            'Elbow Lowest', 
            this.elbowLowestThreshold, 
            0.02, 
            0.20, 
            0.01,
            (value) => { this.elbowLowestThreshold = value; }
        );
        
        // Body horizontal threshold control  
        const horizontalControl = this._createSliderControl(
            'Body Horizontal', 
            this.bodyHorizontalThreshold, 
            0.05, 
            0.30, 
            0.01,
            (value) => { this.bodyHorizontalThreshold = value; }
        );
        
        // Stability threshold control
        const stabilityControl = this._createSliderControl(
            'Stability', 
            this.stabilityThreshold, 
            0.005, 
            0.05, 
            0.005,
            (value) => { this.stabilityThreshold = value; }
        );
        
        // NEW: Back height offset control
        const heightControl = this._createSliderControl(
            'Back Height', 
            this.backHeightOffset, 
            20, 
            150, 
            10,
            (value) => { this.backHeightOffset = value; }
        );
        
        controlsContainer.appendChild(elbowControl);
        controlsContainer.appendChild(horizontalControl);
        controlsContainer.appendChild(stabilityControl);
        controlsContainer.appendChild(heightControl);
        
        this.debugContainer.appendChild(controlsContainer);
    }

    /**
     * Create a slider control for threshold adjustment
     */
    _createSliderControl(label, initialValue, min, max, step, onChange) {
        const container = document.createElement('div');
        container.style.marginBottom = '8px';
        
        const labelElement = document.createElement('label');
        labelElement.textContent = `${label}: `;
        labelElement.style.cssText = 'display: inline-block; width: 100px; font-size: 11px;';
        
        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = min;
        slider.max = max;
        slider.step = step;
        slider.value = initialValue;
        slider.style.cssText = 'width: 100px; margin: 0 5px;';
        
        const valueDisplay = document.createElement('span');
        valueDisplay.textContent = label === 'Back Height' ? 
            initialValue.toString() : initialValue.toFixed(3);
        valueDisplay.style.cssText = 'font-size: 11px; color: #ccc;';
        
        slider.oninput = (e) => {
            const value = parseFloat(e.target.value);
            valueDisplay.textContent = label === 'Back Height' ? 
                value.toString() : value.toFixed(3);
            onChange(value);
        };
        
        container.appendChild(labelElement);
        container.appendChild(slider);
        container.appendChild(valueDisplay);
        
        return container;
    }

    /**
     * Update debug view with current metrics
     */
    _updateDebugView(metrics, isStable, isInPlank) {
        if (!this.debugEnabled || !this.debugContainer) return;
        
        // Find the threshold controls and metrics display
        let metricsDiv = this.debugContainer.querySelector('.metrics-display');
        if (!metricsDiv) {
            metricsDiv = document.createElement('div');
            metricsDiv.className = 'metrics-display';
            this.debugContainer.insertBefore(metricsDiv, this.debugContainer.firstChild);
        }
        
        // Create color-coded status indicators
        const getStatusColor = (condition) => condition ? '#4CAF50' : '#f44336';
        const getScoreColor = (score, threshold = 1.0) => {
            if (score <= threshold * 0.5) return '#4CAF50'; // Green (very good)
            if (score <= threshold) return '#FFC107'; // Yellow (acceptable)
            return '#f44336'; // Red (failing)
        };
        
        const elbowScore = metrics.elbowLowestScore || 0;
        const horizontalScore = metrics.bodyHorizontalScore || 0;
        const separationScore = metrics.elbowSeparationScore || 0;
        
        metricsDiv.innerHTML = `
            <div style="font-weight: bold; color: #00ff88; margin-bottom: 8px;">
                🔍 ENHANCED PLANK DEBUG
            </div>
            
            <div style="margin-bottom: 6px;">
                <div style="color: ${getStatusColor(this.plankState === 'planking')};">
                    Status: <strong>${this.plankState.toUpperCase()}</strong> 
                    ${this.isPlankActive ? '🔥' : this.animalsPaused ? '⏸️' : ''}
                </div>
                <div style="font-size: 11px; color: #aaa;">
                    Frames: ${this.stateFrameCount}/${this.consecutiveFramesRequired}
                    ${this.animalsPaused ? ' | ANIMALS PAUSED' : ''}
                </div>
                <div style="font-size: 11px; color: #aaa;">
                    Walking Animals: ${this.walkingAnimals.length} | Back Height: ${this.backHeightOffset}px
                </div>
            </div>
            
            <div style="margin-bottom: 8px; padding: 5px; background: rgba(255,255,255,0.1); border-radius: 4px;">
                <div style="font-weight: bold; margin-bottom: 4px;">📏 ENHANCED CRITERIA:</div>
                
                <div style="color: ${getStatusColor(metrics.elbowsAreLowest)};">
                    ✓ Elbows Lowest: <strong>${metrics.elbowsAreLowest ? 'PASS' : 'FAIL'}</strong>
                </div>
                <div style="font-size: 10px; color: ${getScoreColor(elbowScore)}; margin-left: 15px;">
                    Distance: ${(metrics.elbowDistanceFromLowest * 100).toFixed(1)}% 
                    (need < ${(this.elbowLowestThreshold * 100).toFixed(1)}%)
                    ${metrics.visibleLandmarkCounts ? 
                        `| Elbows visible: ${metrics.visibleLandmarkCounts.elbows}/2` : ''}
                </div>
                
                <div style="color: ${getStatusColor(metrics.isBodyHorizontal)};">
                    ✓ Body Horizontal: <strong>${metrics.isBodyHorizontal ? 'PASS' : 'FAIL'}</strong>
                </div>
                <div style="font-size: 10px; color: ${getScoreColor(horizontalScore)}; margin-left: 15px;">
                    Deviation: ${(metrics.maxBodyDeviation * 100).toFixed(1)}%
                    (need < ${(this.bodyHorizontalThreshold * 100).toFixed(1)}%)
                </div>
                
                <div style="color: ${getStatusColor(metrics.elbowsBelowBody)};">
                    ✓ Elbows Below Body: <strong>${metrics.elbowsBelowBody ? 'PASS' : 'FAIL'}</strong>
                </div>
                
                <div style="color: ${getStatusColor(metrics.hasProperElbowSeparation)}; border: 2px solid ${getStatusColor(metrics.hasProperElbowSeparation)}; margin: 2px 0; padding: 2px;">
                    <strong>✓ Proper Separation: ${metrics.hasProperElbowSeparation ? 'PASS' : 'FAIL'}</strong>
                </div>
                <div style="font-size: 10px; color: ${getScoreColor(separationScore, 1.0)}; margin-left: 15px;">
                    Actual: ${(metrics.actualElbowBodySeparation * 100).toFixed(1)}%
                    (need ≥ ${(metrics.minElbowBodySeparation * 100).toFixed(1)}%)
                    Score: ${separationScore.toFixed(2)}
                </div>
                
                <div style="color: ${getStatusColor(metrics.elbowsNotTooLow)};">
                    ✓ Elbows Not Too Low: <strong>${metrics.elbowsNotTooLow ? 'PASS' : 'FAIL'}</strong>
                </div>
                <div style="font-size: 10px; color: #ccc; margin-left: 15px;">
                    Prevents downward dog detection
                </div>
                
                <div style="color: ${getStatusColor(metrics.kneesHigherThanAnkles)}; border: 2px solid ${getStatusColor(metrics.kneesHigherThanAnkles)}; margin: 2px 0; padding: 2px;">
                    <strong>✓ Knees Higher Than Ankles: ${metrics.kneesHigherThanAnkles ? 'PASS' : 'FAIL'}</strong>
                </div>
                <div style="font-size: 10px; color: ${metrics.kneeAnkleDeviation >= 0.03 ? '#4CAF50' : '#f44336'}; margin-left: 15px;">
                    Deviation: ${(metrics.kneeAnkleDeviation * 100).toFixed(1)}%
                    (need ≥ 3.0%) - Prevents lying flat
                </div>
                
                <div style="color: ${getStatusColor(isStable)};">
                    ✓ Position Stable: <strong>${isStable ? 'PASS' : 'FAIL'}</strong>
                </div>
            </div>
            
            <div style="margin-bottom: 8px; font-size: 11px;">
                <div style="color: #ccc;">📊 VISIBLE LANDMARKS:</div>
                ${metrics.visibleLandmarkCounts ? `
                <div style="margin-left: 10px; color: ${metrics.visibleLandmarkCounts.shoulders > 0 ? '#4CAF50' : '#f44336'};">
                    Shoulders: ${metrics.visibleLandmarkCounts.shoulders}/2
                </div>
                <div style="margin-left: 10px; color: ${metrics.visibleLandmarkCounts.elbows > 0 ? '#4CAF50' : '#f44336'};">
                    Elbows: ${metrics.visibleLandmarkCounts.elbows}/2 
                    ${metrics.visibleLandmarkCounts.elbows === 0 ? '⚠️' : ''}
                </div>
                <div style="margin-left: 10px; color: ${metrics.visibleLandmarkCounts.hips > 0 ? '#4CAF50' : '#f44336'};">
                    Hips: ${metrics.visibleLandmarkCounts.hips}/2
                </div>
                <div style="margin-left: 10px; color: ${metrics.visibleLandmarkCounts.knees > 0 ? '#4CAF50' : '#f44336'};">
                    Knees: ${metrics.visibleLandmarkCounts.knees}/2
                </div>
                <div style="margin-left: 10px; color: ${metrics.visibleLandmarkCounts.ankles > 0 ? '#4CAF50' : '#f44336'};">
                    Ankles: ${metrics.visibleLandmarkCounts.ankles}/2
                </div>
                ` : ''}
            </div>
            
            <div style="font-size: 11px; color: #888;">
                Animals Walking: ${this.walkingAnimals.length} 
                ${this.animalsPaused ? '(PAUSED)' : '(ACTIVE)'} | 
                History: ${this.bodyPositionHistory.length}
            </div>
            
            <div style="margin-top: 8px; font-size: 10px; color: #666;">
                🎮 Adjust thresholds above in real-time
            </div>
        `;
    }

    /**
     * Toggle debug view visibility
     */
    toggleDebugView() {
        this.debugEnabled = !this.debugEnabled;
        if (this.debugContainer) {
            this.debugContainer.style.display = this.debugEnabled ? 'block' : 'none';
        } else if (this.debugEnabled) {
            this._createDebugView();
        }
        console.log(`Plank debug view ${this.debugEnabled ? 'enabled' : 'disabled'}`);
    }

    /**
     * Cleanup debug view
     */
    _cleanupDebugView() {
        if (this.debugContainer) {
            document.body.removeChild(this.debugContainer);
            this.debugContainer = null;
        }
    }

    reset() {
        this.plankState = 'not_planking';
        this.bodyPositionHistory = [];
        this.stateFrameCount = 0;
        this.lastStateChange = Date.now();
        this.isPlankActive = false;
        this.lastAnimalSpawnTime = 0;
        this._clearWalkingAnimals();
    }

    /**
     * Update plank detection thresholds (for tuning)
     */
    updateThresholds(elbowLowest = null, bodyHorizontal = null, stability = null) {
        if (elbowLowest !== null) this.elbowLowestThreshold = elbowLowest;
        if (bodyHorizontal !== null) this.bodyHorizontalThreshold = bodyHorizontal;
        if (stability !== null) this.stabilityThreshold = stability;
        console.log(`Plank thresholds updated: elbow=${this.elbowLowestThreshold}, horizontal=${this.bodyHorizontalThreshold}, stability=${this.stabilityThreshold}`);
    }

    /**
     * Main tracking method called by the game with pose landmarks
     * @param {Array} landmarks - Array of pose landmarks from MediaPipe
     */
    trackMovement(landmarks) {
        if (!landmarks || landmarks.length === 0) return;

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

        // Filter landmarks by visibility - only use confident detections
        const getVisibleLandmark = (lm, minVisibility = this.minLandmarkVisibility) => 
            (lm && lm.visibility >= minVisibility) ? lm : null;

        const visibleLeftShoulder = getVisibleLandmark(leftShoulder);
        const visibleRightShoulder = getVisibleLandmark(rightShoulder);
        const visibleLeftElbow = getVisibleLandmark(leftElbow, this.minElbowVisibility);
        const visibleRightElbow = getVisibleLandmark(rightElbow, this.minElbowVisibility);
        const visibleLeftHip = getVisibleLandmark(leftHip);
        const visibleRightHip = getVisibleLandmark(rightHip);
        const visibleLeftKnee = getVisibleLandmark(leftKnee);
        const visibleRightKnee = getVisibleLandmark(rightKnee);

        // Need at least one shoulder, one elbow, one hip, and one knee
        const hasMinimumLandmarks = 
            (visibleLeftShoulder || visibleRightShoulder) &&
            (visibleLeftElbow || visibleRightElbow) &&
            (visibleLeftHip || visibleRightHip) &&
            (visibleLeftKnee || visibleRightKnee);

        if (!hasMinimumLandmarks) {
            console.log('Insufficient visible landmarks for plank tracking');
            return;
        }

        // Calculate plank metrics using only visible landmarks
        const metrics = this._calculatePlankMetrics(
            visibleLeftShoulder, visibleRightShoulder, 
            visibleLeftElbow, visibleRightElbow,
            getVisibleLandmark(leftWrist), getVisibleLandmark(rightWrist),
            visibleLeftHip, visibleRightHip, 
            visibleLeftKnee, visibleRightKnee,
            getVisibleLandmark(leftAnkle), getVisibleLandmark(rightAnkle)
        );
        
        // Store metrics history for smoothing and stability analysis
        this.bodyPositionHistory.push({
            ...metrics,
            timestamp: Date.now()
        });
        
        if (this.bodyPositionHistory.length > this.historyLength) {
            this.bodyPositionHistory.shift();
        }

        // Need enough history to make decisions
        if (this.bodyPositionHistory.length < 5) return;

        // Process the plank state machine
        this._processPlankStateMachine(metrics);
        
        // Update debug view with current metrics
        if (this.debugEnabled) {
            this._updateDebugView(metrics, this._isPositionStable(), this._isInPlankPosition(metrics));
        }
        
        // Update walking animals (always update, but they'll pause if needed)
        this._updateWalkingAnimals();
        
        // Spawn new animals only if plank is active
        if (this.isPlankActive) {
            this._spawnWalkingAnimalIfNeeded();
        }
    }

    /**
     * Calculate metrics to determine if user is in plank position
     * ENHANCED: Now requires proper elbow-to-body separation to prevent false positives
     * NEW: Added knee-ankle check to prevent lying flat detection
     */
    _calculatePlankMetrics(leftShoulder, rightShoulder, leftElbow, rightElbow,
                          leftWrist, rightWrist, leftHip, rightHip, leftKnee, rightKnee,
                          leftAnkle, rightAnkle) {
        
        // Collect only visible landmarks for calculations
        const visibleShoulders = [leftShoulder, rightShoulder].filter(lm => lm);
        const visibleElbows = [leftElbow, rightElbow].filter(lm => lm);
        const visibleHips = [leftHip, rightHip].filter(lm => lm);
        const visibleKnees = [leftKnee, rightKnee].filter(lm => lm);
        const visibleAnkles = [leftAnkle, rightAnkle].filter(lm => lm);
        
        // Get landmarks for finding lowest points - EXCLUDE WRISTS AND ANKLES
        const landmarksForLowest = [
            ...visibleShoulders, ...visibleElbows, ...visibleHips, ...visibleKnees
        ];

        if (landmarksForLowest.length === 0) {
            return this._getDefaultMetrics(); // Fallback metrics
        }

        // Find the lowest point (highest Y value) excluding wrists/ankles
        const lowestY = Math.max(...landmarksForLowest.map(lm => lm.y));
        
        // Calculate elbow positions (use available elbows)
        let avgElbowY, avgElbowX, elbowDistanceFromLowest, elbowsAreLowest;
        
        if (visibleElbows.length > 0) {
            avgElbowY = visibleElbows.reduce((sum, elbow) => sum + elbow.y, 0) / visibleElbows.length;
            avgElbowX = visibleElbows.reduce((sum, elbow) => sum + elbow.x, 0) / visibleElbows.length;
            elbowDistanceFromLowest = Math.abs(avgElbowY - lowestY);
            elbowsAreLowest = elbowDistanceFromLowest < this.elbowLowestThreshold;
        } else {
            // No visible elbows - can't detect plank
            return this._getDefaultMetrics();
        }
        
        // Calculate body horizontal alignment using available landmarks
        const bodyYPositions = [];
        
        if (visibleShoulders.length > 0) {
            bodyYPositions.push(visibleShoulders.reduce((sum, s) => sum + s.y, 0) / visibleShoulders.length);
        }
        if (visibleHips.length > 0) {
            bodyYPositions.push(visibleHips.reduce((sum, h) => sum + h.y, 0) / visibleHips.length);
        }
        if (visibleKnees.length > 0) {
            bodyYPositions.push(visibleKnees.reduce((sum, k) => sum + k.y, 0) / visibleKnees.length);
        }
        
        let isBodyHorizontal = true;
        let maxBodyDeviation = 0;
        let avgBodyY = avgElbowY; // Default to elbow level
        
        if (bodyYPositions.length >= 2) {
            // Need at least 2 body parts to check alignment
            avgBodyY = bodyYPositions.reduce((a, b) => a + b) / bodyYPositions.length;
            maxBodyDeviation = Math.max(...bodyYPositions.map(y => Math.abs(y - avgBodyY)));
            isBodyHorizontal = maxBodyDeviation < this.bodyHorizontalThreshold;
        } else if (bodyYPositions.length === 1) {
            // Only one body part visible - be more lenient
            avgBodyY = bodyYPositions[0];
            maxBodyDeviation = 0;
            isBodyHorizontal = true; // Can't check alignment with only one point
        }
        
        // ENHANCED CHECK: Elbows should be noticeably lower than the body line
        let minElbowBodySeparation = this.minElbowBodySeparation;
        const elbowsBelowBody = avgElbowY > avgBodyY + this.minElbowBodySeparation;
        
        // NEW CHECK: Ensure there's sufficient vertical separation between elbows and body
        // This prevents lying flat on floor from being detected as plank
        const actualElbowBodySeparation = Math.abs(avgElbowY - avgBodyY);
        const hasProperElbowSeparation = actualElbowBodySeparation >= this.minElbowBodySeparation;
        
        // NEW CHECK: Elbows should not be too far below body (prevents downward dog detection)
        const maxElbowBodySeparation = 0.25; // 15% maximum separation
        const elbowsNotTooLow = actualElbowBodySeparation <= maxElbowBodySeparation;
        
        // NEW CHECK: Knees should be higher than ankles (prevents lying flat detection)
        let kneesHigherThanAnkles = true;
        let kneeAnkleDeviation = 0;
        
        if (visibleKnees.length > 0 && visibleAnkles.length > 0) {
            const avgKneeY = visibleKnees.reduce((sum, knee) => sum + knee.y, 0) / visibleKnees.length;
            const avgAnkleY = visibleAnkles.reduce((sum, ankle) => sum + ankle.y, 0) / visibleAnkles.length;
            
            // Knees should be higher (lower Y value) than ankles by at least this threshold
            const minKneeAnkleThreshold = -0.01; // % that knees must be higher than ankles
            kneeAnkleDeviation = avgAnkleY - avgKneeY; // Positive means knees are higher
            kneesHigherThanAnkles = kneeAnkleDeviation >= minKneeAnkleThreshold;
        }
        
        // Calculate back position for animal placement (use available shoulders or fallback)
        let backY = avgBodyY;
        let backX = avgElbowX;
        
        if (visibleShoulders.length > 0) {
            backY = visibleShoulders.reduce((sum, s) => sum + s.y, 0) / visibleShoulders.length;
            backX = visibleShoulders.reduce((sum, s) => sum + s.x, 0) / visibleShoulders.length;
        }
        
        // Calculate individual Y positions for debug (with fallbacks)
        const shoulderY = visibleShoulders.length > 0 ? 
            visibleShoulders.reduce((sum, s) => sum + s.y, 0) / visibleShoulders.length : avgBodyY;
        const hipY = visibleHips.length > 0 ? 
            visibleHips.reduce((sum, h) => sum + h.y, 0) / visibleHips.length : avgBodyY;
        const kneeY = visibleKnees.length > 0 ? 
            visibleKnees.reduce((sum, k) => sum + k.y, 0) / visibleKnees.length : avgBodyY;
        const ankleY = visibleAnkles.length > 0 ? 
            visibleAnkles.reduce((sum, a) => sum + a.y, 0) / visibleAnkles.length : avgBodyY;
        
        // Debug info about what was excluded and visibility
        const allLandmarks = [leftShoulder, rightShoulder, leftElbow, rightElbow,
            leftWrist, rightWrist, leftHip, rightHip, leftKnee, rightKnee,
            leftAnkle, rightAnkle
        ].filter(lm => lm && lm.visibility > 0.3);
        
        const allLowestY = allLandmarks.length > 0 ? 
            Math.max(...allLandmarks.map(lm => lm.y)) : lowestY;
        
        const visibleWrists = [leftWrist, rightWrist].filter(lm => lm && lm.visibility > 0.3);
        const wristLowestY = visibleWrists.length > 0 ? 
            Math.max(...visibleWrists.map(lm => lm.y)) : null;
        
        return {
            elbowsAreLowest,
            isBodyHorizontal,
            elbowsBelowBody,
            hasProperElbowSeparation,  // NEW: Ensures minimum separation
            elbowsNotTooLow,          // NEW: Prevents downward dog detection
            kneesHigherThanAnkles,    // NEW: Prevents lying flat detection
            elbowDistanceFromLowest,
            maxBodyDeviation,
            actualElbowBodySeparation, // NEW: Actual measured separation
            minElbowBodySeparation,   // NEW: Required minimum separation
            kneeAnkleDeviation,       // NEW: How much higher knees are than ankles
            backPosition: { x: backX, y: backY },
            avgElbowY,
            avgBodyY,
            lowestY,
            shoulderY,
            hipY,
            kneeY,
            ankleY,
            // Debug info
            shoulderToHipVariation: Math.abs(shoulderY - hipY),
            hipToKneeVariation: Math.abs(hipY - kneeY),
            shoulderToKneeVariation: Math.abs(shoulderY - kneeY),
            kneeToAnkleVariation: Math.abs(kneeY - ankleY),
            bodyHorizontalScore: maxBodyDeviation / this.bodyHorizontalThreshold,
            elbowLowestScore: elbowDistanceFromLowest / this.elbowLowestThreshold,
            elbowSeparationScore: actualElbowBodySeparation / minElbowBodySeparation, // NEW
            // Visibility info
            visibleLandmarkCounts: {
                shoulders: visibleShoulders.length,
                elbows: visibleElbows.length,
                hips: visibleHips.length,
                knees: visibleKnees.length,
                ankles: visibleAnkles.length
            },
            allLowestY,
            wristLowestY,
            excludedWrists: true
        };
    }

    /**
     * Get default metrics when insufficient landmarks are visible
     */
    _getDefaultMetrics() {
        return {
            elbowsAreLowest: false,
            isBodyHorizontal: false,
            elbowsBelowBody: false,
            hasProperElbowSeparation: false,
            elbowsNotTooLow: true,
            kneesHigherThanAnkles: false,
            elbowDistanceFromLowest: 1.0,
            maxBodyDeviation: 1.0,
            actualElbowBodySeparation: 0,
            minElbowBodySeparation: 0.04,
            kneeAnkleDeviation: 0,
            backPosition: { x: 0.5, y: 0.5 },
            avgElbowY: 0.5,
            avgBodyY: 0.5,
            lowestY: 0.5,
            shoulderY: 0.5,
            hipY: 0.5,
            kneeY: 0.5,
            ankleY: 0.5,
            shoulderToHipVariation: 0,
            hipToKneeVariation: 0,
            shoulderToKneeVariation: 0,
            kneeToAnkleVariation: 0,
            bodyHorizontalScore: 1.0,
            elbowLowestScore: 1.0,
            elbowSeparationScore: 0,
            visibleLandmarkCounts: { shoulders: 0, elbows: 0, hips: 0, knees: 0, ankles: 0 },
            allLowestY: 0.5,
            wristLowestY: null,
            excludedWrists: true,
            insufficient_landmarks: true
        };
    }

    /**
     * Check if the current position shows stability (not moving much)
     */
    _isPositionStable() {
        if (this.bodyPositionHistory.length < 5) return false;
        
        const recent = this.bodyPositionHistory.slice(-5);
        const variations = {
            elbowY: [],
            bodyY: [],
            maxDeviation: []
        };
        
        recent.forEach(metrics => {
            variations.elbowY.push(metrics.avgElbowY);
            variations.bodyY.push(metrics.avgBodyY);
            variations.maxDeviation.push(metrics.maxBodyDeviation);
        });
        
        // Calculate variance for each metric
        const variances = Object.keys(variations).map(key => {
            const values = variations[key];
            const mean = values.reduce((a, b) => a + b) / values.length;
            const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
            return Math.sqrt(variance);
        });
        
        // Position is stable if all variances are below threshold
        return variances.every(variance => variance < this.stabilityThreshold);
    }

    /**
     * Core plank detection state machine
     */
    _processPlankStateMachine(currentMetrics) {
        const currentTime = Date.now();
        
        // Prevent rapid state changes
        if (currentTime - this.lastStateChange < this.minTimeBetweenStateChanges) return;

        let newState = this.plankState;
        const isInPlankPosition = this._isInPlankPosition(currentMetrics);
        const isStable = this._isPositionStable();
        
        switch (this.plankState) {
            case 'not_planking':
                // Check if user gets into stable plank position
                if (isInPlankPosition && isStable) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired) {
                        newState = 'planking';
                        this._onPlankStarted();
                        this.stateFrameCount = 0;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;

            case 'planking':
                // Check if user leaves plank position or becomes unstable
                if (!isInPlankPosition || !isStable) {
                    this.stateFrameCount++;
                    if (this.stateFrameCount >= this.consecutiveFramesRequired / 2) { // Faster exit
                        newState = 'not_planking';
                        this._onPlankPaused(); // Changed from _onPlankEnded
                        this.stateFrameCount = 0;
                    }
                } else {
                    this.stateFrameCount = 0;
                }
                break;
        }

        // Update state if it changed
        if (newState !== this.plankState) {
            this.plankState = newState;
            this.lastStateChange = currentTime;
            console.log(`Plank state changed to: ${newState}`);
            
            // Debug log the metrics when state changes
            console.log('Plank metrics:', {
                elbowsLowest: currentMetrics.elbowsAreLowest,
                bodyHorizontal: currentMetrics.isBodyHorizontal,
                elbowsBelowBody: currentMetrics.elbowsBelowBody,
                properSeparation: currentMetrics.hasProperElbowSeparation,
                notTooLow: currentMetrics.elbowsNotTooLow,
                kneesHigher: currentMetrics.kneesHigherThanAnkles,
                stable: isStable,
                elbowScore: currentMetrics.elbowLowestScore?.toFixed(3),
                horizontalScore: currentMetrics.bodyHorizontalScore?.toFixed(3),
                separationScore: currentMetrics.elbowSeparationScore?.toFixed(3),
                kneeAnkleDeviation: (currentMetrics.kneeAnkleDeviation * 100).toFixed(1) + '%'
            });
        }
    }

    /**
     * Check if the user is in a proper plank position
     * ENHANCED: Now requires 6 conditions including proper elbow-body separation and knee-ankle positioning
     */
    _isInPlankPosition(metrics) {
        // Enhanced plank detection with 6 conditions:
        // 1. Elbows are the lowest (or very close to lowest) points
        // 2. Body (shoulders, hips, knees) is roughly horizontal
        // 3. Elbows are below the body line (in plank, not standing)
        // 4. Proper separation between elbows and body (prevents lying flat detection)
        // 5. Elbows not too far below body (prevents downward dog detection)
        // 6. Knees are higher than ankles (prevents lying flat on ground detection)
        
        const conditions = {
            elbowsLowest: metrics.elbowsAreLowest,
            bodyHorizontal: metrics.isBodyHorizontal,
            elbowsBelowBody: metrics.elbowsBelowBody,
            properSeparation: metrics.hasProperElbowSeparation,
            notTooLow: metrics.elbowsNotTooLow,
            kneesHigher: metrics.kneesHigherThanAnkles
        };
        
        const allConditionsMet = Object.values(conditions).every(condition => condition);
        
        // Log conditions for debugging (can be removed in production)
        if (this.debugEnabled && Date.now() % 1000 < 50) { // Log once per second
            console.log('Plank conditions:', conditions, 'Result:', allConditionsMet);
        }
        
        return allConditionsMet;
    }

    /**
     * Called when plank position is started (first time or resumed)
     */
    _onPlankStarted() {
        const wasResuming = this.wasPlankingBefore && this.walkingAnimals.length > 0;
        
        this.isPlankActive = true;
        this.animalsPaused = false;
        this.wasPlankingBefore = true;
        
        if (wasResuming) {
            // Resuming plank - unpause existing animals
            console.log('Plank resumed! Animals continue walking.');
            this.game.audioManager.playFeedbackBeep(); // Lighter sound for resume
        } else {
            // Starting fresh plank session
            console.log('Plank mode activated! Animals will start walking.');
            this.game.audioManager.playStartBeep();
        }
        
        // Reset spawn timer to allow immediate spawning if needed
        this.lastAnimalSpawnTime = Date.now() - this.animalSpawnInterval;
    }

    /**
     * Called when plank position is lost (pause, don't end)
     */
    _onPlankPaused() {
        this.isPlankActive = false;
        this.animalsPaused = true;
        // Note: Don't clear wasPlankingBefore - we want to remember this session
        
        console.log('Plank paused! Animals stopped walking. Resume plank position to continue.');
        
        // Optional: Play a gentle warning sound
        // this.game.audioManager.playFeedbackBeep();
    }

    /**
     * Called to completely end plank session (only when game resets or session truly ends)
     */
    _onPlankSessionEnded() {
        this.isPlankActive = false;
        this.animalsPaused = false;
        this.wasPlankingBefore = false;
        
        // Clear walking animals (they don't count if session ends mid-walk)
        this._clearWalkingAnimals();
        
        console.log('Plank session ended!');
    }

    /**
     * Spawn a new walking animal if enough time has passed
     */
    _spawnWalkingAnimalIfNeeded() {
        const currentTime = Date.now();
        
        if (currentTime - this.lastAnimalSpawnTime >= this.animalSpawnInterval) {
            this._spawnWalkingAnimal();
            this.lastAnimalSpawnTime = currentTime;
        }
    }

    /**
     * Create a new walking animal sprite - FIXED VERSION
     * ENHANCED: Improved positioning to appear on user's back
     */
    _spawnWalkingAnimal() {
        const { clientWidth: width, clientHeight: height } = this.game.renderDiv;
        
        // Get current back position from recent metrics
        const recentMetrics = this.bodyPositionHistory[this.bodyPositionHistory.length - 1];
        if (!recentMetrics?.backPosition) {
            console.log('No back position available for animal spawn');
            return;
        }
        
        // Create walking animal sprite using the game's method
        const sprite = this.game._createAnimalSprite(false);
        if (!sprite) {
            console.log('Failed to create animal sprite');
            return;
        }
        
        // FIXED: Get the back position in screen coordinates
        // We need to convert from normalized pose coordinates to screen coordinates
        const backPosX = recentMetrics.backPosition.x; // Normalized 0-1
        const backPosY = recentMetrics.backPosition.y; // Normalized 0-1
        
        // Convert normalized coordinates to screen coordinates
        // Since the video is mirrored, we need to flip X
        const screenX = (1 - backPosX) * width - width / 2;
        const screenY = (1 - backPosY) * height - height / 2;
        
        // Position animal higher on the back using backHeightOffset
        const walkingY = screenY - Math.abs(this.backHeightOffset);
        
        // Start position: left edge of screen at the back height
        const startX = -width / 2 - 100;
        // End position: right edge of screen at the back height  
        const endX = width / 2 + 100;
        
        // Set initial position
        sprite.position.set(startX, walkingY, 15);
        
        // Scale the animal appropriately for walking
        const walkingScale = this.game.config.animalScale * 0.7;
        sprite.scale.set(walkingScale, walkingScale, 1);
        
        const walkingAnimal = {
            sprite: sprite,
            startX: startX,
            targetX: endX,
            targetY: walkingY,
            startTime: Date.now(),
            walkPhase: 0, // For animation
            totalDistance: endX - startX, // Total distance to travel
            backScreenX: screenX, // Store the back position for reference
            backScreenY: screenY
        };
        
        this.walkingAnimals.push(walkingAnimal);
        this.game.scene.add(sprite);
        
        // Play success sound and increment score immediately upon spawn
        console.log(`New ${this.game.selectedAnimal} spawned! Walking from (${startX.toFixed(0)}, ${walkingY.toFixed(0)}) to (${endX.toFixed(0)}, ${walkingY.toFixed(0)})`);
        console.log(`Back position: screen(${screenX.toFixed(0)}, ${screenY.toFixed(0)}), normalized(${backPosX.toFixed(3)}, ${backPosY.toFixed(3)})`);
        
        this.game.audioManager.playCelebrationSound();
        this.game.incrementExerciseCount();
    }

    /**
     * Update all walking animals - ENHANCED VERSION
     * ENHANCED: 7-second crossing time with better positioning
     */
    _updateWalkingAnimals() {
        const currentTime = Date.now();
        const animalsToRemove = [];
        
        this.walkingAnimals.forEach((animal, index) => {
            const elapsed = currentTime - animal.startTime;
            
            // Calculate progress (0 to 1) over exactly 7 seconds
            const progress = Math.min(elapsed / this.walkDuration, 1);
            
            // Only move and animate if not paused
            if (!this.animalsPaused) {
                // Linear movement from left to right over exactly 7 seconds
                const currentX = animal.startX + (animal.totalDistance * progress);
                animal.sprite.position.x = currentX;
                
                // ENHANCED: Update Y position to follow the user's back if available
                const recentMetrics = this.bodyPositionHistory[this.bodyPositionHistory.length - 1];
                if (recentMetrics?.backPosition) {
                    const { clientWidth: width, clientHeight: height } = this.game.renderDiv;
                    const backPosY = recentMetrics.backPosition.y;
                    const screenY = (1 - backPosY) * height - height / 2;
                    animal.targetY = screenY - Math.abs(this.backHeightOffset);
                }
                
                // Add walking animation (bobbing and slight rotation)
                animal.walkPhase += 0.016; // Roughly 60fps animation
                const bobAmount = Math.sin(animal.walkPhase * 8) * 8; // Vertical bobbing
                const rotationAmount = Math.sin(animal.walkPhase * 10) * 0.08; // Slight rotation
                
                animal.sprite.position.y = animal.targetY + bobAmount;
                animal.sprite.rotation.z = rotationAmount;
                
                // Scale animation for walking effect
                const scaleVariation = 1 + Math.sin(animal.walkPhase * 10) * 0.08;
                const baseScale = this.game.config.animalScale * 0.7;
                animal.sprite.scale.set(baseScale * scaleVariation, baseScale * scaleVariation, 1);
                
                // Ensure animal is facing right
                animal.sprite.scale.x = Math.abs(animal.sprite.scale.x);
                
            } else {
                // Animals are paused - gentle breathing motion only
                const pausedBob = Math.sin(currentTime * 0.002) * 2;
                animal.sprite.position.y = animal.targetY + pausedBob;
                animal.sprite.rotation.z *= 0.95; // Slowly reduce rotation
                
                // Visual indicator that they're paused (slight transparency)
                animal.sprite.material.opacity = 0.7;
            }
            
            // Check if animal has completed the walk (progress >= 1)
            if (progress >= 1 && !this.animalsPaused) {
                // Animal successfully crossed - just remove silently (scoring already happened on spawn)
                console.log(`${this.game.selectedAnimal} finished walking across back (7 seconds completed)`);
                
                // Mark for removal (no scoring here - already scored on spawn)
                animalsToRemove.push(index);
            }
            
            // Also remove if animal has moved way off screen (cleanup)
            else if (animal.sprite.position.x > this.game.renderDiv.clientWidth / 2 + 200) {
                console.log(`${this.game.selectedAnimal} walked off screen (cleanup)`);
                animalsToRemove.push(index);
            }
            
            // Restore opacity when not paused
            if (!this.animalsPaused && animal.sprite.material.opacity < 1.0) {
                animal.sprite.material.opacity = 1.0;
            }
        });
        
        // Remove completed/cleanup animals (iterate backwards to avoid index issues)
        animalsToRemove.reverse().forEach(index => {
            const animal = this.walkingAnimals[index];
            this.game.scene.remove(animal.sprite);
            animal.sprite.material.dispose();
            if (animal.sprite.material.map) animal.sprite.material.map.dispose();
            this.walkingAnimals.splice(index, 1);
        });
    }

    /**
     * Clear all walking animals
     */
    _clearWalkingAnimals() {
        this.walkingAnimals.forEach(animal => {
            this.game.scene.remove(animal.sprite);
            animal.sprite.material.dispose();
            if (animal.sprite.material.map) animal.sprite.material.map.dispose();
        });
        this.walkingAnimals = [];
    }

    /**
     * Get current tracking state information (for debugging or UI display)
     * @returns {Object} Current state information
     */
    getState() {
        const recentMetrics = this.bodyPositionHistory.length > 0 ? 
            this.bodyPositionHistory[this.bodyPositionHistory.length - 1] : null;
        
        return {
            state: this.plankState,
            isActive: this.isPlankActive,
            frameCount: this.stateFrameCount,
            historyLength: this.bodyPositionHistory.length,
            walkingAnimals: this.walkingAnimals.length,
            isStable: this._isPositionStable(),
            metrics: recentMetrics,
            nextAnimalIn: this.isPlankActive ? 
                Math.max(0, this.animalSpawnInterval - (Date.now() - this.lastAnimalSpawnTime)) : 0,
            thresholds: {
                elbowLowest: this.elbowLowestThreshold,
                bodyHorizontal: this.bodyHorizontalThreshold,
                stability: this.stabilityThreshold
            },
            backHeightOffset: this.backHeightOffset,
            walkDuration: this.walkDuration
        };
    }

    /**
     * Get the exercise name for this tracker
     * @returns {string} Exercise name
     */
    getExerciseName() {
        return 'plank';
    }

    /**
     * Get tracking statistics (for debugging or analytics)
     * @returns {Object} Tracking statistics
     */
    getStats() {
        const state = this.getState();
        return {
            exerciseName: this.getExerciseName(),
            currentState: this.plankState,
            isPlankActive: this.isPlankActive,
            totalCompleted: this.game.exerciseCount,
            positionSamples: this.bodyPositionHistory.length,
            lastStateChange: this.lastStateChange,
            walkingAnimalsCount: this.walkingAnimals.length,
            isPositionStable: state.isStable,
            thresholds: state.thresholds,
            walkDuration: this.walkDuration + 'ms (7 seconds)',
            backHeightOffset: this.backHeightOffset + 'px'
        };
    }

    /**
     * Cleanup method - call when destroying the tracker
     */
    destroy() {
        this._clearWalkingAnimals();
        this._cleanupDebugView();
    }
}