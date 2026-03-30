import { useEffect, useRef, useState, useCallback } from 'react';
import { FaceDetector, FilesetResolver, Detection } from '@mediapipe/tasks-vision';
import BackButton from '../components/BackButton';
import { RefreshCw, Camera as CameraIcon, AlertCircle, Loader2, ChevronRight, Download, ToggleLeft, ToggleRight, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function CubistFace() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // UI State
  const [maskBaseSeed, setMaskBaseSeed] = useState(Math.random());
  const [maskIndex, setMaskIndex] = useState(0);
  const [showHead, setShowHead] = useState(true);


  // Refs for animation loop to see latest state without restarting loop
  const stateRef = useRef({
      seed: maskBaseSeed,
      index: maskIndex,
      head: showHead,
      
  });

  // Update ref when state changes
  useEffect(() => {
      stateRef.current = { seed: maskBaseSeed, index: maskIndex, head: showHead };
  }, [maskBaseSeed, maskIndex, showHead]);

  // Vision Refs
  const faceDetectorRef = useRef<FaceDetector | null>(null);
  
  const animationFrameRef = useRef<number | null>(null);
  const lastVideoTime = useRef(-1);

  const PALETTE = ['#e8d5b5', '#d4b483', '#c14953', '#e56b6f', '#eaac8b', '#6d597a', '#355070', '#b56576', '#e85d04', '#ffba08', '#faa307', '#90be6d', '#43aa8b'];

  useEffect(() => {
    const initializeVision = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");
        faceDetectorRef.current = await FaceDetector.createFromOptions(vision, { 
          baseOptions: { 
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`, 
            delegate: "GPU" 
          }, 
          runningMode: "VIDEO", 
          minDetectionConfidence: 0.5 
        });
        
        startCamera();
      } catch (err) {
        console.error("Vision init error:", err);
        setError("Failed to load AI models. Please refresh.");
        setIsLoading(false);
      }
    };
    initializeVision();
    return () => {
       if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
       faceDetectorRef.current?.close();
      
    };
  }, []);

  const startCamera = async () => {
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              width: { ideal: 1280 }, 
              height: { ideal: 720 }, 
              facingMode: 'user' 
            } 
          });
          if (videoRef.current) {
              videoRef.current.srcObject = stream;
              videoRef.current.addEventListener('loadeddata', () => {
                  videoRef.current?.play();
                  setIsLoading(false);
                  predictWebcam();
              });
          }
      } catch (err) {
          console.error("Camera error:", err);
          setError("Camera access denied.");
          setIsLoading(false);
      }
  };

  const predictWebcam = useCallback(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;

      if (video.readyState < 2) {
          animationFrameRef.current = requestAnimationFrame(predictWebcam);
          return;
      }

      if (video.currentTime !== lastVideoTime.current) {
          lastVideoTime.current = video.currentTime;
          const startTimeMs = performance.now();
         const { head } = stateRef.current;

          let faceResults: Detection[] = [];
          if (head && faceDetectorRef.current) {
               faceResults = faceDetectorRef.current.detectForVideo(video, startTimeMs).detections;
          }

          

          drawCanvas(video, canvas, faceResults);
      }
      animationFrameRef.current = requestAnimationFrame(predictWebcam);
  }, []);

  const drawCanvas = (video: HTMLVideoElement, canvas: HTMLCanvasElement, faces: Detection[], hands: any[]) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
      if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;

      ctx.save();
      ctx.filter = 'grayscale(15%) contrast(105%) brightness(95%)';
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.filter = 'none';

      const { seed: baseSeed, index: currentMaskIndex } = stateRef.current;

      // Draw face masks
      faces.forEach((detection, idx) => {
          if (!detection.boundingBox) return;
          const { originX, originY, width, height } = detection.boundingBox;
          const bbox = {
            xCenter: originX + width / 2,
            yCenter: originY + height / 2,
            width: width,
            height: height
          };
          // Unique seed for each face
          const faceSeed = baseSeed + currentMaskIndex + idx * 1.1;
          drawCubistMask(ctx, bbox, canvas.width, canvas.height, faceSeed);
      });

    
      ctx.restore();
  };

  // --- PSEUDO-RANDOM NUMBER GENERATOR (Seeded) ---
  const mulberry32 = (a: number) => {
    return () => {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // --- ORGANIC SHAPE DRAWING HELPER ---
  const drawOrganicShape = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    seed: number,
    roughness: number = 0.2,
    points: number = 12
  ) => {
    const rng = mulberry32(seed * 1000);
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      // Vary the radius for each point to create irregularity
      const r = radius * (1 - roughness + rng() * roughness * 2);
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  // --- UPDATED MASK GENERATION FUNCTION ---
  const drawCubistMask = (
    ctx: CanvasRenderingContext2D,
    bbox: { xCenter: number; yCenter: number; width: number; height: number },
    canvasWidth: number,
    canvasHeight: number,
    maskSeed: number
  ) => {
    const rng = mulberry32(maskSeed * 10000); // Seeded RNG for this mask instance

    const faceWidth = bbox.width;
    const faceHeight = bbox.height;
    // Make mask slightly larger than detected face
    const maskWidth = faceWidth * 1.4;
    const maskHeight = faceHeight * 1.5;
    const x = bbox.xCenter;
    const y = bbox.yCenter;

    ctx.save();
    ctx.translate(x, y);
    // Slight random tilt for the whole mask
    ctx.rotate((rng() - 0.5) * 0.1);

    // SHADOW for 3D cardboard effect
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 10;

    // 1. BASE MASK (Cardboard cutout)
    const baseColor = PALETTE[Math.floor(rng() * PALETTE.length)];
    ctx.fillStyle = baseColor;
    ctx.strokeStyle = '#2a2a2a'; // Dark charcoal marker outline
    ctx.lineWidth = 4;

    // Draw a big, varied organic shape for the head
    drawOrganicShape(ctx, 0, 0, Math.max(maskWidth, maskHeight) / 2, maskSeed, 0.15, 16);
    ctx.fill();
    ctx.shadowColor = 'transparent'; // Turn off shadow for inner details
    ctx.stroke();

    // --- FEATURES ---
    // Helper to pick random colors
    const pickColor = () => PALETTE[Math.floor(rng() * PALETTE.length)];

    // 2. EYES (Asymmetric and mismatched)
    const eyeY = -maskHeight * 0.15;
    const leftEyeX = -maskWidth * 0.25;
    const rightEyeX = maskWidth * 0.25;
    const eyeBaseSize = maskWidth * 0.18;

    [leftEyeX, rightEyeX].forEach((ex, i) => {
        ctx.save();
        ctx.translate(ex, eyeY + (rng() - 0.5) * 20); // Varied heights
        // Random feature shape: 0=circleish, 1=rectish, 2=triangleish
        const shapeType = Math.floor(rng() * 3);
        ctx.fillStyle = pickColor();
        ctx.rotate((rng()-0.5) * 0.4); // Random tilt

        if (shapeType === 0) {
             drawOrganicShape(ctx, 0, 0, eyeBaseSize * (0.8 + rng()*0.4), maskSeed + i, 0.1, 10);
        } else if (shapeType === 1) {
             const w = eyeBaseSize * (1 + rng());
             const h = eyeBaseSize * (0.8 + rng()*0.4);
             ctx.beginPath();
             ctx.rect(-w/2, -h/2, w, h);
        } else {
             const s = eyeBaseSize * 1.2;
             ctx.beginPath();
             ctx.moveTo(0, -s); ctx.lineTo(s, s); ctx.lineTo(-s, s); ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();

        // Pupil
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        // Mismatched pupil sizes
        ctx.arc(rng() * 5, rng() * 5, eyeBaseSize * 0.4 * (rng() + 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.arc(rng() * 5, rng() * 5, eyeBaseSize * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    // 3. NOSE (Angular/Geometric piece of cardboard)
    ctx.save();
    ctx.translate(0, maskHeight * 0.1);
    ctx.rotate((rng() - 0.5) * 0.3);
    ctx.fillStyle = pickColor();
    ctx.beginPath();
    // L-shape or triangle nose
    if (rng() > 0.5) {
        const w = maskWidth * 0.15;
        const h = maskHeight * 0.25;
        ctx.moveTo(-w/2, -h/2); ctx.lineTo(w/2, -h/2); ctx.lineTo(w/2, h/2); ctx.lineTo(-w*1.5, h/2);
    } else {
        ctx.moveTo(0, -maskHeight*0.15);
        ctx.lineTo(maskWidth*0.1, maskHeight*0.15);
        ctx.lineTo(-maskWidth*0.2, maskHeight*0.1);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. MOUTH (Wobbly line or shape)
    ctx.save();
    ctx.translate(0, maskHeight * 0.35);
    ctx.rotate((rng() - 0.5) * 0.2);
    ctx.fillStyle = pickColor();
    if (rng() > 0.6) {
        // Lipstick shape
        ctx.beginPath();
        ctx.ellipse(0, 0, maskWidth * 0.2, maskHeight * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Line through middle
        ctx.beginPath(); ctx.moveTo(-maskWidth*0.2, 0); ctx.lineTo(maskWidth*0.2, 0); ctx.stroke();
    } else {
        // Wobbly smile/frown line
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-maskWidth * 0.2, rng() * 10);
        ctx.quadraticCurveTo(0, (rng() - 0.5) * 60, maskWidth * 0.2, rng() * 10);
        ctx.stroke();
    }
    ctx.restore();

    // 5. DECORATIVE DETAILS (Scribbles, dots like in reference)
    const numDetails = Math.floor(rng() * 5) + 3;
    for (let i = 0; i < numDetails; i++) {
        ctx.save();
        // Random position on face
        ctx.translate((rng()-0.5) * maskWidth * 0.8, (rng()-0.5) * maskHeight * 0.8);
        ctx.fillStyle = pickColor();
        if (rng() > 0.5) {
            // Dots
            ctx.beginPath();
            ctx.arc(0,0, 5 + rng() * 8, 0, Math.PI*2);
            ctx.fill();
        } else {
            // Scribble lines
            ctx.beginPath();
            ctx.moveTo(-20, 0);
            ctx.lineTo(20, (rng()-0.5)*20);
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        ctx.restore();
    }

    ctx.restore();
  };

  const handleSaveImage = () => {
      if (!canvasRef.current) return;
      const link = document.createElement('a');
      link.download = `cubist-mask-${Date.now()}.png`;
      link.href = canvasRef.current.toDataURL('image/png');
      link.click();
  }

  return (
    <div className="min-h-screen bg-stone-100 overflow-hidden relative flex flex-col">
      
      {/* BACK BUTTON: Fixed Top-Left (Always) */}
      <div className="fixed top-4 left-4 z-50">
        <button
          onClick={() => navigate("/")}
          className="bg-white/90 backdrop-blur-sm hover:bg-white text-gray-800 px-4 py-2 rounded-full font-medium transition-all flex items-center gap-2 shadow-md ring-1 ring-black/5 group"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="hidden md:inline">Back to Gallery</span>
        </button>
      </div>

      {/* MAIN CONTENT CONTAINER */}
      <div className="flex-1 flex flex-col w-full h-full">

          {/* CAMERA AREA: Takes up more space on mobile */}
          <div className="flex-1 flex items-center justify-center p-2 pt-16 md:p-8 md:pt-8 order-1 md:order-none">
            <div className="relative w-full max-w-5xl aspect-[12/16] sm:aspect-video rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-2xl ring-4 ring-white bg-black">
                {isLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-stone-900/50 backdrop-blur-sm">
                    <Loader2 className="w-10 h-10 animate-spin mb-4 text-indigo-400" />
                    <p className="text-lg font-medium">Starting camera & AI...</p>
                  </div>
                )}
                {error && (
                  <div className="absolute inset-0 flex items-center justify-center bg-stone-900/80 backdrop-blur-md p-8">
                    <div className="bg-red-500/10 text-red-500 p-6 rounded-2xl flex flex-col items-center text-center max-w-md border border-red-500/20">
                      <AlertCircle className="w-12 h-12 mb-4" />
                      <h3 className="text-xl font-bold mb-2">Camera Error</h3>
                      <p>{error}</p>
                    </div>
                  </div>
                )}
                <video ref={videoRef} className="hidden" playsInline muted autoPlay />
                <canvas ref={canvasRef} className="w-full h-full object-cover" />
            </div>
          </div>

          {/* CONTROLS: Below camera on mobile, top-right on desktop */}
          <div className="relative z-40 p-4 md:fixed md:top-6 md:right-6 flex justify-center md:justify-end order-2 md:order-none">
             <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-4 md:p-5 shadow-xl w-full max-w-sm md:w-72 ring-1 ring-black/5 space-y-4">
                <div className="flex items-center gap-2 text-gray-900 mb-1">
                  <CameraIcon className="w-6 h-6 text-indigo-600" />
                  <h2 className="text-xl font-bold">Cubist Mask</h2>
                </div>
                <div className="space-y-3 pt-2 border-t border-gray-100">
                    <button 
                      onClick={() => setShowHead(!showHead)} 
                      className="flex items-center justify-between w-full text-gray-700 font-medium hover:bg-stone-50 p-2 rounded-lg transition-colors"
                    >
                      <span>Head Detection</span>
                      {showHead ? <ToggleRight className="w-9 h-9 text-indigo-600" /> : <ToggleLeft className="w-9 h-9 text-gray-400" />}
                    </button>
                  
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                    <button 
                      onClick={() => setMaskIndex(p => p + 1)} 
                      className="bg-stone-200 hover:bg-stone-300 text-stone-800 px-3 py-3 rounded-xl font-semibold flex items-center justify-center gap-1 active:scale-95 transition-all"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                     <button 
                       onClick={handleSaveImage} 
                       className="bg-stone-800 hover:bg-stone-900 text-white px-3 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 active:scale-95 transition-all"
                     >
                       <Download className="w-4 h-4" /> 
                       Save
                     </button>
                </div>
             </div>
          </div>

      </div>
    </div>
  );
}