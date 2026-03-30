import * as THREE from 'three';

export class CameraManager {
    constructor(camera, player, config = {}) {
        this.camera = camera;
        this.player = player; // Oyuncunun THREE.Object3D'si
        this.runModeOffset = config.runModeOffset || new THREE.Vector3(0, 2, -5);
        this.flyModeOffset = config.flyModeOffset || new THREE.Vector3(0, 5, -10);
        this.smoothSpeed = config.smoothSpeed || 0.125;
        
        this.targetOffset = this.runModeOffset;
    }

    setCameraMode(mode) { // mode: 'Run' veya 'Fly'
        this.targetOffset = (mode === 'Run') ? this.runModeOffset : this.flyModeOffset;
    }

    update(deltaTime) {
        // İstenen pozisyonu hesapla (karakterin arkası)
        const desiredPosition = this.player.position.clone().add(this.targetOffset);
        
        // Kamerayı yumuşak bir şekilde hedefe doğru hareket ettir
        this.camera.position.lerp(desiredPosition, this.smoothSpeed);
        
        // Kameranın karaktere bakmasını sağla
        this.camera.lookAt(this.player.position);
    }
}