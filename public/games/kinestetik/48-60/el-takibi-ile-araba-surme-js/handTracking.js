// MediaPipe is loaded via CDN script tags and available globally
const { Hands, HAND_CONNECTIONS } = window;
const { Camera } = window;
const { drawConnectors, drawLandmarks } = window;

export class HandTrackingManager {
  constructor() {
    this.hands = null;
    this.camera = null;
    this.videoElement = null;
    this.canvasElement = null;
    this.canvasCtx = null;
    this.handData = {
      detected: false,
      x: 0.5,
      y: 0.5,
      isFist: false,
      landmarks: null
    };
  }

  async initialize() {
    this.videoElement = document.getElementById('input_video');
    this.canvasElement = document.getElementById('output_canvas');
    this.canvasCtx = this.canvasElement.getContext('2d');

    this.hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    this.hands.onResults((results) => this.onResults(results));

    const camera = new Camera(this.videoElement, {
      onFrame: async () => {
        await this.hands.send({ image: this.videoElement });
      },
      width: 640,
      height: 480
    });

    await camera.start();
    
    document.getElementById('loading')?.remove();
    
    return this;
  }

  onResults(results) {
    this.canvasCtx.save();
    this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
    this.canvasCtx.drawImage(results.image, 0, 0, this.canvasElement.width, this.canvasElement.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];
      
      drawConnectors(this.canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 2 });
      drawLandmarks(this.canvasCtx, landmarks, { color: '#FF0000', lineWidth: 1, radius: 3 });

      const wrist = landmarks[0];
      this.handData.x = wrist.x;
      this.handData.y = wrist.y;
      this.handData.detected = true;
      this.handData.landmarks = landmarks;
      this.handData.isFist = this.detectFist(landmarks);
    } else {
      this.handData.detected = false;
    }

    this.canvasCtx.restore();
  }

  detectFist(landmarks) {
    const fingerTips = [8, 12, 16, 20];
    const fingerBases = [5, 9, 13, 17];
    
    let closedFingers = 0;
    for (let i = 0; i < fingerTips.length; i++) {
      const tip = landmarks[fingerTips[i]];
      const base = landmarks[fingerBases[i]];
      const wrist = landmarks[0];
      
      const tipDist = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
      const baseDist = Math.hypot(base.x - wrist.x, base.y - wrist.y);
      
      if (tipDist < baseDist * 1.1) {
        closedFingers++;
      }
    }
    
    return closedFingers >= 3;
  }

  getHandData() {
    return this.handData;
  }
}