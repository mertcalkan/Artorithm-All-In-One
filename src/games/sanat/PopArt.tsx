import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HandLandmarker, FilesetResolver, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { Camera, Palette, Sparkles, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- BRITTO POP ART PALETTE ---
const COLORS = [
  '#FF0000', // Red
  '#FFD700', // Gold/Yellow
  '#1E90FF', // Dodger Blue
  '#32CD32', // Lime Green
  '#FF1493', // Deep Pink
  '#9400D3', // Dark Violet
  '#FF4500', // Orange Red
  '#00CED1', // Dark Turquoise
  '#FFFFFF', // White (often used for pattern contrast)
];

type PatternType = 'solid' | 'dots' | 'stripes' | 'zigzag';
type ShapeType = 'heart' | 'circle' | 'square' | 'star';

class PopShape {
  x: number; y: number; size: number;
  vx: number; vy: number;
  baseX: number; baseY: number;
  rotation: number; rotSpeed: number;
  type: ShapeType;
  pattern: PatternType;
  color1: string; color2: string;
  targetColor1: string; targetColor2: string;
  colorLerp: number;

  constructor(w: number, h: number) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.baseX = this.x; this.baseY = this.y;
    this.size = 40 + Math.random() * 80;
    this.vx = (Math.random() - 0.5) * 0.5;
    this.vy = (Math.random() - 0.5) * 0.5;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.02;
    this.type = (['heart', 'circle', 'square', 'star'] as const)[Math.floor(Math.random() * 4)];
    this.pattern = (['solid', 'dots', 'stripes'] as const)[Math.floor(Math.random() * 3)];
    this.color1 = COLORS[Math.floor(Math.random() * COLORS.length)];
    this.color2 = COLORS[Math.floor(Math.random() * COLORS.length)];
    // Ensure high contrast for patterns
    while (this.color1 === this.color2) this.color2 = COLORS[Math.floor(Math.random() * COLORS.length)];
    this.targetColor1 = this.color1;
    this.targetColor2 = this.color2;
    this.colorLerp = 1;
  }

  update(w: number, h: number, finger: {x:number, y:number} | null) {
      // 1. Gentle floating
      this.baseX += this.vx;
      this.baseY += this.vy;
      // Wrap around screen
      if (this.baseX < -this.size) this.baseX = w + this.size;
      if (this.baseX > w + this.size) this.baseX = -this.size;
      if (this.baseY < -this.size) this.baseY = h + this.size;
      if (this.baseY > h + this.size) this.baseY = -this.size;

      this.rotation += this.rotSpeed;

      // 2. Hand Interaction (Repel & Color Shift)
      let targetX = this.baseX;
      let targetY = this.baseY;

      if (finger) {
          const dx = this.x - finger.x;
          const dy = this.y - finger.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          const interactRadius = 150;

          if (dist < interactRadius) {
             // Repel force
             const force = (1 - dist / interactRadius) * 50;
             const angle = Math.atan2(dy, dx);
             targetX += Math.cos(angle) * force;
             targetY += Math.sin(angle) * force;

             // Trigger color change if settled
             if (this.colorLerp >= 1) {
                 this.targetColor1 = COLORS[Math.floor(Math.random() * COLORS.length)];
                 this.targetColor2 = COLORS[Math.floor(Math.random() * COLORS.length)];
                 while (this.targetColor1 === this.targetColor2) this.targetColor2 = COLORS[Math.floor(Math.random() * COLORS.length)];
                 this.colorLerp = 0;
             }
          }
      }

      // Smooth catchup to target position
      this.x += (targetX - this.x) * 0.1;
      this.y += (targetY - this.y) * 0.1;

      // Smooth color transition
      if (this.colorLerp < 1) this.colorLerp += 0.05;
  }

  draw(ctx: CanvasRenderingContext2D) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);

      // Interpolate current colors
      const c1 = this.lerpColor(this.color1, this.targetColor1, this.colorLerp);
      const c2 = this.lerpColor(this.color2, this.targetColor2, this.colorLerp);

      // Update base colors if transition finished
      if (this.colorLerp >= 1) {
          this.color1 = c1;
          this.color2 = c2;
      }

      // -- DEFINE PATH BASED ON SHAPE TYPE --
      ctx.beginPath();
      if (this.type === 'circle') {
          ctx.arc(0, 0, this.size/2, 0, Math.PI * 2);
      } else if (this.type === 'square') {
          ctx.rect(-this.size/2, -this.size/2, this.size, this.size);
      } else if (this.type === 'heart') {
          const s = this.size / 2;
          ctx.moveTo(0, -s * 0.3);
          ctx.bezierCurveTo(s * 0.5, -s * 0.8, s, -s * 0.3, 0, s * 0.8);
          ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s * 0.8, 0, -s * 0.3);
      } else if (this.type === 'star') {
           const outer = this.size / 2;
           const inner = this.size / 4;
           for(let i=0; i<5; i++) {
               const a1 = (Math.PI*2 * i)/5 - Math.PI/2;
               const a2 = (Math.PI*2 * (i+0.5))/5 - Math.PI/2;
               if (i===0) ctx.moveTo(Math.cos(a1)*outer, Math.sin(a1)*outer);
               else ctx.lineTo(Math.cos(a1)*outer, Math.sin(a1)*outer);
               ctx.lineTo(Math.cos(a2)*inner, Math.sin(a2)*inner);
           }
           ctx.closePath();
      }

      // -- FILL WITH PATTERN --
      ctx.save();
      ctx.clip(); // Clip drawing to the shape
      ctx.fillStyle = c1;
      ctx.fill(); // Base color

      ctx.fillStyle = c2;
      ctx.strokeStyle = c2;
      if (this.pattern === 'dots') {
          const dotSize = this.size * 0.15;
          const spacing = dotSize * 2;
          for(let i = -this.size; i < this.size; i+=spacing) {
              for(let j = -this.size; j < this.size; j+=spacing) {
                    ctx.beginPath();
                    ctx.arc(i, j, dotSize/2, 0, Math.PI*2);
                    ctx.fill();
              }
          }
      } else if (this.pattern === 'stripes') {
          ctx.lineWidth = this.size * 0.1;
          const spacing = ctx.lineWidth * 2;
           for(let i = -this.size*2; i < this.size*2; i+=spacing) {
               ctx.beginPath();
               // Diagonal stripes
               ctx.moveTo(i, -this.size);
               ctx.lineTo(i + this.size*2, this.size*2);
               ctx.stroke();
           }
      }
      ctx.restore(); // Unclip

      // -- BOLD BLACK OUTLINE (Pop Art signature) --
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(3, this.size * 0.08); // Thick relative lines
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.restore();
  }

  // Helper to hex lerp
  lerpColor(a: string, b: string, amount: number) {
      const ah = parseInt(a.replace(/#/g, ''), 16),
          ar = ah >> 16, ag = ah >> 8 & 0xff, ab = ah & 0xff,
          bh = parseInt(b.replace(/#/g, ''), 16),
          br = bh >> 16, bg = bh >> 8 & 0xff, bb = bh & 0xff,
          rr = ar + amount * (br - ar),
          rg = ag + amount * (bg - ag),
          rb = ab + amount * (bb - ab);
      return '#' + ((1 << 24) + (rr << 16) + (rg << 8) + rb | 0).toString(16).slice(1);
  }
}

export default function PopArt() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [numShapes, setNumShapes] = useState(30);

  // Refs
  const shapesRef = useRef<PopShape[]>([]);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastVideoTime = useRef(-1);
  const fingerPosRef = useRef<{x:number, y:number} | null>(null);

  // --- INITIALIZATION ---
  useEffect(() => {
    const init = async () => {
      try {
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
        setError("Failed to load AI models.");
        setIsLoading(false);
      }
    };
    init();
    return () => {
       if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
       handLandmarkerRef.current?.close();
    };
  }, []);

  // Initialize shapes when canvas size is known
  useEffect(() => {
      if (!isLoading && canvasRef.current) {
           shapesRef.current = Array.from({ length: numShapes }, () => new PopShape(canvasRef.current!.width, canvasRef.current!.height));
      }
  }, [isLoading, numShapes]);

  const startCamera = async () => {
      try {
          const stream = await navigator.mediaDevices.getUserMedia({
              video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
          });
          if (videoRef.current) {
              videoRef.current.srcObject = stream;
              videoRef.current.onloadeddata = () => {
                  videoRef.current?.play();
                  setIsLoading(false);
                  processLoop();
              };
          }
      } catch (err) {
          setError("Camera access denied.");
          setIsLoading(false);
      }
  };

  // --- MAIN LOOP ---
  const processLoop = useCallback(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;

      if (video.readyState < 2) {
          animationFrameRef.current = requestAnimationFrame(processLoop);
          return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Resize canvas to match video if needed
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          // Re-init shapes to new bounds
           shapesRef.current = Array.from({ length: numShapes }, () => new PopShape(canvas.width, canvas.height));
      }

      // 2. Run Hand Tracking
      if (video.currentTime !== lastVideoTime.current && handLandmarkerRef.current) {
          lastVideoTime.current = video.currentTime;
          const results = handLandmarkerRef.current.detectForVideo(video, performance.now());
          if (results.landmarks && results.landmarks.length > 0) {
              // Use index finger tip (8)
              const tip = results.landmarks[0][8];
              fingerPosRef.current = {
                  x: (1 - tip.x) * canvas.width, // Mirror X
                  y: tip.y * canvas.height
              };
          } else {
              fingerPosRef.current = null;
          }
      }

      // 3. Draw Frame
      ctx.save();

      // -- Background Video --
      // Flip horizontally for mirror effect
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      // Optional: apply a Pop Art filter to the video itself?
      // High contrast + saturation helps it blend with the shapes
      ctx.filter = 'contrast(1.2) saturate(1.3) brightness(1.1)';
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.filter = 'none';
      ctx.restore();

      // -- Draw Pop Art Shapes --
      shapesRef.current.forEach(shape => {
          shape.update(canvas.width, canvas.height, fingerPosRef.current);
          shape.draw(ctx);
      });

      // -- Draw Interaction Point --
      if (fingerPosRef.current) {
          ctx.beginPath();
          ctx.arc(fingerPosRef.current.x, fingerPosRef.current.y, 15, 0, Math.PI*2);
          ctx.strokeStyle = 'white';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = 'black';
          ctx.lineWidth = 2;
          ctx.stroke();
      }

      animationFrameRef.current = requestAnimationFrame(processLoop);
  }, [numShapes]);


  return (
    <div className="min-h-screen bg-[#FFD700] overflow-y-auto md:overflow-hidden relative flex flex-col">
      <div className="fixed top-4 left-4 z-50">
        <button
          onClick={() => navigate("/")}
          className="bg-white/90 backdrop-blur-sm hover:bg-white text-gray-800 px-4 py-2 rounded-full font-medium transition-all flex items-center gap-2 shadow-md ring-1 ring-black/5 group"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to Gallery</span>
        </button>
      </div>

       {/* Main Content Container */}
       <div className="flex-1 flex flex-col md:block w-full">

          {/* Controls: Relative below header on Mobile, Fixed top-right on Desktop */}
         <div className="relative z-40 p-4 pt-6 md:pt-4 md:fixed md:top-6 md:right-6 flex justify-center md:justify-end order-2 md:order-none">
             <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-5 shadow-[8px_8px_0px_rgba(0,0,0,1)] border-4 border-black w-full max-w-sm md:w-72">
                <div className="flex items-center gap-2 text-black mb-3">
                    <Palette className="w-8 h-8" strokeWidth={2.5} />
                    <h2 className="text-2xl font-black uppercase tracking-tighter">Pop Art Live</h2>
                </div>
                <p className="text-sm font-bold mb-4 leading-tight">
                    Wave your hand to interact with the floating Britto-style shapes!
                </p>
                <button
                   onClick={() => shapesRef.current = Array.from({ length: numShapes }, () => new PopShape(canvasRef.current!.width, canvasRef.current!.height))}
                   className="w-full bg-[#FF1493] hover:bg-[#ff69b4] text-white px-4 py-3 rounded-xl font-black uppercase tracking-widest border-4 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_rgba(0,0,0,1)] transition-all flex items-center justify-center gap-2"
                >
                   <Sparkles className="w-6 h-6" /> Remix Art
                </button>
             </div>
          </div>

          {/* Main Canvas Area */}
          <div className="flex-1 flex items-center justify-center p-2 sm:p-8 md:h-screen order-1 md:order-none">
            <div className="relative w-full max-w-6xl aspect-[12/16] sm:aspect-video rounded-[1rem] md:rounded-[2rem] overflow-hidden shadow-[6px_6px_0px_rgba(0,0,0,0.2)] md:shadow-[12px_12px_0px_rgba(0,0,0,0.2)] border-[4px] md:border-[6px] border-black bg-black">
               {isLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-black bg-[#4ECDC4] z-10">
                      <Loader2 className="w-12 h-12 md:w-16 md:h-16 animate-spin mb-4" strokeWidth={3} />
                      <p className="text-xl md:text-2xl font-black uppercase">Loading Pop World...</p>
                  </div>
               )}
               {error && (
                   <div className="absolute inset-0 flex items-center justify-center bg-[#FF6B6B] p-4 md:p-8 z-10">
                       <div className="bg-white text-black p-6 md:p-8 rounded-3xl flex flex-col items-center text-center max-w-md border-[6px] border-black shadow-[8px_8px_0px_rgba(0,0,0,0.5)]">
                           <AlertCircle className="w-12 h-12 md:w-16 md:h-16 mb-4 text-red-600" />
                           <h3 className="text-2xl md:text-3xl font-black uppercase mb-2">Oops!</h3>
                           <p className="font-bold text-sm md:text-base">{error}</p>
                       </div>
                   </div>
               )}

               <video ref={videoRef} className="hidden" playsInline muted autoPlay />
             
  <canvas ref={canvasRef} className="w-full h-full object-cover" />

            </div>
          </div>

       </div>
    </div>
  );
}