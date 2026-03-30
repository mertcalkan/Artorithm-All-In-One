import * as THREE from 'three';

export class FlyMovement {
    constructor(character, config = {}) {
        this.character = character;
        this.maxFlySpeed = config.maxFlySpeed || 10;
        this.verticalControlSensitivity = config.verticalControlSensitivity || 5;
        this.forwardSpeedMultiplier = config.forwardSpeedMultiplier || 0.5;
        this.hoverGravity = config.hoverGravity || 1;
        // --- new variables ---
        this.rotationSpeed = config.rotationSpeed || 5; // Dönüş hızı
        this.minAltitude = 5; // Karakterin inebileceği minimum yükseklik
      // --- GÜNCELLEME: İVMELİ HAREKET İÇİN ---
        this.smoothingFactor = 0.05;
        this.lateralSmoothingFactor = 0.08; // Yanal hareket için ayrı ve biraz daha hızlı bir yumuşatma
        this.targetVelocity = new THREE.Vector3();
        this.currentVelocity = new THREE.Vector3();
        this.leftHandHorizontal = 0;
        this.rollFactor = 0.5;
        this.strafeSpeed = 12; // Yana kayma hızını biraz artırdık
        // --- BİTTİ ---
        this.currentPointingDirection = new THREE.Vector3(0, 0, 1); // Başlangıç yönü
        // --- update ---
        this.currentVelocity = new THREE.Vector3();
        this.verticalInputIntensity = 0;
        this.enabled = false;
    }

   
    handleRightHandPointingDirectionChanged(direction) {
        if (this.enabled && direction.lengthSq() > 0) {
            // Uçuşta hem yatay hem dikey yönü hesaba katalım
            this.currentPointingDirection.copy(direction).normalize();
        }
    }
    handleRightHandVerticalMotionDetected(intensity) {
        if (this.enabled) {
            this.verticalInputIntensity = intensity;
        }
    }

    update(deltaTime) {
        if (!this.enabled) return;
        // --- YENİ: DÖNÜŞ MANTIĞI ---
        // Karakterin ileri vektörünü (0,0,1) alıp, elin yönüne doğru yumuşakça döndür
        const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 0, 1),
            this.currentPointingDirection
        );
        this.character.quaternion.slerp(targetQuaternion, this.rotationSpeed * deltaTime);
           // --- YENİ: SAVRULMA (ROLL) EFEKTİ ---
        // Karakteri sol elin pozisyonuna göre Z ekseninde döndürerek yana yatma efekti ver
        const targetRoll = -this.leftHandHorizontal * this.rollFactor;
        this.character.rotation.z = THREE.MathUtils.lerp(this.character.rotation.z, targetRoll, 0.1);
        // --- BİTTİ ---
        // --- BİTTİ ---

        // Dikey hızı hesapla
        let verticalMovement = this.verticalInputIntensity * this.verticalControlSensitivity;
        if (Math.abs(this.verticalInputIntensity) < 0.1) {
            verticalMovement -= this.hoverGravity;
        }
        this.currentVelocity.y += verticalMovement * deltaTime;

        // İleri hızı hesapla
        // Artık sadece ileri değil, karakterin baktığı yöne doğru hareket edeceğiz
        const forwardDirection = new THREE.Vector3(0, 0, 1).applyQuaternion(this.character.quaternion);
        const forwardSpeed = this.maxFlySpeed ; // Uçuşta sabit bir ileri hız verelim

        const horizontalVelocity = forwardDirection.multiplyScalar(forwardSpeed);
        this.currentVelocity.x = horizontalVelocity.x;
        this.currentVelocity.z = horizontalVelocity.z;

        if (this.currentVelocity.length() > this.maxFlySpeed) {
            this.currentVelocity.normalize().multiplyScalar(this.maxFlySpeed);
        }

        // Hareketi uygula
        this.character.position.add(this.currentVelocity.clone().multiplyScalar(deltaTime));

        // --- YENİ: YER ALTINA GİRME ENGELİ ---
        // Karakterin pozisyonunu minimum irtifanın altına düşmeyecek şekilde limitle
        this.character.position.y = Math.max(this.character.position.y, this.minAltitude);
        // --- BİTTİ ---

        // Girdi bittiğinde intensity'yi sıfırla ki sürekli yükselmesin/alçalmasın
        this.verticalInputIntensity = 0;
    }
}