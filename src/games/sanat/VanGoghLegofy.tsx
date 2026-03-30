import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { Camera, SlidersHorizontal, Loader2, AlertCircle, ZoomIn, ZoomOut, Hand, Maximize2, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- CONFIG ---
const MIN_BLOCK_SIZE = 5;
const MAX_BLOCK_SIZE = 60;
const DEFAULT_BLOCK_SIZE = 20;
const SOURCE_IMAGE_URL = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/1280px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg';

export default function VanGoghLegofy() {
  const navigate = useNavigate();
  // --- STATE ---
  const [mode, setMode] = useState('slider');
  const [blockSize, setBlockSize] = useState(DEFAULT_BLOCK_SIZE);
  const [zoom, setZoom] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [error, setError] = useState(null);

  // --- REFS ---
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const overlayRef = useRef(null); // For hand tracking overlay
  const sourceImageRef = useRef(null);
  const handLandmarkerRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastVideoTime = useRef(-1);

  // For smooth tracking without re-renders
  const latestBlockSize = useRef(DEFAULT_BLOCK_SIZE);

  // For touch zoom
  const touchStartDist = useRef(0);
  const startZoom = useRef(1);

  // --- INITIALIZATION ---
  useEffect(() => {
    loadImage();
    return () => {
       if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
       handLandmarkerRef.current?.close();
    };
  }, []);

  // Re-initialize vision when switching to hand mode
  useEffect(() => {
      if (mode === 'hand') {
          initializeVision();
      } else {
          // Stop camera if switching back to slider
          if (videoRef.current && videoRef.current.srcObject) {
              const tracks = (videoRef.current.srcObject).getTracks();
              tracks.forEach(t => t.stop());
              videoRef.current.srcObject = null;
          }
          setIsCameraReady(false);
          if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      }
  }, [mode]);

  // Redraw when relevant state changes
  useEffect(() => {
      if (!isLoading && sourceImageRef.current) {
          drawLego();
      }
  }, [blockSize, isLoading]);

  const loadImage = () => {
      setIsLoading(true);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = SOURCE_IMAGE_URL;
      img.onload = () => {
          sourceImageRef.current = img;
          setIsLoading(false);
      };
      img.onerror = () => {
          setError("Failed to load source image.");
          setIsLoading(false);
      };
  };

  const initializeVision = async () => {
    try {
        if (!handLandmarkerRef.current) setIsLoading(true);

        const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
                modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                delegate: "GPU"
            },
            runningMode: "VIDEO",
            numHands: 1
        });
        startCamera();
    } catch (err) {
        console.error(err);
        setError("Failed to initialize hand tracking.");
        setIsLoading(false);
    }
  };

  const startCamera = async () => {
      try {
          const stream = await navigator.mediaDevices.getUserMedia({
              video: { width: 320, height: 240, facingMode: 'user' } // Smaller res for preview is fine
          });
          if (videoRef.current) {
              videoRef.current.srcObject = stream;
              videoRef.current.onloadeddata = () => {
                  videoRef.current?.play();
                  setIsCameraReady(true);
                  setIsLoading(false);
                  predictWebcam();
              };
          }
      } catch (err) {
          setError("Camera access denied.");
          setIsLoading(false);
      }
  };

  // --- VISION LOOP ---
  const predictWebcam = useCallback(() => {
      const video = videoRef.current;
      const overlay = overlayRef.current;
      if (!video || mode !== 'hand') return;

      if (video.currentTime !== lastVideoTime.current) {
          lastVideoTime.current = video.currentTime;
          const results = handLandmarkerRef.current?.detectForVideo(video, performance.now());

          // Prepare overlay canvas
          const ctx = overlay?.getContext('2d');
          if (ctx && overlay) {
              ctx.clearRect(0, 0, overlay.width, overlay.height);
              // Match overlay size to video size
              if (overlay.width !== video.videoWidth) {
                  overlay.width = video.videoWidth;
                  overlay.height = video.videoHeight;
              }
          }

          if (results?.landmarks && results.landmarks.length > 0) {
              const landmarks = results.landmarks[0];
              const thumb = landmarks[4];
              const index = landmarks[8];
              const distance = Math.sqrt(Math.pow(thumb.x - index.x, 2) + Math.pow(thumb.y - index.y, 2));

              // Calculate new block size
              const minPinch = 0.02;
              const maxPinch = 0.25;
              const clampedDist = Math.max(minPinch, Math.min(maxPinch, distance));
              const normalized = (clampedDist - minPinch) / (maxPinch - minPinch);
              const targetSize = MIN_BLOCK_SIZE + normalized * (MAX_BLOCK_SIZE - MIN_BLOCK_SIZE);

              // Smooth update
              const newVal = Math.round(latestBlockSize.current * 0.8 + targetSize * 0.2);
              latestBlockSize.current = newVal;
              setBlockSize(newVal); // Triggers react re-render for main canvas

              // --- DRAW INTERACTIVE OVERLAY (TouchDesigner style) ---
              if (ctx && overlay) {
                  const w = overlay.width;
                  const h = overlay.height;
                  // Mirror X coordinates for natural feel
                  const tX = (1 - thumb.x) * w;
                  const tY = thumb.y * h;
                  const iX = (1 - index.x) * w;
                  const iY = index.y * h;
                  const midX = (tX + iX) / 2;
                  const midY = (tY + iY) / 2;

                  // Draw connection line
                  ctx.beginPath();
                  ctx.moveTo(tX, tY);
                  ctx.lineTo(iX, iY);
                  ctx.strokeStyle = 'rgba(0, 255, 255, 0.8)'; // Cyan tech look
                  ctx.lineWidth = 2;
                  ctx.stroke();

                  // Draw nodes
                  ctx.fillStyle = 'rgba(0, 255, 255, 1)';
                  ctx.beginPath(); ctx.arc(tX, tY, 4, 0, Math.PI * 2); ctx.fill();
                  ctx.beginPath(); ctx.arc(iX, iY, 4, 0, Math.PI * 2); ctx.fill();

                  // Draw Data Label
                  ctx.font = '600 12px Inter, sans-serif';
                  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
                  ctx.strokeStyle = 'rgba(0, 255, 255, 0.8)';
                  ctx.lineWidth = 3;
                  const text = `Block Size: ${newVal}px`;
                  const textWidth = ctx.measureText(text).width;
                  const textX = Math.min(Math.max(midX + 10, 5), w - textWidth - 5); // Keep onscreen
                  const textY = Math.max(midY, 15);

                  // Text background for readability
                  ctx.fillStyle = 'rgba(0,0,0,0.6)';
                  ctx.fillRect(textX - 4, textY - 12, textWidth + 8, 18);
                  ctx.fillStyle = '#0ff';
                  ctx.fillText(text, textX, textY);
              }
          }
      }
      animationFrameRef.current = requestAnimationFrame(predictWebcam);
  }, [mode]);

  // --- DRAWING (LEGOFY) ---
  const drawLego = () => {
      const canvas = canvasRef.current;
      const img = sourceImageRef.current;
      if (!canvas || !img) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const maxWidth = window.innerWidth * 0.9;
      // Adjusted maxHeight to account for control panel on mobile
      const controlPanelHeight = window.innerWidth < 768 ? 280 : 180; 
      const maxHeight = window.innerHeight - controlPanelHeight;
      
      const scale = Math.min(maxWidth / img.width, maxHeight / img.height);

      canvas.width = img.width * scale;
      canvas.height = img.height * scale;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const safeBlockSize = Math.max(4, blockSize);
      const radius = safeBlockSize * 0.25;

      for (let y = 0; y < canvas.height; y += safeBlockSize) {
          for (let x = 0; x < canvas.width; x += safeBlockSize) {
              const centerX = Math.min(x + Math.floor(safeBlockSize / 2), canvas.width - 1);
              const centerY = Math.min(y + Math.floor(safeBlockSize / 2), canvas.height - 1);
              const pixelIndex = (centerY * canvas.width + centerX) * 4;

              const r = imgData[pixelIndex];
              const g = imgData[pixelIndex + 1];
              const b = imgData[pixelIndex + 2];
              const color = `rgb(${Math.min(255, r*1.1)},${Math.min(255, g*1.1)},${Math.min(255, b*1.1)})`;

              ctx.fillStyle = color;
              ctx.fillRect(x, y, safeBlockSize - 1, safeBlockSize - 1);

              const studX = x + safeBlockSize / 2;
              const studY = y + safeBlockSize / 2;

              ctx.beginPath();
              ctx.arc(studX + radius*0.2, studY + radius*0.2, radius, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(0,0,0,0.2)';
              ctx.fill();

              ctx.beginPath();
              ctx.arc(studX, studY, radius, 0, Math.PI * 2);
              ctx.fillStyle = color;
              ctx.fill();

              ctx.beginPath();
              ctx.arc(studX - radius*0.3, studY - radius*0.3, radius*0.5, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255,255,255,0.4)';
              ctx.fill();
          }
      }
  };

  // --- INPUT HANDLERS ---
  const handleTouchStart = (e) => {
      if (e.touches.length === 2) {
          const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          touchStartDist.current = dist;
          startZoom.current = zoom;
      }
  };

  const handleTouchMove = (e) => {
      if (e.touches.length === 2) {
          const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          const delta = dist - touchStartDist.current;
          setZoom(Math.max(0.5, Math.min(4, startZoom.current + delta * 0.005)));
      }
  };

  const handleWheel = (e) => {
      // Negative deltaY for standard 'scroll up to zoom in' behavior
      const delta = -e.deltaY * 0.002;
      setZoom(z => Math.max(0.5, Math.min(4, z + delta)));
  };

  return (
    <div className="min-h-screen bg-stone-900 overflow-hidden relative flex flex-col items-center touch-none"
         onTouchStart={handleTouchStart}
         onTouchMove={handleTouchMove}
         onWheel={handleWheel}>
      
      <div className="fixed top-4 left-4 z-50">
        <button
          onClick={() => navigate(-1)}
          className="bg-white/90 backdrop-blur-sm hover:bg-white text-gray-800 px-4 py-2 rounded-full font-medium transition-all flex items-center gap-2 shadow-md ring-1 ring-black/5 group"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to Gallery</span>
        </button>
      </div>

      {/* MAIN CANVAS CONTAINER - Adjusted positioning */}
      <div className="flex-1 w-full flex items-center justify-center pb-32 md:pb-0" // Added padding-bottom for mobile
           style={{ transform: `scale(${zoom})`, transition: 'transform 0.1s ease-out' }}>
          <canvas ref={canvasRef} className="rounded-lg shadow-2xl max-w-full max-h-full" />
      </div>

      {/* CAMERA PREVIEW & INTERACTIVE OVERLAY */}
      <div className={`fixed bottom-6 right-6 w-36 h-28 md:w-48 md:h-36 bg-black rounded-2xl overflow-hidden shadow-2xl border-2 border-stone-700 transition-all duration-500 z-50
          ${mode === 'hand' && isCameraReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
          {/* Mirrored video for natural interaction */}
          <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" playsInline muted autoPlay />
          {/* Overlay canvas for drawing pinch lines and data */}
          <canvas ref={overlayRef} className="absolute inset-0 w-full h-full" />
      </div>

      {/* LOADING & ERROR STATES */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-900/80 backdrop-blur-md z-50">
          <Loader2 className="w-12 h-12 text-yellow-500 animate-spin mb-4" />
          <p className="text-white font-medium text-lg">Loading Bricks...</p>
        </div>
      )}
      {error && (
        <div className="absolute top-20 bg-red-500/90 text-white px-6 py-4 rounded-2xl flex items-center gap-3 shadow-xl z-50 max-w-md mx-4">
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* CONTROL PANEL */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md p-4 rounded-3xl shadow-2xl ring-1 ring-black/10 w-[92%] max-w-md z-40">
          {/* Mode Switcher */}
          <div className="flex bg-stone-100 p-1 rounded-2xl mb-5">
              <button onClick={() => setMode('slider')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold transition-all ${mode === 'slider' ? 'bg-white shadow-sm text-stone-900' : 'text-stone-500 hover:text-stone-700'}`}>
                  <SlidersHorizontal className="w-4 h-4" /> Slider
              </button>
              <button onClick={() => setMode('hand')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold transition-all ${mode === 'hand' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}>
                  <Camera className="w-4 h-4" /> Hand
              </button>
          </div>

          {/* Controls based on mode */}
          <div className="space-y-5">
              {mode === 'slider' ? (
                  <div className="space-y-3 px-2">
                        <div className="flex justify-between text-sm font-medium text-stone-600">
                           <span>Detailed</span>
                           <span className="text-stone-900 font-bold">{blockSize}px</span>
                           <span>Abstract</span>
                        </div>
                        <input
                            type="range" min={MIN_BLOCK_SIZE} max={MAX_BLOCK_SIZE} value={blockSize}
                            onChange={(e) => setBlockSize(Number(e.target.value))}
                            className="w-full h-3 bg-stone-200 rounded-full appearance-none outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-yellow-500"
                        />
                  </div>
              ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-stone-600 py-1">
                      <Hand className="w-8 h-8 text-indigo-500 animate-pulse" />
                      <p className="text-sm font-medium text-center leading-tight">Pinch thumb & index finger to resize.</p>
                  </div>
              )}

              {/* Zoom Controls */}
              <div className="flex items-center justify-between border-t border-stone-100 pt-4">
                  <span className="text-sm font-medium text-stone-500 ml-2 flex items-center gap-2"><Maximize2 className="w-4 h-4"/> Zoom</span>
                  <div className="flex items-center gap-1 bg-stone-100 rounded-full p-1">
                      <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} className="p-2 hover:bg-white rounded-full transition-colors active:scale-90"><ZoomOut className="w-4 h-4 text-stone-600" /></button>
                      <span className="w-14 text-center font-semibold text-sm text-stone-700">{Math.round(zoom * 100)}%</span>
                      <button onClick={() => setZoom(z => Math.min(4, z + 0.25))} className="p-2 hover:bg-white rounded-full transition-colors active:scale-90"><ZoomIn className="w-4 h-4 text-stone-600" /></button>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
}