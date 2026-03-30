import * as THREE from 'three';
import {
    RunMovement
} from './RunMovement.js';
import {
    FlyMovement
} from './FlyMovement.js';
import {
    HandGestureType
} from './HandData.js';

export const PlayerMovementMode = {
    Run: 'Run',
    Fly: 'Fly',
};

export class PlayerController {
    constructor(character, gestureInputManager, cameraManager, gameUIManager) {
        this.character = character;
        this.gestureInputManager = gestureInputManager;
        this.cameraManager = cameraManager;
        this.gameUIManager = gameUIManager;
        this.targetY = 0.9; // Karakterin başlangıç ve koşu yüksekliği
        this.isTransitioning = false;
        this.runMovement = new RunMovement(this.character);
        this.flyMovement = new FlyMovement(this.character);
        this.isLanding = false;
        this.landingTargetPosition = new THREE.Vector3(); // <-- YENİ: İniş hedefi
        this.currentMode = PlayerMovementMode.Run;
        this.setMovementMode(this.currentMode);
        this.gameUIManager.updateMovementModeDisplay(this.currentMode);
        this.setupEventListeners();
    }

    // PlayerController.js -> setupEventListeners metodu içinde

    setupEventListeners() {
        this.gestureInputManager.addEventListener('handPresenceChanged', (event) => this.handleHandPresence(event.hand));

        this.gestureInputManager.addEventListener('rightHandPointingDirectionChanged', (event) => {
            this.runMovement.handleRightHandPointingDirectionChanged(event.direction);
            // --- BU SATIRI EKLEYİN ---
            this.flyMovement.handleRightHandPointingDirectionChanged(event.direction);
        });
        this.gestureInputManager.addEventListener('leftHandHorizontalPosition', (event) => {
            // Veriyi hem koşu hem de uçuş modülüne gönder
            this.runMovement.handleLeftHandHorizontal(event.position);
            // this.flyMovement.handleLeftHandHorizontal(event.position);
        });
        this.gestureInputManager.addEventListener('rightHandVerticalMotionDetected', (event) => {
            this.flyMovement.handleRightHandVerticalMotionDetected(event.intensity);
        });
    }
    handleHandPresence(hand) {
        // İniş animasyonu sırasında mod değiştirme
        if (this.isLanding) return;

        if (hand === 'Left') {
            this.setMovementMode(PlayerMovementMode.Run);
        } else if (hand === 'Right') {
            this.setMovementMode(PlayerMovementMode.Fly);
        } else {
            // Hiç el görünmüyorsa güvenli mod olan Koşu moduna geç
            this.setMovementMode(PlayerMovementMode.Run);
        }
    }
    handleGestureDetected(gesture) {
        if (gesture === HandGestureType.LeftPinch) {
            this.toggleMovementMode();
        }
    }

    toggleMovementMode() {
        const newMode = (this.currentMode === PlayerMovementMode.Run) ? PlayerMovementMode.Fly : PlayerMovementMode.Run;
        this.setMovementMode(newMode);
    }

    setMovementMode(newMode) {
        if (this.currentMode === newMode) return;

        // UÇUŞTAN KOŞUYA GEÇİŞİ TESPİT ET
        if (this.currentMode === PlayerMovementMode.Fly && newMode === PlayerMovementMode.Run) {
            this.isLanding = true;
            // En yakın yolun merkezine (x=0) iniş hedefi belirle
            this.landingTargetPosition.set(0, 0.9, this.character.position.z);
        }

        this.currentMode = newMode;
        console.log(`Switched to ${this.currentMode} Mode.`);

        if (this.currentMode === PlayerMovementMode.Run) {
            this.runMovement.enabled = true;
            this.flyMovement.enabled = false;
        } else {
            this.runMovement.enabled = false;
            this.flyMovement.enabled = true;
        }

        this.cameraManager.setCameraMode(this.currentMode);
        this.gameUIManager.updateMovementModeDisplay(this.currentMode);
    }

    setFlyingPose() {
        // Uçuş pozisyonu için animasyonlar (örneğin kollar ileri)
        // Bu kısım daha sonra iskelet animasyonu ile geliştirilebilir.
        // Şimdilik pelerini daha dinamik hale getirelim.
        if (this.character.userData.cape) {
            this.character.userData.cape.rotation.x = Math.PI / 2.5; // Uçarken pelerin daha yatay olsun
        }
    }
    setRunningPose() {
        // Koşu pozisyonu
        if (this.character.userData.cape) {
            this.character.userData.cape.rotation.x = Math.PI / 12; // Yerdeyken daha dikey
        }
    }

    update(deltaTime) {
        if (this.isLanding) {
            // Karakteri yumuşakça iniş hedefine doğru hareket ettir
            this.character.position.lerp(this.landingTargetPosition, 0.05);
            // Yeterince yaklaştıysa inişi tamamla
            if (this.character.position.distanceTo(this.landingTargetPosition) < 0.2) {
                this.isLanding = false;
                this.character.position.copy(this.landingTargetPosition); // Tam hedefe oturt
            }
            // İniş sırasında başka hareket olmasın
            return;
        }



        this.runMovement.update(deltaTime);
        this.flyMovement.update(deltaTime);

        // Pelerin animasyonu
        if (this.character.userData.cape) {
            this.character.userData.cape.rotation.z = Math.sin(performance.now() * 0.005) * 0.1;
        }
    }
}