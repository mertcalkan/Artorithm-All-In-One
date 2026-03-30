// js/handTracking.js

export class HandTracker {
  constructor(videoElement, onUpdateCallback) {
    this.videoElement = videoElement;
    this.onUpdateCallback = onUpdateCallback;
    this.hands = null;
    this.camera = null;
    this.enabled = true;
    
    // DÜZELTME 2: Çifte başlatmayı (çökmeyi) engellemek için durum kontrolü eklendi.
    this.isInitialized = false; 
  }

  detectGesture(landmarks) {
    if (landmarks.length === 0) return 'unknown';
    const hand = landmarks[0];
    if (hand.length < 21) return 'unknown';
    
    const fingerTips = [8, 12, 16, 20];
    const fingerPips = [6, 10, 14, 18];
    let extendedFingers = 0;
    
    for (let i = 0; i < fingerTips.length; i++) {
      if (hand[fingerTips[i]].y < hand[fingerPips[i]].y) extendedFingers++;
    }
    
    const thumbExtended = Math.abs(hand[4].x - hand[3].x) > 0.05;
    if (thumbExtended) extendedFingers++;
    
    if (extendedFingers >= 4) return 'open';
    if (extendedFingers <= 1) return 'closed';
    return 'unknown';
  }

  onResults(results) {
    if (!this.enabled) return;

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const hand = results.multiHandLandmarks[0];
      const wrist = hand[0];
      const middleMcp = hand[9];
      const palmX = (wrist.x + middleMcp.x) / 2;
      const palmY = (wrist.y + middleMcp.y) / 2;
      
      const gesture = this.detectGesture(results.multiHandLandmarks);
      
      const resultData = {
        gesture,
        position: { x: 1 - palmX, y: palmY }, 
        landmarks: results.multiHandLandmarks,
      };

      if (this.onUpdateCallback) this.onUpdateCallback(resultData);
    } else {
      if (this.onUpdateCallback) {
        this.onUpdateCallback({ gesture: 'unknown', position: null, landmarks: null });
      }
    }
  }

  start() {
    // DÜZELTME 2 (Devamı): Eğer zaten başlatıldıysa, tekrar çalıştırıp WASM motorunu çökertmesini engelle.
    if (this.isInitialized) return; 
    this.isInitialized = true;
    this.enabled = true;

    this.hands = new window.Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });
    
    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.5,
    });
    
    this.hands.onResults(this.onResults.bind(this));
    
    this.camera = new window.Camera(this.videoElement, {
      onFrame: async () => {
        if (this.hands && this.enabled) {
          await this.hands.send({ image: this.videoElement });
        }
      },
      width: 640, height: 480,
    });
    this.camera.start();
  }

  stop() {
    this.enabled = false;
    if (this.camera) {
      this.camera.stop();
      this.camera = null;
    }
    if (this.hands) {
      this.hands.close();
      this.hands = null;
    }
    this.isInitialized = false;
  }
}