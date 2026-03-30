import * as THREE from 'three';

export class RunMovement {
    constructor(character, config = {}) {
        this.character = character;
        this.runSpeed = config.runSpeed || 8; // <-- HIZI ARTIRDIK
        this.rotationSpeed = config.rotationSpeed || 7;
        this.roadWidth = 3.5; // Karakterin genişliğini hesaba katarak daralttık

        // --- YENİ: Akıcı Hareket ve Yan Kontrol İçin ---
        this.strafeSpeed = 6; // Yanlara kayma hızı
        this.targetVelocity = new THREE.Vector3();
        this.currentVelocity = new THREE.Vector3();
        this.smoothingFactor = 0.1; // Yumuşatma faktörü
        this.leftHandHorizontal = 0; // Sol elin pozisyonunu saklar
        // --- BİTTİ ---

        this.currentPointingDirection = new THREE.Vector3(0, 0, 1);
        this.enabled = false;
    }
    handleLeftHandHorizontal(position) {
        this.leftHandHorizontal = position;
    }
    handleRightHandPointingDirectionChanged(direction) {
        if (this.enabled && direction.lengthSq() > 0) {
            // Y eksenini sıfırlayarak yönü yere paralel hale getir
            this.currentPointingDirection.set(direction.x, 0, direction.z).normalize();
        }
    }

    update(deltaTime) {
        if (!this.enabled) {
            this.currentVelocity.lerp(new THREE.Vector3(0,0,0), this.smoothingFactor); // Durduğunda yavaşla
            return;
        }

        const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.currentPointingDirection);
        this.character.quaternion.slerp(targetQuaternion, this.rotationSpeed * deltaTime);

        const forwardMovement = this.character.getWorldDirection(new THREE.Vector3()).multiplyScalar(this.runSpeed);
        const strafeMovement = this.character.getWorldDirection(new THREE.Vector3()).cross(this.character.up).multiplyScalar(this.leftHandHorizontal * this.strafeSpeed);
        
        this.targetVelocity.copy(forwardMovement).add(strafeMovement);
        this.currentVelocity.lerp(this.targetVelocity, this.smoothingFactor); // Hızı yumuşakça hedefe yaklaştır

        this.character.position.add(this.currentVelocity.clone().multiplyScalar(deltaTime));

        this.character.position.x = THREE.MathUtils.clamp(this.character.position.x, -this.roadWidth, this.roadWidth);
    }
}