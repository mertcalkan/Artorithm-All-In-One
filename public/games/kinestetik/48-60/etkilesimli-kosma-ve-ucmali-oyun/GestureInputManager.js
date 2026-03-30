import * as THREE from 'three';
import {
    HandData,
    HandGestureType
} from './HandData.js';

// Mediapipe landmark indexleri (Unity kodundaki sabitlere karşılık)
const THUMB_TIP = 4;
const INDEX_FINGER_TIP = 8;
const MIDDLE_FINGER_MCP = 9; // MCP (Metacarpophalangeal)
const WRIST = 0;
const INDEX_FINGER_MCP = 5;
const PINKY_MCP = 17;

export class GestureInputManager extends THREE.EventDispatcher {
    constructor(config = {}) {
        super();
        this.pinchThreshold = config.pinchThreshold || 0.05; // 0.03'ten 0.05'e yükselt
        this.minHandConfidence = config.minHandConfidence || 0.5; // 0.7'den 0.5'e düşür
        this.verticalMotionSensitivity = config.verticalMotionSensitivity || 0.01; // 0.005'ten 0.01'e yükselt

        this.lastRightHandWristPosition = new THREE.Vector3();
    }

    // Bu metod, her video karesinde Mediapipe'den gelen sonuçlarla çağrılacak.
    // Bu metod, her video karesinde Mediapipe'den gelen sonuçlarla çağrılacak.
    processMediapipeResults(results) {
        // Mediapipe sonuçlarını HandData formatına dönüştür
        let leftHandJoints = [],
            rightHandJoints = [];
        let leftHandConfidence = 0,
            rightHandConfidence = 0;

        // HATA BURADAYDI: `results.handedness` yerine `results.handednesses` olmalı.
        if (results.handednesses && results.handednesses.length > 0) { // <-- DÜZELTME 1: "handednesses" ve ek bir kontrol
            results.handednesses.forEach((hand, index) => {
                const joints = results.landmarks[index];
                if (hand[0].categoryName === 'Left') {
                    leftHandJoints = joints;
                    // HATA BURADAYDI: `results.handedness` yerine `results.handednesses` olmalı.
                    leftHandConfidence = results.handednesses[index][0].score; // <-- DÜZELTME 2: "handednesses"
                } else if (hand[0].categoryName === 'Right') {
                    rightHandJoints = joints;
                    // HATA BURADAYDI: `results.handedness` yerine `results.handednesses` olmalı.
                    rightHandConfidence = results.handednesses[index][0].score; // <-- DÜZELTME 3: "handednesses"
                }
            });
        }

        const handData = new HandData(leftHandJoints, rightHandJoints, leftHandConfidence, rightHandConfidence);

        // Şimdi Unity'deki ProcessHandData mantığını uygula
        this.processHandData(handData);
    }


    processHandData(data) {
        let leftHandVisible = data.leftHandConfidence >= this.minHandConfidence;
        let rightHandVisible = data.rightHandConfidence >= this.minHandConfidence;

        // Sadece sol el görünüyorsa veya her iki el de görünüyorsa Koşu modunu tetikle
        if (leftHandVisible) {
            this.dispatchEvent({
                type: 'handPresenceChanged',
                hand: 'Left'
            });
        }
        // Sadece sağ el görünüyorsa Uçuş modunu tetikle
        else if (rightHandVisible) {
            this.dispatchEvent({
                type: 'handPresenceChanged',
                hand: 'Right'
            });
        }
        // Hiç el görünmüyorsa veya güvenilmezse, durumu bildir
        else {
            this.dispatchEvent({
                type: 'handPresenceChanged',
                hand: 'None'
            });
        }
        if (leftHandVisible) {
            const wrist = data.getLeftHandJointPosition(WRIST);
            // x pozisyonunu (0=sol, 1=sağ) alıp (-1, 1) aralığına çeviriyoruz.
            const horizontalPosition = (wrist.x - 0.5) * 2;
            this.dispatchEvent({
                type: 'leftHandHorizontalPosition',
                position: horizontalPosition
            });
        } else {
            // El görünmüyorsa merkezde (0) olduğunu varsay
            this.dispatchEvent({
                type: 'leftHandHorizontalPosition',
                position: 0
            });
        }
        // Hareket kontrolleri için verileri göndermeye devam et
        if (rightHandVisible) {
            const wrist = data.getRightHandJointPosition(WRIST);
            const indexMcp = data.getRightHandJointPosition(INDEX_FINGER_MCP);
            const pinkyMcp = data.getRightHandJointPosition(PINKY_MCP);
            const palmNormal = new THREE.Vector3().crossVectors(
                new THREE.Vector3().subVectors(pinkyMcp, wrist),
                new THREE.Vector3().subVectors(indexMcp, wrist)
            ).normalize();
            this.dispatchEvent({
                type: 'rightHandPointingDirectionChanged',
                direction: palmNormal
            });

            const currentWristPos = data.getRightHandJointPosition(WRIST);
            const verticalMovement = currentWristPos.y - this.lastRightHandWristPosition.y;
            if (Math.abs(verticalMovement) > this.verticalMotionSensitivity) {
                const intensity = verticalMovement / this.verticalMotionSensitivity;
                this.dispatchEvent({
                    type: 'rightHandVerticalMotionDetected',
                    intensity: intensity
                });
            }
            this.lastRightHandWristPosition.copy(currentWristPos);
        }
    }
}