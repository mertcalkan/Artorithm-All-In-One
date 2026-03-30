import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Trash2,
  Grid,
  Shapes,
  ArrowLeft, // Added
  Settings2, // Added
  Save,       // Added
} from 'lucide-react';


// --- COLORS ---
// (Palette remains unchanged)
const KANDINSKY_PALETTE = [
  'hsla(265, 70%, 50%, 0.95)', // Medium Purple
  'hsla(35, 90%, 55%, 0.95)',  // Bright Orange
  'hsla(175, 60%, 45%, 0.9)',  // Deep Teal
  'hsla(48, 90%, 50%, 0.95)',  // Sunshine Yellow
  'hsla(355, 75%, 50%, 0.9)',  // True Red
  'hsla(210, 70%, 40%, 0.9)',  // Darker Blue
  'hsla(120, 50%, 45%, 0.9)',  // Forest Green
  'hsla(300, 55%, 40%, 0.95)', // Muted Magenta
  'hsla(195, 75%, 60%, 0.9)',  // Sky Blue
  'hsla(60, 60%, 70%, 0.95)',  // Creamy Yellow
  'hsla(0, 0%, 25%, 0.85)',    // Dark Grey (for strong lines)
  'hsla(0, 0%, 90%, 0.9)',     // Light Grey (for subtle contrasts)
  'hsla(20, 60%, 70%, 0.9)',   // Coral (New)
  'hsla(100, 30%, 60%, 0.9)',  // Olive Green (New)
  'hsla(240, 40%, 65%, 0.9)',  // Lavender (New, different from vibrant purple)
  'hsla(0, 80%, 70%, 0.9)',    // Light Red/Pink (New)
];

// (Types remain unchanged)
type VisualStyle = 'composition' | 'concentric';
type ElementType = 'wash' | 'geometric' | 'line' | 'texture' | 'concentric_circle' | 'polygon';
type GeoShape = 'circle' | 'triangle' | 'square' | 'arc' | 'trapezoid' | 'blob';
type TextureType = 'grid' | 'dots' | 'parallel_lines' | 'wavy_lines';

interface KandinskyElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  size: number;
  color: string;
  rotation: number;
  shape?: GeoShape;
  textureType?: TextureType;
  endX?: number;
  endY?: number;
  lineWidth?: number;
  gridIndex?: number;
  points?: {x: number, y: number}[];
}

