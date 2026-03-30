import * as THREE from 'three';

// HandGestureType enum'ının karşılığı
export const HandGestureType = {
    None: 'None',
    LeftPinch: 'LeftPinch',
};

// HandData sınıfı
export class HandData {
    constructor(leftHandJoints = [], rightHandJoints = [], leftHandConfidence = 0, rightHandConfidence = 0) {
        this.leftHandJoints = leftHandJoints.map(p => new THREE.Vector3(p.x, p.y, p.z));
        this.rightHandJoints = rightHandJoints.map(p => new THREE.Vector3(p.x, p.y, p.z));
        this.leftHandConfidence = leftHandConfidence;
        this.rightHandConfidence = rightHandConfidence;
    }

    getLeftHandJointPosition(jointIndex) {
        if (this.leftHandJoints && jointIndex < this.leftHandJoints.length) {
            return this.leftHandJoints[jointIndex];
        }
        return new THREE.Vector3(); // Boş Vector3 döndür
    }

    getRightHandJointPosition(jointIndex) {
        if (this.rightHandJoints && jointIndex < this.rightHandJoints.length) {
            return this.rightHandJoints[jointIndex];
        }
        return new THREE.Vector3();
    }
}