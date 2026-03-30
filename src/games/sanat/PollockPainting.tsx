import React, { useEffect, useRef, useState } from 'react';
import { Trash2, MousePointer2, Camera, Loader2, AlertCircle, ArrowLeft, Settings2, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Sketch from 'react-p5';
import p5Types from 'p5';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

// =========================================
// UNIFIED POLLOCK SKETCH COMPONENT
// =========================================

interface PollockSketchProps {
  mode: 'standard' | 'camera';
  onSave: () => void;
}

const PollockSketch = React.forwardRef(({ mode, onSave }: PollockSketchProps, ref) => {
  const p5Ref = useRef<p5Types | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const colors = useRef<p5Types.Color[]>([]);
  const cursor = useRef({ x: 0, y: 0, px: 0, py: 0 });
  const seed = useRef(0);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const detectionLoopRunning = useRef(false);
  const latestHand = useRef<{ x: number; y: number } | null>(null);

  // Expose p5 instance to parent via ref
  React.useImperativeHandle(ref, () => ({
    getP5: () => p5Ref.current,
    getColors: () => colors.current
  }));

  // --- 1. MEDIAPIPE SETUP ---
  useEffect(() => {
    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm'
        );
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 1
        });
      } catch (error) {
        console.error('Error initializing MediaPipe:', error);
        setCameraError('Failed to load hand tracking model.');
      }
    };
    setupMediaPipe();
    return () => {
      handLandmarkerRef.current?.close();
    };
  }, []);

  // --- 2. CAMERA SETUP ---
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (mode === 'camera') {
      const startCamera = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480, facingMode: 'user', frameRate: { ideal: 60 } }
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadeddata = () => setIsCameraReady(true);
          }
          setCameraError(null);
        } catch (err) {
          console.error('Camera error:', err);
          setCameraError('Camera access needed for this mode.');
          setIsCameraReady(false);
        }
      };
      startCamera();
    } else {
      setIsCameraReady(false);
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [mode]);

  // --- 3. BACKGROUND HAND DETECTION LOOP ---
  useEffect(() => {
    if (mode !== 'camera' || !isCameraReady || !handLandmarkerRef.current) return;
    if (detectionLoopRunning.current) return;
    detectionLoopRunning.current = true;

    let stopped = false;
    const detectLoop = async () => {
      const video = videoRef.current;
      const handLandmarker = handLandmarkerRef.current;
      if (!video || !handLandmarker) return;

      const process = () => {
        if (stopped) return;
        const results = handLandmarker.detectForVideo(video, performance.now());
        if (results.landmarks && results.landmarks.length > 0) {
          const indexTip = results.landmarks[0][8];
          latestHand.current = { x: 1 - indexTip.x, y: indexTip.y }; // mirror x
        }
        requestAnimationFrame(process);
      };
      requestAnimationFrame(process);
    };

    detectLoop();

    return () => {
      stopped = true;
      detectionLoopRunning.current = false;
    };
  }, [mode, isCameraReady]);

  // --- 4. P5 SETUP ---
  const setup = (p5: p5Types, canvasParentRef: Element) => {
    p5Ref.current = p5;
    p5.createCanvas(p5.windowWidth, p5.windowHeight, p5.P2D).parent(canvasParentRef);
    p5.noStroke();
    seed.current = p5.random(1000);
    colors.current = [
      p5.color(112, 112, 74),
      p5.color(245, 198, 110),
      p5.color(242, 229, 194),
      p5.color(115, 106, 97),
      p5.color(215, 90, 34),
      p5.color(235, 61, 0)
    ];
    const base = p5.floor(p5.random(colors.current.length));
    p5.background(colors.current[base]);
    cursor.current = { x: p5.width / 2, y: p5.height / 2, px: p5.width / 2, py: p5.height / 2 };
  };

  // --- 5. DRAW LOOP ---
  const draw = (p5: p5Types) => {
    if (mode === 'standard') {
      cursor.current.x += (p5.mouseX - cursor.current.x) / 4;
      cursor.current.y += (p5.mouseY - cursor.current.y) / 4;
    } else if (mode === 'camera' && isCameraReady && latestHand.current) {
      const targetX = latestHand.current.x * p5.width;
      const targetY = latestHand.current.y * p5.height;
      cursor.current.x += (targetX - cursor.current.x) / 5;
      cursor.current.y += (targetY - cursor.current.y) / 5;
    }

    const movedX = cursor.current.x - cursor.current.px;
    const movedY = cursor.current.y - cursor.current.py;
    const movementAmt = Math.sqrt(movedX * movedX + movedY * movedY);

    if (p5.frameCount % 7 === 0 && movementAmt > 0.5) {
      performGestures(p5, cursor.current.x, cursor.current.y, movedX, movedY);
    }

    if (p5.frameCount > 10) {
      drizzle(p5);
    }

    if (mode === 'camera' && isCameraReady) {
      drawTrackingGuide(p5);
    }

    cursor.current.px = cursor.current.x;
    cursor.current.py = cursor.current.y;
  };

  // --- Artistic Logic (Unchanged) ---
  const performGestures = (p5: p5Types, cx: number, cy: number, mx: number, my: number) => {
    splatter(p5, cx, cy, mx, my);
    splatter(p5, p5.width - cx, p5.height - cy, -mx, -my);
    stipple(p5, cx, cy, p5.color(0));
    stipple(p5, p5.width - cx, p5.height - cy, p5.color(255));
  };

  const drizzle = (p5: p5Types) => {
    let s = 1 + 30 / p5.dist(cursor.current.px, cursor.current.py, cursor.current.x, cursor.current.y);
    s = p5.min(15, s);
    p5.strokeWeight(s);
    p5.stroke(0);
    p5.line(cursor.current.px, cursor.current.py, cursor.current.x, cursor.current.y);
    p5.stroke(255);
    p5.line(
      p5.width - cursor.current.px,
      p5.height - cursor.current.py,
      p5.width - cursor.current.x,
      p5.height - cursor.current.y
    );
  };

  const splatter = (p5: p5Types, bx: number, by: number, mx: number, my: number) => {
    if (colors.current.length === 0) return;
    const c = colors.current[p5.floor(p5.random(colors.current.length))];
    const cAlpha = p5.color(p5.red(c), p5.green(c), p5.blue(c));
    bx += p5.random(-15, 15);
    by += p5.random(-15, 15);
    const splashMx = mx * 5;
    const splashMy = my * 5;
    for (let i = 0; i < 80; i++) {
      seed.current += 0.01;
      const x = bx + splashMx * (0.5 - p5.noise(seed.current + i));
      const y = by + splashMy * (0.5 - p5.noise(seed.current + 2 * i));
      let s = 150 / p5.dist(bx, by, x, y);
      if (s > 20) s = 20;
      const a = 255 - s * 5;
      p5.noStroke();
      cAlpha.setAlpha(a);
      p5.fill(cAlpha);
      p5.ellipse(x, y, s, s);
      seed.current += 0.01;
    }
  };

  const stipple = (p5: p5Types, bx: number, by: number, c: p5Types.Color) => {
    p5.noStroke();
    p5.fill(c);
    const r1 = p5.random(3, 12);
    p5.ellipse(bx + p5.random(-30, 30), by + p5.random(30, -30), r1, r1);
    const r2 = p5.random(3, 12);
    p5.ellipse(bx + p5.random(-30, 30), by + p5.random(30, -30), r2, r2);
  };

  const drawTrackingGuide = (p5: p5Types) => {
    p5.push();
    p5.noFill();
    p5.stroke(255, 50, 50, 100);
    p5.strokeWeight(2);
    p5.circle(cursor.current.x, cursor.current.y, 20);
    p5.pop();
  };

  const windowResized = (p5: p5Types) => p5.resizeCanvas(p5.windowWidth, p5.windowHeight);

  return (
    <>
      <video ref={videoRef} className="fixed top-0 left-0 opacity-0 pointer-events-none" playsInline autoPlay muted />
      
      {/* Loading/Error States for Camera */}
      <div className="fixed top-20 right-6 z-40 flex flex-col items-end gap-4">
        {mode === 'camera' && !isCameraReady && !cameraError && (
          <div className="bg-black/60 backdrop-blur-md text-white px-4 py-3 rounded-xl flex items-center gap-3 shadow-lg">
            <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
            <span className="font-medium">Starting camera...</span>
          </div>
        )}
        {mode === 'camera' && cameraError && (
          <div className="bg-red-500/90 backdrop-blur-md text-white px-4 py-3 rounded-xl flex items-center gap-3 shadow-lg">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm font-medium">{cameraError}</span>
          </div>
        )}
      </div>

      <Sketch setup={setup} draw={draw} windowResized={windowResized} className="fixed inset-0 touch-none" />
    </>
  );
});