export default function KandinskySound() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isListening, setIsListening] = useState(false);
  const [visualStyle, setVisualStyle] = useState<VisualStyle>('composition');
  const [elements, setElements] = useState<KandinskyElement[]>([]);
  const [gridColors, setGridColors] = useState<string[]>([]);
  const navigate = useNavigate();
  // --- NEW STATE for mobile menu ---
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const focalPoint = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastCreationTime = useRef<number>(0);
  const cellColorHistory = useRef<Record<number, Set<string>>>({});

  const resetComposition = () => {
    // (Function remains unchanged)
    focalPoint.current = {
        x: window.innerWidth * (0.3 + Math.random() * 0.4),
        y: window.innerHeight * (0.3 + Math.random() * 0.4)
    };
    setElements([]);
    if (visualStyle === 'concentric') {
        setGridColors([]);
        cellColorHistory.current = {};
    }
  };

  const getGridInfo = (canvasWidth: number, canvasHeight: number) => {
    // (Function remains unchanged)
    const cols = window.innerWidth > 600 ? 4 : 2;
    const rows = window.innerWidth > 600 ? 3 : 6;
    const cellWidth = canvasWidth / cols;
    const cellHeight = canvasHeight / rows;
    return { cols, rows, cellWidth, cellHeight, totalCells: cols * rows };
  };

  useEffect(() => {
    // (Function remains unchanged)
    if (visualStyle === 'concentric') {
       const canvas = canvasRef.current;
       if (canvas) {
           const { totalCells } = getGridInfo(canvas.width, canvas.height);
           if (gridColors.length !== totalCells) {
              const newColors = Array(totalCells).fill(null).map(() =>
                KANDINSKY_PALETTE[Math.floor(Math.random() * KANDINSKY_PALETTE.length)]
              );
              setGridColors(newColors);
              const initialHistory: Record<number, Set<string>> = {};
              newColors.forEach((color, index) => {
                  initialHistory[index] = new Set([color]);
              });
              cellColorHistory.current = initialHistory;
           }
       }
    } else {
      focalPoint.current = {
          x: window.innerWidth * (0.3 + Math.random() * 0.4),
          y: window.innerHeight * (0.3 + Math.random() * 0.4)
      };
    }
  }, [visualStyle]);

  // --- DRAWING LOGIC ---
  const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    // (Function remains unchanged)
    if (visualStyle === 'composition') {
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, '#f8f5e6');
      gradient.addColorStop(1, '#eaddc5');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      const { cols, cellWidth, cellHeight } = getGridInfo(canvas.width, canvas.height);
      gridColors.forEach((color, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        ctx.fillStyle = color;
        ctx.fillRect(col * cellWidth - 1, row * cellHeight - 1, cellWidth + 2, cellHeight + 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 3;
        ctx.strokeRect(col * cellWidth, row * cellHeight, cellWidth, cellHeight);
      });
    }

    elements.forEach((el) => {
      ctx.save();
      if (visualStyle === 'composition') {
        if (el.type === 'wash') {
          // ... (wash logic)
            ctx.globalCompositeOperation = 'multiply';
            ctx.filter = 'blur(12px)';
            ctx.fillStyle = el.color;
            ctx.beginPath();
            ctx.moveTo(el.x, el.y - el.size/2);
            ctx.bezierCurveTo(el.x + el.size, el.y - el.size, el.x + el.size, el.y + el.size, el.x, el.y + el.size/2);
            ctx.bezierCurveTo(el.x - el.size, el.y + el.size, el.x - el.size, el.y - el.size, el.x, el.y - el.size/2);
            ctx.fill();
            ctx.filter = 'none';
        } else if (el.type === 'geometric') {
          // ... (geometric logic)
            ctx.translate(el.x, el.y);
            ctx.rotate(el.rotation);
            ctx.fillStyle = el.color;
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 2 + Math.random() * 2;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.beginPath();
            switch (el.shape) {
              case 'circle': ctx.arc(0, 0, el.size / 2, 0, Math.PI * 2); break;
              case 'square':
                  ctx.moveTo(-el.size/2, -el.size/2);
                  ctx.lineTo(el.size/2 + Math.random()*5, -el.size/2 + Math.random()*5);
                  ctx.lineTo(el.size/2, el.size/2);
                  ctx.lineTo(-el.size/2 + Math.random()*5, el.size/2 - Math.random()*5);
                  ctx.closePath();
                  break;
              case 'triangle':
                ctx.moveTo(0, -el.size / 1.8);
                ctx.lineTo(-el.size / 2.2, el.size / 2.5);
                ctx.lineTo(el.size / 1.5, el.size / 3);
        
                ctx.closePath();
                break;
              case 'arc':
                 ctx.arc(0, 0, el.size/2, Math.PI, Math.PI * (1.2 + Math.random() * 0.8));
                 ctx.strokeStyle = el.color.replace('0.95)', '1)').replace('0.9)', '1)');
                 ctx.lineWidth = 6 + Math.random() * 6;
        
                 ctx.stroke();
        
                 ctx.restore();
        
                 return;
        
              case 'trapezoid':
        
                 ctx.moveTo(-el.size / 2, -el.size / 2);
        
                 ctx.lineTo(el.size / 2, -el.size / 2 + el.size * 0.2 * (Math.random() - 0.5));
        
                 ctx.lineTo(el.size / 2, el.size / 2 + el.size * 0.2 * (Math.random() - 0.5));
        
                 ctx.lineTo(-el.size / 2, el.size / 2);
        
                 ctx.closePath();
        
                 break;
        
              case 'blob':
        
                   ctx.moveTo(0, -el.size / 2);
        
                   ctx.bezierCurveTo(el.size / 2, -el.size / 2, el.size, el.size / 2, 0, el.size / 2);
        
                   ctx.bezierCurveTo(-el.size, el.size / 2, -el.size / 2, -el.size / 2, 0, -el.size / 2);
        
                   ctx.closePath();
        
                   break;
        
            }
            ctx.fill();
            ctx.stroke();
             if (Math.random() > 0.5) {
        
                 ctx.lineWidth = 1;
        
                 ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        
                 ctx.stroke();
        
             }
        } else if (el.type === 'polygon' && el.points) {
          // ... (polygon logic)
            ctx.translate(el.x, el.y);
            ctx.rotate(el.rotation);
            ctx.fillStyle = el.color;
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 2 + Math.random() * 2;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.beginPath();
            el.points.forEach((p, i) => {
                if (i === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
            });
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (el.type === 'line') {
          // ... (line logic)
            ctx.beginPath();
            ctx.moveTo(el.x, el.y);
            if (Math.random() > 0.6) {
                 ctx.quadraticCurveTo(el.x + (Math.random()-0.5)*100, el.y + (Math.random()-0.5)*100, el.endX || el.x, el.endY || el.y);
            } else {
                ctx.lineTo(el.endX || el.x + 100, el.endY || el.y + 100);
            }
            ctx.strokeStyle = '#0a0a0a';
            ctx.lineWidth = el.lineWidth || 3;
            ctx.lineCap = 'round';
            ctx.stroke();
        } else if (el.type === 'texture') {
          // ... (texture logic)
              ctx.translate(el.x, el.y);
              ctx.rotate(el.rotation);
              ctx.fillStyle = '#1a1a1a';
              ctx.strokeStyle = '#1a1a1a';
              const tSize = el.size / 3;
        
              if (el.textureType === 'grid') {
                  for(let i=0; i<3; i++) {
                      for(let j=0; j<3; j++) {
                          if ((i+j) % 2 === 0) ctx.fillRect(i*tSize - el.size/2, j*tSize - el.size/2, tSize, tSize);
                          else ctx.strokeRect(i*tSize - el.size/2, j*tSize - el.size/2, tSize, tSize);
        
                      }
        
                  }
        
              } else if (el.textureType === 'dots') {
        
                  for(let i=0; i<5; i++) {
        
                      for(let j=0; j<5; j++) {
        
                          if (Math.random() > 0.3) {
        
                              ctx.beginPath();
        
                              ctx.arc(i*tSize*0.8 - el.size/2, j*tSize*0.8 - el.size/2, 2, 0, Math.PI*2);
        
                              ctx.fill();
        
                          }
        
                      }
        
                  }
        
              } else if (el.textureType === 'parallel_lines') {
        
                  ctx.lineWidth = 2;
        
                  for(let i=0; i<4; i++) {
        
                       ctx.beginPath();
        
                       ctx.moveTo(-el.size/2, i*tSize*1.5 - el.size/2);
        
                       ctx.lineTo(el.size/2, i*tSize*1.5 - el.size/2);
        
                       ctx.stroke();
        
                  }
    
            } else if (el.textureType === 'wavy_lines') {
        
                  ctx.lineWidth = 1.5;
        
                  for(let i=0; i<4; i++) {
        
                      ctx.beginPath();
        
                      ctx.moveTo(-el.size/2, i*tSize*1.5 - el.size/2);
        
                      for(let j=0; j<10; j++) {
        
                          ctx.lineTo(-el.size/2 + j * (el.size/10), i*tSize*1.5 - el.size/2 + Math.sin(j*0.8 + el.rotation) * 5);
        
                      }
        
                      ctx.stroke();
        
                  }
        
              }
        }

      } else if (visualStyle === 'concentric' && el.type === 'concentric_circle') {
        // ... (concentric logic)
          if (el.gridIndex !== undefined) {
             const { cols, cellWidth, cellHeight } = getGridInfo(canvas.width, canvas.height);
             const col = el.gridIndex % cols;
             const row = Math.floor(el.gridIndex / cols);
             const centerX = (col * cellWidth) + (cellWidth / 2) + (Math.random() - 0.5) * 4;
             const centerY = (row * cellHeight) + (cellHeight / 2) + (Math.random() - 0.5) * 4;
        
             ctx.fillStyle = el.color;
             ctx.beginPath();
             const radius = el.size / 2;
             for (let i = 0; i <= Math.PI * 2 + 0.1; i += 0.2) {
                 const rOffset = (Math.sin(i * 2 + el.rotation) * radius * 0.05) + (Math.cos(i * 3) * radius * 0.03);
                 ctx.lineTo(centerX + Math.cos(i) * (radius + rOffset), centerY + Math.sin(i) * (radius + rOffset));
        
             }
        
             ctx.closePath();
        
             ctx.fill();
        
             ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        
             ctx.lineWidth = 1.5;
        
             ctx.stroke();
        
          }
      }
      ctx.restore();
    });
  };

  useEffect(() => {
    // (Function remains unchanged)
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    draw(ctx, canvas);
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      draw(ctx, canvas);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [elements, visualStyle, gridColors]);

  const getColorFromPitch = (pitchIndex: number): string => {
    // (Function remains unchanged)
    const index = Math.floor((pitchIndex / 200) * KANDINSKY_PALETTE.length) % KANDINSKY_PALETTE.length;
    return KANDINSKY_PALETTE[index];
  };

  const analyzeAudio = () => {
    if (!analyserRef.current || !dataArrayRef.current) return;
    analyserRef.current.getByteFrequencyData(dataArrayRef.current);
    
    // (Audio analysis logic remains unchanged)
    let sum = 0;
    let maxFreqVal = 0;
    let maxFreqIndex = 0;
    for (let i = 0; i < dataArrayRef.current.length; i++) {
      const val = dataArrayRef.current[i];
      sum += val;
      if (val > maxFreqVal) {
        maxFreqVal = val;
        maxFreqIndex = i;
      }
    }
    const averageVolume = sum / dataArrayRef.current.length;
    let highFreqSum = 0;
    const highFreqStart = Math.floor(dataArrayRef.current.length * 0.7);
    for (let i = highFreqStart; i < dataArrayRef.current.length; i++) {
      highFreqSum += dataArrayRef.current[i];
    }
    const sharpness = highFreqSum / (dataArrayRef.current.length - highFreqStart);
    const now = Date.now();
    const throttle = visualStyle === 'concentric' ? 200 : 120;

    if (now - lastCreationTime.current > throttle && averageVolume > 12) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      let newElement: KandinskyElement | null = null;
      
      // --- NEW: Mobile check ---
      const isMobile = canvas.width < 768;

      if (visualStyle === 'composition') {
         const fp = focalPoint.current;

         // (Color logic remains unchanged)
         let elementColor = getColorFromPitch(maxFreqIndex);
         if (elementColor.includes('hsla(265') && Math.random() > 0.5) {
             const nonPurplePalette = KANDINSKY_PALETTE.filter(c => !c.includes('hsla(265'));
             elementColor = nonPurplePalette[Math.floor(Math.random() * nonPurplePalette.length)];
         }
         
         // (Line logic remains unchanged)
         if (sharpness > 35 && averageVolume > 25) {
             const isRadiating = Math.random() > 0.5;
             const startX = isRadiating ? fp.x + (Math.random()-0.5)*100 : Math.random() * canvas.width;
             const startY = isRadiating ? fp.y + (Math.random()-0.5)*100 : Math.random() * canvas.height;
             const endX = isRadiating ? (Math.random() > 0.5 ? 0 : canvas.width) : fp.x + (Math.random()-0.5)*300;
             const endY = isRadiating ? Math.random() * canvas.height : fp.y + (Math.random()-0.5)*300;
             newElement = { id: crypto.randomUUID(), type: 'line', x: startX, y: startY, size: 0, endX, endY, color: '#0a0a0a', rotation: 0, lineWidth: 1 + Math.random() * 4 };
         
         // --- MODIFIED: Shape/Polygon logic ---
         } else if (averageVolume > 20) {
             // Adjust size and distance for mobile
             const size = Math.min(isMobile ? 250 : 400, Math.max(40, averageVolume * 5));
             const distanceBias = Math.random() * Math.random();
             const angle = Math.random() * Math.PI * 2;
             // Reduce distance on mobile to prevent overflow
             const distance = distanceBias * Math.max(canvas.width, canvas.height) * (isMobile ? 0.4 : 0.6); 
             const x = fp.x + Math.cos(angle) * distance;
             const y = fp.y + Math.sin(angle) * distance;

             const shapeChoice = Math.random();
             if (shapeChoice < 0.3) { 
                 const shapeType: GeoShape = (['circle', 'square', 'triangle', 'arc', 'trapezoid', 'blob'] as const)[Math.floor(Math.random() * 6)];
                 newElement = { id: crypto.randomUUID(), type: 'geometric', shape: shapeType, x, y, size, color: elementColor, rotation: Math.random() * Math.PI * 2 };
             } else { 
                 const numPoints = Math.floor(Math.random() * 3) + 4; 
                 const points = Array.from({ length: numPoints }).map(() => ({
                     x: (Math.random() - 0.5) * size * (0.8 + Math.random()*0.4),
                     y: (Math.random() - 0.5) * size * (0.8 + Math.random()*0.4),
                 }));
                 newElement = { id: crypto.randomUUID(), type: 'polygon', points, x, y, size, color: elementColor, rotation: Math.random() * Math.PI * 2 };
             }
         
         // (Texture/Wash logic remains unchanged)
         } else if (averageVolume > 8 && sharpness > 20) {
              const texType: TextureType = (['grid', 'dots', 'parallel_lines', 'wavy_lines'] as const)[Math.floor(Math.random() * 4)];
              newElement = { id: crypto.randomUUID(), type: 'texture', textureType: texType, x: Math.random() * canvas.width, y: Math.random() * canvas.height, size: 30 + Math.random() * 40, color: '#1a1a1a', rotation: Math.random() * 0.5 - 0.25 };
         } else if (averageVolume > 12) {
             newElement = { id: crypto.randomUUID(), type: 'wash', x: Math.random() * canvas.width, y: Math.random() * canvas.height, size: 150 + Math.random() * 500, color: elementColor.replace('0.95)', '0.15)').replace('0.9)', '0.15)'), rotation: 0 };
         }
      } else {
        // (Concentric logic remains unchanged)
          const { totalCells, cellWidth, cellHeight } = getGridInfo(canvas.width, canvas.height);
          const targetIndex = Math.floor(Math.random() * totalCells);
          const minDimension = Math.min(cellWidth, cellHeight);
          const preferredColor = getColorFromPitch(maxFreqIndex);
          let finalColor = preferredColor;
          if (!cellColorHistory.current[targetIndex]) cellColorHistory.current[targetIndex] = new Set();
          const usedColors = cellColorHistory.current[targetIndex];
          if (usedColors.has(preferredColor)) {
              const availableColors = KANDINSKY_PALETTE.filter(c => !usedColors.has(c));
              finalColor = availableColors.length > 0 ? availableColors[Math.floor(Math.random() * availableColors.length)] : KANDINSKY_PALETTE[Math.floor(Math.random() * KANDINSKY_PALETTE.length)];
          }
          usedColors.add(finalColor);
          const sizeBase = (averageVolume / 100) * minDimension;
          const sizeRandom = Math.random() * minDimension * 0.8;
          const finalSize = Math.min(minDimension * 0.9, Math.max(minDimension * 0.15, (sizeBase + sizeRandom) / 1.5));
          newElement = { id: crypto.randomUUID(), type: 'concentric_circle', x: 0, y: 0, gridIndex: targetIndex, size: finalSize, color: finalColor, rotation: Math.random() * 10 };
      }

      if (newElement) {
          const limit = visualStyle === 'concentric' ? 300 : 70;
          setElements((prev) => [...prev.slice(-limit), newElement!]);
          lastCreationTime.current = now;
      }
    }
    animationFrameRef.current = requestAnimationFrame(analyzeAudio);
  };

  const startListening = async () => {
    // (Function remains unchanged)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
      setIsListening(true);
      analyzeAudio();
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Microphone access is needed.');
    }
  };

  const stopListening = () => {
    // (Function remains unchanged)
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (audioContextRef.current) audioContextRef.current.close();
    setIsListening(false);
  };

  useEffect(() => {
      return () => stopListening();
  }, []);

  const switchStyle = (style: VisualStyle) => {
      setVisualStyle(style);
      resetComposition();
  }
  
  // --- NEW: Save Image Function ---
  const handleSaveImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = 'kandinsky_art.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    link.remove();
  };

  return (
    <div className="min-h-screen bg-stone-100 overflow-hidden relative">
      
      {/* --- MODIFIED: Responsive Back Button --- */}
      <div className="fixed top-4 left-4 z-50">
        {/* Desktop Back Button */}
        <div className="hidden md:block">
   
        </div>
        {/* Mobile Icon-Only Back Button */}
        <button
          onClick={() => navigate('/')}
          className="w-12 h-12 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-full shadow-md ring-1 ring-black/5 md:hidden"
        >
          <ArrowLeft size={20} className="text-gray-800" />
        </button>
      </div>
<button
        onClick={isListening ? stopListening : startListening}
        className={`fixed top-4 right-4 z-50 w-12 h-12 flex items-center justify-center rounded-full shadow-lg ring-1 ring-black/5 md:hidden transition-all duration-200 ${
          isListening
            ? 'bg-rose-500 hover:bg-rose-600 text-white scale-105'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
        }`}
      >
        {isListening ? <MicOff size={20} /> : <Mic size={20} />}
      </button>

      {/* --- NEW: Mobile Menu Toggle --- */}
      <div className="fixed top-20 left-4 z-50 flex flex-col gap-3 md:hidden">
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="w-12 h-12 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-full shadow-md ring-1 ring-black/5"
        >
          <Settings2 size={20} className="text-gray-800" />
        </button>
      </div>
      
      {/* --- NEW: Mobile Menu Panel --- */}
      <div 
        className={`fixed top-36 left-4 z-40 w-[calc(100%-2rem)] max-w-xs p-4 bg-white/95 backdrop-blur-lg rounded-2xl shadow-xl ring-1 ring-black/5 transition-all duration-300 ease-in-out md:hidden ${
          isMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        {/* Mode Switch */}
        <div className="bg-gray-100 rounded-xl p-1.5 flex mb-4">
          <button onClick={() => { switchStyle('composition'); setIsMenuOpen(false); }} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm ${visualStyle === 'composition' ? 'bg-white text-indigo-700 font-semibold shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}>
            <Shapes size={16} />
            <span>Abstract</span>
          </button>
          <button onClick={() => { switchStyle('concentric'); setIsMenuOpen(false); }} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm ${visualStyle === 'concentric' ? 'bg-white text-indigo-700 font-semibold shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}>
           <Grid size={16} />
            <span>Circles</span>
          </button>
        </div>
        {/* Save Button */}
        <button onClick={() => { handleSaveImage(); setIsMenuOpen(false); }} className="w-full bg-sky-100 hover:bg-sky-200 text-sky-700 px-6 py-3 rounded-xl transition-all font-semibold flex items-center justify-center gap-2 text-sm">
          <Save className="w-5 h-5" />
          Save Image
        </button>
      </div>

      {/* --- MODIFIED: Desktop UI (Hidden on Mobile) --- */}
      <div className="hidden md:flex fixed top-6 right-6 z-50 flex-col gap-4 max-w-xs">
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-2 shadow-md ring-1 ring-black/5 flex">
              <button onClick={() => switchStyle('composition')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl transition-all ${visualStyle === 'composition' ? 'bg-indigo-100 text-indigo-700 font-semibold' : 'text-gray-500 hover:bg-gray-100'}`}><Shapes size={18} /><span>Abstract</span></button>
              <button onClick={() => switchStyle('concentric')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl transition-all ${visualStyle === 'concentric' ? 'bg-indigo-100 text-indigo-700 font-semibold' : 'text-gray-500 hover:bg-gray-100'}`}><Grid size={18} /><span>Circles</span></button>
          </div>
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-xl ring-1 ring-black/5">
          <h2 className="text-xl font-bold text-gray-900 mb-2">{visualStyle === 'composition' ? 'Kandinsky Composition' : 'Concentric Circles'}</h2>
          <p className="text-sm text-gray-600 mb-6 leading-relaxed">{visualStyle === 'composition' ? 'Soft sounds paint washes, loud notes add shapes, and sharp noises draw lines.' : 'Sing or clap to add colorful layers to the circle grid.'}</p>
          <div className="flex flex-col gap-3">
            <button onClick={isListening ? stopListening : startListening} className={`w-full ${isListening ? 'bg-rose-500 hover:bg-rose-600' : 'bg-indigo-600 hover:bg-indigo-700'} text-white px-6 py-4 rounded-xl transition-all shadow-md font-bold flex items-center justify-center gap-3`}>{isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}{isListening ? 'Stop' : 'Start'}</button>
            <button onClick={resetComposition} className="w-full bg-stone-200 hover:bg-stone-300 text-stone-700 px-6 py-3 rounded-xl transition-all font-semibold flex items-center justify-center gap-2"><Trash2 className="w-5 h-5" />Clear Canvas</button>
            {/* NEW Save Button for Desktop */}
            <button onClick={handleSaveImage} className="w-full bg-sky-100 hover:bg-sky-200 text-sky-700 px-6 py-3 rounded-xl transition-all font-semibold flex items-center justify-center gap-2">
              <Save className="w-5 h-5" />
              Save Image
            </button>
          </div>
        </div>
      </div>
      
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}