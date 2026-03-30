import * as THREE from 'three';
import { PoseLandmarker, FilesetResolver } from 'https://esm.sh/@mediapipe/tasks-vision@0.10.14';
import { AudioManager } from './audioManager.js';
import { ChinUpTracker } from './chinup.js';
import { PushUpTracker } from './pushup.js';
import { PlankTracker } from './plank.js';
import { SquatTracker } from './squat.js';
import { CurlTracker } from './curl.js';

export class Game {
    constructor(renderDiv) {
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        this.renderDiv = renderDiv;
        this.gameState = 'loading';
        this.clock = new THREE.Clock();
        this.audioManager = new AudioManager();
        
        // Exercise and animal selection
        this.selectedExercise = 'chinup';
        this.selectedAnimal = 'cat';
        this.exerciseCount = 0;
        
        // Pose tracking
        this.poses = [];
        this.lastLandmarkPositions = [];
        this.lastVideoTime = -1;
        this.numPosesToTrack = 1;
        this.smoothingFactor = 0.4;
        this.poseKeypointIndices = [11,12,13,14,15,16,23,24,25,26,27,28];
        this.poseConnections = [
            [11,12], [11,23], [12,24], [23,24],
            [11,13], [13,15], [12,14], [14,16],
            [23,25], [25,27], [24,26], [26,28]
        ];

        // Animal system
        this.currentAnimal = null;
        this.currentAnimalData = null;
        this.savedAnimals = [];
        this.wanderingAnimals = [];
        this.driftingAnimal = null;
        
        // Configuration
        this.config = {
            numWanderingAnimals: 30,
            maxSavedAnimalsVisible: 30,
            animalHeadSpacing: 0.6,
            animalScale: this.isMobile ? 100 : 190,
            savedAnimalScale: this.isMobile ? 70 : 120,
            wanderingAnimalScale: 160,
            driftDuration: 1000
        };

        // Materials
        this.materials = {
            poseLine: new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 3 }),
            circle: new THREE.MeshBasicMaterial({ color: 0x0000ff })
        };

        this._init().catch(error => {
            console.error("Initialization failed:", error);
            this._showError("Initialization failed. Check console.");
        });
    }

    async _init() {
        this._setupDOM();
        this._setupThree();
        this._initializeTrackers();
        this._createUI();
        await this._loadAssets();
        await this._setupPoseTracking();
        await this.videoElement.play();
        this._createWanderingAnimals();
        this._createBackgroundElements();
        window.addEventListener('resize', () => this._onResize());
        this.gameState = 'ready';
        this._showStartButton();
        this._animate();
    }

    _setupDOM() {
        // Get DOM elements
        const elements = [
            'videoElement', 'startScreenOverlay', 'startButton', 'counterContainer',
            'counterDisplay', 'gameOverContainer', 'gameOverText', 'restartHintText',
            'loadingText', 'houseImage', 'fireContainer', 'animalSelect', 'gameTitle', 'exerciseSelect'
        ];
        
        elements.forEach(id => this[id] = document.getElementById(id));

        // Setup event listeners
        this.startButton.onclick = () => this._startGame();
        this.animalSelect.onchange = () => this._onSelectionChange();
        this.exerciseSelect.onchange = () => this._onSelectionChange();
        this._setupFireImages();
    }

    _setupThree() {
        const { clientWidth: width, clientHeight: height } = this.renderDiv;
        
        this.scene = new THREE.Scene();
        this.camera = new THREE.OrthographicCamera(width / -2, width / 2, height / 2, height / -2, 1, 1000);
        this.camera.position.z = 100;
        
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        Object.assign(this.renderer.domElement.style, {
            position: 'absolute', top: '0', left: '0', zIndex: '1'
        });
        this.renderDiv.appendChild(this.renderer.domElement);

        // Lighting
        this.scene.add(new THREE.AmbientLight(0xfceea7, 1.2));
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
        directionalLight.position.set(0, 0, 100);
        this.scene.add(directionalLight);

        // Initialize poses
        for (let i = 0; i < this.numPosesToTrack; i++) {
            const lineGroup = new THREE.Group();
            lineGroup.visible = false;
            this.scene.add(lineGroup);
            this.poses.push({ landmarks: null, anchorPos: new THREE.Vector3(), lineGroup });
            this.lastLandmarkPositions.push([]);
        }
    }

    _initializeTrackers() {
        this.exerciseTrackers = {
            chinup: new ChinUpTracker(this),
            pushup: new PushUpTracker(this),
            plank: new PlankTracker(this),
            squat: new SquatTracker(this),
            curl: new CurlTracker(this),
        };
        this.exerciseTracker = this.exerciseTrackers[this.selectedExercise];
    }

    _createUI() {
        this.plankStatusIndicator = document.createElement('div');
        this.plankStatusIndicator.id = 'plank-status-indicator';
        this.plankStatusIndicator.style.cssText = `
            position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 1000;
            font-size: 120px; font-weight: bold; text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
            transition: all 0.3s ease; display: none; pointer-events: none; user-select: none;
        `;
        this.renderDiv.appendChild(this.plankStatusIndicator);
        this._ensureStatusIndicatorAnimations();
    }

    _ensureStatusIndicatorAnimations() {
        if (document.getElementById('plank-status-animations')) return;
        
        const style = document.createElement('style');
        style.id = 'plank-status-animations';
        style.textContent = `
            @keyframes pulse-green {
                0%, 100% { transform: translateX(-50%) scale(1); }
                50% { transform: translateX(-50%) scale(1.1); }
            }
            @keyframes pulse-red {
                0%, 100% { transform: translateX(-50%) scale(1); }
                25%, 75% { transform: translateX(-50%) scale(0.95); }
                50% { transform: translateX(-50%) scale(1.05); }
            }
        `;
        document.head.appendChild(style);
    }

    _onSelectionChange() {
        this.selectedExercise = this.exerciseSelect.value;
        this.selectedAnimal = this.animalSelect.value;
        this.exerciseTracker = this.exerciseTrackers[this.selectedExercise];
        
        // Update game title
        const exerciseNames = { chinup: 'chin-up', pushup: 'push-up', plank: 'plank', squat: 'squat', curl: 'curl'};
        const animalNames = { cat: 'cat', dog: 'dog', penguin: 'penguin', sloth: 'sloth', squirrel: 'squirrel', meme: 'meme' };
        const animalEmojis = { cat: '🐈', dog: '🐕', penguin: '🐧', sloth: '🦥', squirrel: '🐿️', meme: '🖼️' };
        
        this.gameTitle.textContent = `🏋️‍♂️ do a ${exerciseNames[this.selectedExercise]}, save a ${animalNames[this.selectedAnimal]} ${animalEmojis[this.selectedAnimal]}`;
        this.counterDisplay.textContent = `${animalNames[this.selectedAnimal].charAt(0).toUpperCase() + animalNames[this.selectedAnimal].slice(1)}s Saved: ${this.exerciseCount}`;
        
        this.exerciseTracker.reset();
        this._updatePlankStatusIndicator(false);
        this._updateIglooVisibility();
        this._clearWanderingAnimals();
        this._createWanderingAnimals();
    }

    async _loadAssets() {
        const textureLoader = new THREE.TextureLoader();
        
        // Load all animal textures
        const assetTypes = {
            cat: ['assets/cat.png', 'assets/cat2.png', 'assets/cat3.png', 'assets/cat4.png'],
            dog: ['assets/dog1.png', 'assets/dog2.png', 'assets/dog3.png', 'assets/dog4.png'],
            penguin: ['assets/penguin1.png', 'assets/penguin2.png', 'assets/penguin3.png', 'assets/penguin4.png'],
            sloth: ['assets/sloth1.png', 'assets/sloth2.png', 'assets/sloth3.png', 'assets/sloth4.png'],
            squirrel: ['assets/squirrel1.png', 'assets/squirrel2.png', 'assets/squirrel3.png', 'assets/squirrel4.png'],
            meme: ['assets/meme1.png', 'assets/meme2.png', 'assets/meme3.png', 'assets/meme4.png']
        };

        this.animalTextures = {};
        for (const [type, files] of Object.entries(assetTypes)) {
            this.animalTextures[type] = await this._loadTexturesWithFallback(
                textureLoader, files, (i) => this._createFallbackAnimalTexture(i, type)
            );
        }
        
        // Load other textures
        this.fireTexture = await this._loadTextureWithFallback(textureLoader, 'assets/fire.png', this._createFallbackFireTexture.bind(this));
        this.iglooTexture = await this._loadTextureWithFallback(textureLoader, 'assets/igloo.png', this._createFallbackIglooTexture.bind(this));
        this.jungleTexture = await this._loadTextureWithFallback(textureLoader, 'assets/acorn.png', this._createFallbackJungleTexture.bind(this));
    }

    async _loadTexturesWithFallback(loader, files, fallbackCreator) {
        const textures = [];
        for (let i = 0; i < files.length; i++) {
            try {
                textures.push(await this._loadSingleTexture(loader, files[i]));
            } catch (error) {
                console.warn(`Could not load ${files[i]}, using fallback`);
                textures.push(fallbackCreator(i));
            }
        }
        return textures.length > 0 ? textures : [fallbackCreator(0)];
    }

    async _loadTextureWithFallback(loader, file, fallbackCreator) {
        try {
            return await this._loadSingleTexture(loader, file);
        } catch (error) {
            console.warn(`Could not load ${file}, using fallback`);
            return fallbackCreator();
        }
    }

    _loadSingleTexture(loader, file) {
        return new Promise((resolve, reject) => {
            loader.load(file, 
                (texture) => {
                    texture.generateMipmaps = false;
                    texture.minFilter = THREE.LinearFilter;
                    texture.magFilter = THREE.LinearFilter;
                    resolve(texture);
                },
                undefined, reject
            );
        });
    }

    _createFallbackTexture(size, content, colors = ['#ff6b9d', '#9d6bff', '#6bff9d']) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = colors[0];
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#000';
        ctx.font = `${size * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText(content, size/2, size * 0.65);
        
        return this._createCanvasTexture(canvas);
    }

    _createFallbackAnimalTexture(index, animalType) {
        const emojis = { cat: '🐱', dog: '🐶', penguin: '🐧', sloth: '🦥', squirrel: '🐿️', meme: '😂' };
        return this._createFallbackTexture(64, emojis[animalType] || '😂');
    }

    _createFallbackFireTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 32;
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 32);
        gradient.addColorStop(0, '#ff4444');
        gradient.addColorStop(0.5, '#ff8800');
        gradient.addColorStop(1, '#ffff00');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 32, 32);
        return this._createCanvasTexture(canvas);
    }

    _createFallbackIglooTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128; canvas.height = 96;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#e8f4f8';
        ctx.beginPath();
        ctx.arc(64, 80, 50, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(64, 80, 15, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
        
        return this._createCanvasTexture(canvas);
    }

    _createFallbackJungleTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256; 
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        
        // Create a jungle-like gradient background
        const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        gradient.addColorStop(0, '#90EE90');  // Light green center
        gradient.addColorStop(0.5, '#228B22'); // Forest green middle
        gradient.addColorStop(1, '#006400');   // Dark green edge
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
        
        // Add some jungle texture details
        ctx.fillStyle = '#1a5a1a';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * 256;
            const y = Math.random() * 256;
            const size = Math.random() * 15 + 5;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Add palm frond-like shapes
        ctx.strokeStyle = '#2d7a2d';
        ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
            const startX = 128 + Math.random() * 60 - 30;
            const startY = 128 + Math.random() * 60 - 30;
            const endX = startX + Math.random() * 40 - 20;
            const endY = startY + Math.random() * 40 - 20;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
        }
        
        return this._createCanvasTexture(canvas);
    }

    _createCanvasTexture(canvas) {
        const texture = new THREE.CanvasTexture(canvas);
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        return texture;
    }

    _createBackgroundElements() {
        // Create igloo (existing code)
        if (this.iglooTexture) {
            this.iglooSprite = new THREE.Sprite(new THREE.SpriteMaterial({ 
                map: this.iglooTexture, transparent: true, alphaTest: 0.1
            }));
            
            const iglooScale = this.isMobile ? 160 : 280;
            this.iglooSprite.scale.set(iglooScale, iglooScale, 1);
            this._positionIgloo();
            this.iglooSprite.position.z = 50;
            this.iglooSprite.visible = false;
            this.scene.add(this.iglooSprite);
        }
        
        // Create jungle sprite
        if (this.jungleTexture) {
            this.jungleSprite = new THREE.Sprite(new THREE.SpriteMaterial({ 
                map: this.jungleTexture, 
                transparent: true, 
                alphaTest: 0.1,
                opacity: 0.9
            }));
            
            const jungleScale = this.isMobile ? 150 : 280;
            this.jungleSprite.scale.set(jungleScale, jungleScale, 1);
            this._positionJungle();
            this.jungleSprite.position.z = 8; // Behind saved animals (z=25) but above wandering animals (z=5)
            this.jungleSprite.visible = true; // Always visible
            this.scene.add(this.jungleSprite);
        }
    }

    _positionIgloo() {
        if (!this.iglooSprite) return;
        const { clientWidth: width } = this.renderDiv;
        this.iglooSprite.position.set(width / 2 - 90, 0, 8);
    }

    _positionJungle() {
        if (!this.jungleSprite) return;
        const { clientWidth: width, clientHeight: height } = this.renderDiv;
        // Position in top-right corner
        this.jungleSprite.position.set(width / 2 - 140, height / 2 - 140, 8);
    }

    _updateIglooVisibility() {
        if (!this.iglooSprite) return;
        this.iglooSprite.visible = this.selectedExercise === 'plank' && this.gameState === 'tracking';
    }

    _setupFireImages() {
        const fireCount = Math.ceil(window.innerWidth / 60);
        
        for (let i = 0; i < fireCount; i++) {
            const fireImg = document.createElement('img');
            fireImg.src = 'assets/fire.png';
            fireImg.className = 'fire-image';
            fireImg.style.animationDelay = `${Math.random() * 2.0}s`;
            fireImg.style.animationDuration = `${1.0 + Math.random() * 1.0}s`;
            
            fireImg.onerror = () => {
                Object.assign(fireImg.style, {
                    background: 'linear-gradient(to top, #ff4444, #ff8800, #ffff00)',
                    width: '60px', height: '60px'
                });
                fireImg.src = '';
            };
            
            this.fireContainer.appendChild(fireImg);
        }
    }

    _createAnimalSprite(isForSaving = false, textureIndex = null) {
        const textures = this.animalTextures[this.selectedAnimal];
        if (!textures || textures.length === 0) return null;
        
        const texture = textureIndex !== null && textureIndex < textures.length ? 
            textures[textureIndex] : textures[Math.floor(Math.random() * textures.length)];
        
        if (!texture) return null;
        
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ 
            map: texture, transparent: true, alphaTest: 0.1
        }));
        
        const scale = isForSaving ? this.config.savedAnimalScale : this.config.animalScale;
        sprite.scale.set(scale, scale, 1);
        sprite.position.z = isForSaving ? 25 : 10;
        
        return sprite;
    }

    // Helper method for plank tracker to get visible video parameters
    _getVisibleVideoParametersForPlank() {
        return this._getVisibleVideoParameters();
    }

    _createWanderingAnimals() {
        this._clearWanderingAnimals();
        
        const { clientWidth: width, clientHeight: height } = this.renderDiv;
        const bottomY = -height / 2 + 60;
        const textures = this.animalTextures[this.selectedAnimal];
        
        for (let i = 0; i < this.config.numWanderingAnimals; i++) {
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ 
                map: textures[Math.floor(Math.random() * textures.length)],
                transparent: true, alphaTest: 0.1
            }));
            
            sprite.scale.set(this.config.wanderingAnimalScale, this.config.wanderingAnimalScale, 1);
            sprite.position.set((Math.random() - 0.5) * width * 0.9, bottomY, 5);
            
            const wanderingAnimal = {
                sprite, targetX: sprite.position.x, moveSpeed: 0.3 + Math.random() * 0.4,
                rotationSpeed: (Math.random() - 0.5) * 0.015, baseY: bottomY, isAvailable: true,
                changeDirectionTime: Date.now() + Math.random() * 4000 + 3000,
                textureIndex: Math.floor(Math.random() * textures.length)
            };
            
            this.wanderingAnimals.push(wanderingAnimal);
            this.scene.add(sprite);
        }
    }

    _clearWanderingAnimals() {
        this.wanderingAnimals.forEach(animal => {
            this.scene.remove(animal.sprite);
            if (animal.sprite.material.map) animal.sprite.material.map.dispose();
            animal.sprite.material.dispose();
        });
        this.wanderingAnimals = [];
    }

    async _setupPoseTracking() {
        try {
            const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
            this.poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
                    delegate: 'GPU'
                },
                numPoses: this.numPosesToTrack,
                runningMode: 'VIDEO',
                outputSegmentationMasks: false
            });

            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false
            });
            this.videoElement.srcObject = stream;

            return new Promise(resolve => {
                this.videoElement.onloadedmetadata = () => resolve();
            });
        } catch (error) {
            console.error('Error setting up Pose Tracking or Webcam:', error);
            this._showError(`Webcam/Pose Tracking Error: ${error.message}. Please allow camera access.`);
            throw error;
        }
    }

    getHeadPosition() {
        if (this.poses[0]?.landmarks?.[0]?.visibility > 0.5) {
            const nose = this.poses[0].landmarks[0];
            const videoParams = this._getVisibleVideoParameters();
            if (videoParams) {
                const { clientWidth: canvasWidth, clientHeight: canvasHeight } = this.renderDiv;
                const lmOriginalX = nose.x * videoParams.videoNaturalWidth;
                const lmOriginalY = nose.y * videoParams.videoNaturalHeight;
                const normX_visible = (lmOriginalX - videoParams.offsetX) / videoParams.visibleWidth;
                const normY_visible = (lmOriginalY - videoParams.offsetY) / videoParams.visibleHeight;
                const x = (1 - normX_visible) * canvasWidth - canvasWidth / 2;
                const y = (1 - normY_visible) * canvasHeight - canvasHeight / 2;
                return new THREE.Vector3(x, y, 1);
            }
        }
        return null;
    }

    _getVisibleVideoParameters() {
        if (!this.videoElement || this.videoElement.videoWidth === 0 || this.videoElement.videoHeight === 0) return null;

        const vNatW = this.videoElement.videoWidth;
        const vNatH = this.videoElement.videoHeight;
        const rW = this.renderDiv.clientWidth;
        const rH = this.renderDiv.clientHeight;

        if (!vNatW || !vNatH || !rW || !rH) return null;

        const videoAR = vNatW / vNatH;
        const renderDivAR = rW / rH;

        let finalVideoPixelX, finalVideoPixelY, visibleVideoPixelWidth, visibleVideoPixelHeight;

        if (videoAR > renderDivAR) {
            const scale = rH / vNatH;
            const scaledVideoWidth = vNatW * scale;
            const totalCroppedPixelsX = (scaledVideoWidth - rW) / scale;
            finalVideoPixelX = totalCroppedPixelsX / 2;
            finalVideoPixelY = 0;
            visibleVideoPixelWidth = vNatW - totalCroppedPixelsX;
            visibleVideoPixelHeight = vNatH;
        } else {
            const scale = rW / vNatW;
            const scaledVideoHeight = vNatH * scale;
            const totalCroppedPixelsY = (scaledVideoHeight - rH) / scale;
            finalVideoPixelX = 0;
            finalVideoPixelY = totalCroppedPixelsY / 2;
            visibleVideoPixelWidth = vNatW;
            visibleVideoPixelHeight = vNatH - totalCroppedPixelsY;
        }

        if (visibleVideoPixelWidth <= 0 || visibleVideoPixelHeight <= 0) {
            return {
                offsetX: 0, offsetY: 0, visibleWidth: vNatW, visibleHeight: vNatH,
                videoNaturalWidth: vNatW, videoNaturalHeight: vNatH
            };
        }

        return {
            offsetX: finalVideoPixelX, offsetY: finalVideoPixelY,
            visibleWidth: visibleVideoPixelWidth, visibleHeight: visibleVideoPixelHeight,
            videoNaturalWidth: vNatW, videoNaturalHeight: vNatH
        };
    }

    _updatePlankStatusIndicator(isPlankActive) {
        if (!this.plankStatusIndicator) return;
        
        if (this.selectedExercise !== 'plank' || this.gameState !== 'tracking') {
            this.plankStatusIndicator.style.display = 'none';
            return;
        }
        
        this.plankStatusIndicator.style.display = 'block';
        
        if (isPlankActive) {
            this.plankStatusIndicator.innerHTML = '✅';
            this.plankStatusIndicator.style.color = '#4CAF50';
            this.plankStatusIndicator.style.filter = 'drop-shadow(0 0 10px #4CAF50)';
            this.plankStatusIndicator.style.animation = 'pulse-green 2s infinite';
        } else {
            this.plankStatusIndicator.innerHTML = '❌';
            this.plankStatusIndicator.style.color = '#f44336';
            this.plankStatusIndicator.style.filter = 'drop-shadow(0 0 10px #f44336)';
            this.plankStatusIndicator.style.animation = 'pulse-red 1s infinite';
        }
    }

    // Game state management
    _showError(message) {
        this.gameOverContainer.style.display = 'block';
        this.gameOverText.innerText = `ERROR: ${message}`;
        this.gameOverText.style.color = 'orange';
        this.restartHintText.style.display = 'block';
        this.gameState = 'error';
        this.poses.forEach(pose => pose.lineGroup && (pose.lineGroup.visible = false));
        this.startButton.style.display = 'none';
        this.counterContainer.style.display = 'none';
    }

    _showStartButton() {
        this.loadingText.style.display = 'none';
        this.startButton.style.display = 'block';
    }

    _resetGameState() {
        this.exerciseCount = 0;
        Object.values(this.exerciseTrackers).forEach(tracker => tracker.reset());
        this._clearAllAnimals();
        this._updateCounterDisplay();
    }

    _clearAllAnimals() {
        // Clear current animal
        if (this.currentAnimal) {
            this.currentAnimalData ? 
                this._returnAnimalToWandering(this.currentAnimalData, this.currentAnimal) :
                this._disposeAnimalSprite(this.currentAnimal);
            this.currentAnimal = null;
            this.currentAnimalData = null;
        }
        
        // Clear curl arm animals if curl exercise is selected
        if (this.selectedExercise === 'curl' && this.exerciseTracker) {
            this.exerciseTracker._clearArmAnimals();
        }
        
        // Clear saved animals
        this.savedAnimals.forEach(savedAnimal => {
            savedAnimal.wanderingAnimalData ? 
                this._returnAnimalToWandering(savedAnimal.wanderingAnimalData, savedAnimal.sprite) :
                this._disposeAnimalSprite(savedAnimal.sprite);
        });
        this.savedAnimals = [];
        
        // Clear drifting animal
        if (this.driftingAnimal) {
            this.driftingAnimal.wanderingAnimalData && 
                this._returnAnimalToWandering(this.driftingAnimal.wanderingAnimalData, this.driftingAnimal.sprite);
            this.driftingAnimal = null;
        }
    }

    _startGame() {
        if (this.gameState !== 'ready') return;
        this.audioManager.resumeContext();
        this._setGameState('tracking');
        this._resetGameState();
        this._updateIglooVisibility();
    }

    _restartGame() {
        this.gameOverContainer.style.display = 'none';
        this.poses.forEach(pose => pose.lineGroup && (pose.lineGroup.visible = false));
        this._setGameState('tracking');
        this._resetGameState();
        this._updateIglooVisibility();
    }

    _setGameState(state) {
        this.gameState = state;
        this.startScreenOverlay.style.display = state === 'tracking' ? 'none' : 'block';
        this.startButton.style.display = state === 'tracking' ? 'none' : 'block';
        this.counterContainer.style.display = state === 'tracking' ? 'block' : 'none';
        this.lastVideoTime = -1;
        this.clock.start();
    }

    _onResize() {
        const { clientWidth: width, clientHeight: height } = this.renderDiv;
        
        this.camera.left = width / -2;
        this.camera.right = width / 2;
        this.camera.top = height / 2;
        this.camera.bottom = height / -2;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height);
        this._updateFireImages();
        this._updateWanderingAnimalsOnResize();
        this._positionIgloo();
        this._positionJungle();
    }

    _updateWanderingAnimalsOnResize() {
        const bottomY = -this.renderDiv.clientHeight / 2 + 80;
        this.wanderingAnimals.forEach(animal => {
            animal.baseY = bottomY;
            animal.sprite.position.y = bottomY;
        });
    }

    _updateFireImages() {
        this.fireContainer.innerHTML = '';
        this._setupFireImages();
    }

    // Public methods for exercise trackers
    incrementExerciseCount() {
        this.exerciseCount++;
        this._updateCounterDisplay();
    }

    _updateCounterDisplay() {
        const animalNames = { cat: 'Cats', dog: 'Dogs', penguin: 'Penguins', sloth: 'Sloths', squirrel: 'Squirrels', meme: 'Memes' };
        this.counterDisplay.textContent = `${animalNames[this.selectedAnimal]} Saved: ${this.exerciseCount}`;
        this.counterDisplay.classList.remove('flash');
        this.counterDisplay.offsetHeight; // Force reflow
        this.counterDisplay.classList.add('flash');
        setTimeout(() => this.counterDisplay.classList.remove('flash'), 1200);
    }

    spawnAnimal(headPosition) {
        // For curl exercise, let the curl tracker handle its own animal spawning
        if (this.selectedExercise === 'curl') {
            return; // Curl tracker handles its own animals
        }
        
        if (this.currentAnimal || this.driftingAnimal) return;
        
        const availableAnimals = this.wanderingAnimals.filter(animal => animal.isAvailable);
        if (availableAnimals.length === 0) return;
        
        const selectedAnimal = availableAnimals[Math.floor(Math.random() * availableAnimals.length)];
        selectedAnimal.isAvailable = false;
        
        this.driftingAnimal = {
            sprite: selectedAnimal.sprite,
            startPosition: selectedAnimal.sprite.position.clone(),
            targetPosition: headPosition.clone(),
            wanderingAnimalData: selectedAnimal
        };
        
        // Adjust positioning based on exercise type
        const offset = this.selectedExercise === 'pushup' ? 0.3 : 0;
        this.driftingAnimal.targetPosition.y += this.config.animalScale * (this.config.animalHeadSpacing + offset);
        this.driftingAnimal.targetPosition.z = 10;
        this.driftStartTime = Date.now();
    }

    updateAnimalPosition(headPosition) {
        if (!headPosition) return;
        
        // For curl exercise, let the curl tracker handle animal positioning
        if (this.selectedExercise === 'curl') {
            return; // Curl tracker handles its own animal positioning
        }
        
        const offset = this.selectedExercise === 'pushup' ? 0.3 : 0;
        const yOffset = this.config.animalScale * (this.config.animalHeadSpacing + offset);
        
        if (this.currentAnimal) {
            this.currentAnimal.position.x = headPosition.x;
            this.currentAnimal.position.y = headPosition.y + yOffset;
        }
        
        if (this.driftingAnimal) {
            this.driftingAnimal.targetPosition.x = headPosition.x;
            this.driftingAnimal.targetPosition.y = headPosition.y + yOffset;
        }
    }

    saveAnimal() {
        // For curl exercise, let the curl tracker handle its own animal saving
        if (this.selectedExercise === 'curl') {
            return; // Curl tracker handles its own animal saving
        }
        
        let animalToSave = null;
        let animalData = null;
        
        if (this.currentAnimal && this.currentAnimalData) {
            animalToSave = this.currentAnimal;
            animalData = this.currentAnimalData;
        } else if (this.driftingAnimal?.sprite && this.driftingAnimal?.wanderingAnimalData) {
            animalToSave = this.driftingAnimal.sprite;
            animalData = this.driftingAnimal.wanderingAnimalData;
            this.driftingAnimal = null;
        }
        
        if (!animalToSave || !animalData) return;
        
        // Calculate target position (existing code)
        const { clientWidth: width, clientHeight: height } = this.renderDiv;
        const targetArea = this.selectedExercise === 'plank' && this.iglooSprite?.visible ? 
            { right: width / 2 - 20, left: width / 2 - 250, top: 100, bottom: -100 } :
            { right: width / 2, left: width / 2 - 300, top: height / 2 - 50, bottom: height / 2 - 200 };
        
        const margin = 10;
        const spacing = 50;
        const animalsPerRow = Math.floor((targetArea.right - targetArea.left - margin * 2) / spacing);
        const animalIndex = this.savedAnimals.length;
        const row = Math.floor(animalIndex / animalsPerRow);
        const col = animalIndex % animalsPerRow;
        
        const targetX = targetArea.left + margin + (col * spacing);
        const targetY = targetArea.top - margin - (row * spacing);
        
        const savedAnimal = {
            sprite: animalToSave,
            targetPosition: new THREE.Vector3(targetX, targetY, 40),
            isMoving: true,
            startTime: Date.now(),
            startPosition: animalToSave.position.clone(),
            wanderingAnimalData: animalData,
            animationDuration: 2000
        };
        
        this.savedAnimals.push(savedAnimal);
        this.currentAnimal = null;
        this.currentAnimalData = null;
        
        // Clean up old saved animals
        if (this.savedAnimals.length > this.config.maxSavedAnimalsVisible) {
            const oldAnimal = this.savedAnimals.shift();
            oldAnimal.wanderingAnimalData ? 
                this._returnAnimalToWandering(oldAnimal.wanderingAnimalData, oldAnimal.sprite) :
                this._disposeAnimalSprite(oldAnimal.sprite);
        }
    }

    _returnAnimalToWandering(wanderingAnimalData, sprite) {
        const { clientWidth: width, clientHeight: height } = this.renderDiv;
        const bottomY = -height / 2 + 80;
        
        sprite.scale.set(this.config.wanderingAnimalScale, this.config.wanderingAnimalScale, 1);
        sprite.position.set((Math.random() - 0.5) * width * 0.9, bottomY, 5);
        sprite.rotation.z = 0;
        
        Object.assign(wanderingAnimalData, {
            isAvailable: true,
            targetX: sprite.position.x,
            baseY: bottomY,
            changeDirectionTime: Date.now() + Math.random() * 4000 + 3000
        });
    }

    _disposeAnimalSprite(sprite) {
        this.scene.remove(sprite);
        if (sprite.material.map) sprite.material.map.dispose();
        sprite.material.dispose();
    }

    // Animation update methods
    _updateWanderingAnimals() {
        const currentTime = Date.now();
        const { clientWidth: width } = this.renderDiv;
        
        this.wanderingAnimals.forEach(animal => {
            if (!animal.isAvailable) return;
            
            // Direction changes
            if (currentTime > animal.changeDirectionTime) {
                animal.targetX = (Math.random() - 0.5) * width * 0.9;
                animal.changeDirectionTime = currentTime + Math.random() * 4000 + 3000;
            }
            
            // Movement
            const deltaX = animal.targetX - animal.sprite.position.x;
            if (Math.abs(deltaX) > 5) {
                const moveDirection = Math.sign(deltaX);
                animal.sprite.position.x += moveDirection * animal.moveSpeed;
                animal.sprite.scale.x = Math.abs(animal.sprite.scale.x) * (moveDirection > 0 ? 1 : -1);
            }
            
            // Animation
            const bobOffset = Math.sin(currentTime * 0.002 + animal.sprite.position.x * 0.01) * 3;
            animal.sprite.position.y = animal.baseY + bobOffset;
            animal.sprite.rotation.z += animal.rotationSpeed;
            
            if (Math.abs(animal.sprite.rotation.z) > 0.2) {
                animal.rotationSpeed *= -0.8;
            }
        });
    }

    _updateDriftingAnimal() {
        if (!this.driftingAnimal) return;
        
        const elapsed = Date.now() - this.driftStartTime;
        const progress = Math.min(elapsed / this.config.driftDuration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        
        const { sprite, startPosition, targetPosition } = this.driftingAnimal;
        
        sprite.position.x = startPosition.x + (targetPosition.x - startPosition.x) * easedProgress;
        sprite.position.z = startPosition.z + (targetPosition.z - startPosition.z) * easedProgress;
        
        const arcHeight = 70;
        const yLinear = startPosition.y + (targetPosition.y - startPosition.y) * easedProgress;
        const arcOffset = Math.sin(easedProgress * Math.PI) * arcHeight;
        sprite.position.y = yLinear + arcOffset;
        
        const startScale = this.config.wanderingAnimalScale;
        const endScale = this.config.animalScale;
        const currentScale = startScale + (endScale - startScale) * easedProgress;
        sprite.scale.set(currentScale, currentScale, 1);
        
        if (progress >= 1) {
            this.currentAnimal = sprite;
            this.currentAnimalData = this.driftingAnimal.wanderingAnimalData;
            this.driftingAnimal = null;
        }
    }

    _updateSavedAnimals() {
        const currentTime = Date.now();
        
        this.savedAnimals.forEach(savedAnimal => {
            if (!savedAnimal.isMoving) return;
            
            const elapsed = currentTime - savedAnimal.startTime;
            const progress = Math.min(elapsed / savedAnimal.animationDuration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            
            const { sprite, startPosition, targetPosition } = savedAnimal;
            
            sprite.position.x = startPosition.x + (targetPosition.x - startPosition.x) * easedProgress;
            sprite.position.z = startPosition.z + (targetPosition.z - startPosition.z) * easedProgress;
            
            const arcHeight = 80;
            const yLinear = startPosition.y + (targetPosition.y - startPosition.y) * easedProgress;
            const arcOffset = Math.sin(easedProgress * Math.PI) * arcHeight;
            sprite.position.y = yLinear + arcOffset;
            
            const startScale = this.config.animalScale;
            const endScale = this.config.savedAnimalScale;
            const currentScale = startScale + (endScale - startScale) * easedProgress;
            sprite.scale.set(currentScale, currentScale, 1);
            
            if (progress >= 1) {
                savedAnimal.isMoving = false;
                savedAnimal.sprite.position.copy(savedAnimal.targetPosition);
                savedAnimal.sprite.scale.set(this.config.savedAnimalScale, this.config.savedAnimalScale, 1);
            }
        });
    }

    _animate() {
        requestAnimationFrame(() => this._animate());
        
        if (this.gameState === 'tracking') {
            this._updatePose();
            this._updateDriftingAnimal();
            this._updateSavedAnimals();
            
            // Update plank status indicator
            if (this.selectedExercise === 'plank' && this.exerciseTrackers.plank) {
                const plankState = this.exerciseTrackers.plank.getState();
                this._updatePlankStatusIndicator(plankState.isActive);
                // The plank tracker handles its own walking animals internally
            }
        }
        
        this._updateWanderingAnimals();
        this.renderer.render(this.scene, this.camera);
    }

    // Helper method for plank tracker to create walking animal sprites
    _createAnimalSpriteForPlank() {
        return this._createAnimalSprite(false);
    }

    _updatePose() {
        if (!this.poseLandmarker || !this.videoElement.srcObject || 
            this.videoElement.readyState < 2 || this.videoElement.videoWidth === 0) return;

        const videoTime = this.videoElement.currentTime;
        if (videoTime <= this.lastVideoTime) return;

        this.lastVideoTime = videoTime;
        try {
            const results = this.poseLandmarker.detectForVideo(this.videoElement, performance.now());
            if (!results?.landmarks?.length) {
                this.poses.forEach(p => p.lineGroup && (p.lineGroup.visible = false));
                return;
            }

            const videoParams = this._getVisibleVideoParameters();
            if (!videoParams) return;

            const { clientWidth: canvasWidth, clientHeight: canvasHeight } = this.renderDiv;

            this.poses.forEach((pose, i) => {
                if (results.landmarks[i]?.length > 0) {
                    const currentRawLandmarks = results.landmarks[i];
                    
                    if (!this.lastLandmarkPositions[i] || this.lastLandmarkPositions[i].length !== currentRawLandmarks.length) {
                        this.lastLandmarkPositions[i] = currentRawLandmarks.map(lm => ({ ...lm }));
                    }

                    const smoothedLandmarks = currentRawLandmarks.map((lm, lmIndex) => {
                        const prevLm = this.lastLandmarkPositions[i][lmIndex];
                        return {
                            x: this.smoothingFactor * lm.x + (1 - this.smoothingFactor) * prevLm.x,
                            y: this.smoothingFactor * lm.y + (1 - this.smoothingFactor) * prevLm.y,
                            z: this.smoothingFactor * lm.z + (1 - this.smoothingFactor) * prevLm.z,
                            visibility: lm.visibility
                        };
                    });

                    this.lastLandmarkPositions[i] = smoothedLandmarks.map(lm => ({ ...lm }));
                    pose.landmarks = smoothedLandmarks;

                    // Track exercise movement
                    if (this.gameState === 'tracking' && this.exerciseTracker) {
                        this.exerciseTracker.trackMovement(smoothedLandmarks);
                        
                        // Update animal position for non-plank and non-curl exercises
                        if (this.selectedExercise !== 'plank' && this.selectedExercise !== 'curl' && this.currentAnimal) {
                            const headPosition = this.getHeadPosition();
                            if (headPosition) {
                                this.updateAnimalPosition(headPosition);
                            }
                        }
                    }

                    // Update pose visuals
                    this._updatePoseVisuals(i, smoothedLandmarks, videoParams, canvasWidth, canvasHeight);
                    pose.lineGroup.visible = true;
                } else {
                    pose.landmarks = null;
                    if (pose.lineGroup) pose.lineGroup.visible = false;
                }
            });
        } catch (error) {
            console.error("Error during pose detection:", error);
        }
    }

    _updatePoseVisuals(poseIndex, landmarks, videoParams, canvasWidth, canvasHeight) {
        const pose = this.poses[poseIndex];
        const lineGroup = pose.lineGroup;
        
        this._clearLineGroup(lineGroup);

        if (!landmarks?.length || !videoParams) {
            lineGroup.visible = false;
            return;
        }

        // Convert landmarks to 3D positions
        const points3D = landmarks.map(lm => {
            const lmOriginalX = lm.x * videoParams.videoNaturalWidth;
            const lmOriginalY = lm.y * videoParams.videoNaturalHeight;
            const normX_visible = Math.max(0, Math.min(1, (lmOriginalX - videoParams.offsetX) / videoParams.visibleWidth));
            const normY_visible = Math.max(0, Math.min(1, (lmOriginalY - videoParams.offsetY) / videoParams.visibleHeight));
            const x = (1 - normX_visible) * canvasWidth - canvasWidth / 2;
            const y = (1 - normY_visible) * canvasHeight - canvasHeight / 2;
            const isVisible = lm.visibility > 0.3;
            return new THREE.Vector3(x, y, isVisible ? 1.1 : -10000);
        });

        const lineZ = 1.0;
        const circleRadius = 6;

        // Draw connection lines
        this.poseConnections.forEach(conn => {
            if (conn[0] >= points3D.length || conn[1] >= points3D.length) return;
            const [p1, p2] = [points3D[conn[0]], points3D[conn[1]]];
            if (p1?.z > -1000 && p2?.z > -1000) {
                const geometry = new THREE.BufferGeometry().setFromPoints([
                    p1.clone().setZ(lineZ), p2.clone().setZ(lineZ)
                ]);
                lineGroup.add(new THREE.Line(geometry, this.materials.poseLine));
            }
        });

        // Draw circles on keypoints
        this.poseKeypointIndices.forEach(kpIndex => {
            if (kpIndex >= points3D.length) return;
            const landmarkPosition = points3D[kpIndex];
            if (landmarkPosition?.z > -1000) {
                const material = new THREE.MeshBasicMaterial({ color: 0xffcb00 });
                const circleGeometry = new THREE.CircleGeometry(circleRadius, 16);
                const circle = new THREE.Mesh(circleGeometry, material);
                circle.position.copy(landmarkPosition);
                circle.position.z = lineZ + 0.1;
                lineGroup.add(circle);
            }
        });

        lineGroup.visible = true;
    }

    _clearLineGroup(lineGroup) {
        while (lineGroup.children.length) {
            const child = lineGroup.children[0];
            lineGroup.remove(child);
            if (child.geometry) child.geometry.dispose();
        }
    }

    start() {
        this.renderDiv.addEventListener('click', () => {
            this.audioManager.resumeContext();
            if (['error', 'paused'].includes(this.gameState)) {
                this._restartGame();
            }
        });
    }
}