export default function PollockPainting() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'standard' | 'camera'>('standard');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const sketchRef = useRef<{ getP5: () => p5Types | null, getColors: () => p5Types.Color[] } | null>(null);

  const handleNewCanvas = () => {
    const p5 = sketchRef.current?.getP5();
    const colors = sketchRef.current?.getColors();
    if (p5 && colors && colors.length > 0) {
        const base = p5.floor(p5.random(colors.length));
        p5.background(colors[base]);
    }
    setIsMenuOpen(false);
  };

  const handleSaveImage = () => {
      const p5 = sketchRef.current?.getP5();
      if (p5) {
          p5.saveCanvas('pollock_masterpiece', 'png');
      }
      setIsMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-stone-900 overflow-hidden relative">
      
      {/* --- Mobile Controls --- */}
      <div className="md:hidden fixed top-4 left-4 z-50 flex flex-col gap-4">
          <button
            onClick={() => navigate("/")}
            className="w-12 h-12 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-full shadow-md ring-1 ring-black/5"
          >
            <ArrowLeft size={20} className="text-gray-800" />
          </button>
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="w-12 h-12 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-full shadow-md ring-1 ring-black/5"
          >
            <Settings2 size={20} className="text-gray-800" />
          </button>
      </div>

      {/* --- Mobile Menu Panel --- */}
      <div 
        className={`fixed top-36 left-4 z-40 w-[calc(100%-2rem)] max-w-xs p-4 bg-white/95 backdrop-blur-lg rounded-2xl shadow-xl ring-1 ring-black/5 transition-all duration-300 ease-in-out md:hidden ${
          isMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="bg-gray-100 rounded-xl p-1.5 flex mb-4">
            <button
              onClick={() => { setMode('standard'); setIsMenuOpen(false); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm ${
                mode === 'standard' ? 'bg-white text-blue-600 font-semibold shadow-sm' : 'text-gray-500 hover:bg-gray-200'
              }`}
            >
              <MousePointer2 size={16} /> Mouse
            </button>
            <button
              onClick={() => { setMode('camera'); setIsMenuOpen(false); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm ${
                mode === 'camera' ? 'bg-white text-rose-600 font-semibold shadow-sm' : 'text-gray-500 hover:bg-gray-200'
              }`}
            >
              <Camera size={16} /> Finger
            </button>
        </div>
        <div className="flex flex-col gap-3">
            <button onClick={handleNewCanvas} className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 px-6 py-3 rounded-xl transition-all font-semibold flex items-center justify-center gap-2 text-sm">
                <Trash2 className="w-5 h-5" /> New Canvas
            </button>
            <button onClick={handleSaveImage} className="w-full bg-sky-100 hover:bg-sky-200 text-sky-700 px-6 py-3 rounded-xl transition-all font-semibold flex items-center justify-center gap-2 text-sm">
                <Save className="w-5 h-5" /> Save Image
            </button>
        </div>
      </div>

      {/* --- Desktop Controls --- */}
      <div className="hidden md:flex fixed top-4 left-4 z-50">
        <button
          onClick={() => navigate(-1)}
          className="bg-white/90 backdrop-blur-sm hover:bg-white text-gray-800 px-4 py-2 rounded-full font-medium transition-all flex items-center gap-2 shadow-md ring-1 ring-black/5 group"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to Gallery</span>
        </button>
      </div>

      <div className="hidden md:flex fixed top-6 right-6 z-50 flex-col gap-4 items-end">
          <div className="bg-white/90 backdrop-blur-md rounded-2xl p-1.5 shadow-xl flex gap-1 ring-1 ring-black/5">
            <button
              onClick={() => setMode('standard')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-semibold ${
                mode === 'standard' ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-black/5 text-gray-600'
              }`}
            >
              <MousePointer2 className="w-4 h-4" /> Mouse
            </button>
            <button
              onClick={() => setMode('camera')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-semibold ${
                mode === 'camera' ? 'bg-rose-600 text-white shadow-md' : 'hover:bg-black/5 text-gray-600'
              }`}
            >
              <Camera className="w-4 h-4" /> Finger
            </button>
          </div>

          <div className="flex gap-3">
             <button
                onClick={handleNewCanvas}
                className="bg-white/90 hover:bg-white text-gray-800 px-5 py-3 rounded-xl transition-all shadow-lg font-semibold flex items-center justify-center gap-2 active:scale-95"
              >
                <Trash2 className="w-5 h-5" /> New Canvas
              </button>
              <button
                onClick={handleSaveImage}
                className="bg-sky-100/90 hover:bg-sky-100 text-sky-700 px-5 py-3 rounded-xl transition-all shadow-lg font-semibold flex items-center justify-center gap-2 active:scale-95"
              >
                <Save className="w-5 h-5" /> Save Image
              </button>
          </div>
      </div>

      <PollockSketch ref={sketchRef} mode={mode} onSave={handleSaveImage} />
    </div>
  );
}