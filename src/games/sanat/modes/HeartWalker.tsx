import { ColorTheme } from '../KeithHaring';

// --- PHYSICS STATE MANAGEMENT ---
const physicsState = {
  left: { x: 0, y: 0, scale: 1, initialized: false },
  right: { x: 0, y: 0, scale: 1, initialized: false }
};

// Configuration
const LERP_POSITION = 0.2; 
const LERP_SCALE = 0.2;    // Increased for better responsiveness
const BASE_HEART_SIZE = 150;
const MIN_SCALE = 0.5;
const MAX_SCALE = 4.0;     // Increased max range

// Helper: Linear Interpolation
const lerp = (start: number, end: number, factor: number) => {
  return start + (end - start) * factor;
};

// Helper: Calculate distance between two points
const getDistance = (p1: {x: number, y: number}, p2: {x: number, y: number}) => {
  return Math.hypot(p1.x - p2.x, p1.y - p2.y);
};

export const drawHeartWalker = (
  ctx: CanvasRenderingContext2D,
  landmarks: any[],
  colors: ColorTheme,
  heartImage: HTMLImageElement | null
) => {
  // --- 1. Identify Key Landmarks ---
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  
  const leftIndex = landmarks[19];
  const leftThumb = landmarks[21];
  const rightIndex = landmarks[20];
  const rightThumb = landmarks[22];

  const isValid = (lm: any) => lm && (lm.visibility === undefined || lm.visibility > 0.5);

  // --- 2. Calculate Reference Size ---
  let shoulderDist = 100;
  if (leftShoulder && rightShoulder) {
    shoulderDist = getDistance(leftShoulder, rightShoulder);
  }

  // --- 3. Calculate Scales & Draw Pinch Lines ---
  
  const calculatePinchScaleAndDrawLine = (index: any, thumb: any) => {
    if (!isValid(index) || !isValid(thumb)) return 1.0; 
    
    // Draw the "Parameter" Line
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(index.x, index.y);
    ctx.lineTo(thumb.x, thumb.y);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#00FF00"; // Bright Green for visibility
    ctx.lineCap = "round";
    ctx.stroke();
    
    // Draw dots at tips
    ctx.fillStyle = "#00FF00";
    ctx.beginPath(); ctx.arc(index.x, index.y, 4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(thumb.x, thumb.y, 4, 0, Math.PI*2); ctx.fill();
    ctx.restore();

    // Calculate Scale
    const pinchDist = getDistance(index, thumb);
    const relativePinch = pinchDist / shoulderDist; 
    
    // Formula: Adjusted sensitivity
    // 0.05 relative pinch (touching) -> Min Scale
    // 0.30 relative pinch (open) -> Max Scale
    const scale = MIN_SCALE + (relativePinch * 8.0); 
    
    return Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE);
  };

  // Cross-Hand Control Logic
  // Left Pinch controls RIGHT Heart
  const targetScaleForRightHeart = calculatePinchScaleAndDrawLine(leftIndex, leftThumb);

  // Right Pinch controls LEFT Heart
  const targetScaleForLeftHeart = calculatePinchScaleAndDrawLine(rightIndex, rightThumb);


  // --- 4. Process & Draw Hands ---
  
  const processHand = (
    indexTip: any, 
    side: 'left' | 'right', 
    targetScale: number
  ) => {
    if (!isValid(indexTip)) return;

    const state = physicsState[side];

    if (!state.initialized) {
      state.x = indexTip.x;
      state.y = indexTip.y - 100;
      state.scale = targetScale;
      state.initialized = true;
    }

    // Smooth Updates
    state.x = lerp(state.x, indexTip.x, LERP_POSITION);
    state.y = lerp(state.y, indexTip.y - 100, LERP_POSITION);
    state.scale = lerp(state.scale, targetScale, LERP_SCALE);

    // Draw Radiant Lines
    drawHandRadiance(ctx, indexTip.x, indexTip.y);

    // Draw Heart Image
    if (heartImage) {
      const currentSize = BASE_HEART_SIZE * state.scale;

      ctx.save();
      ctx.translate(state.x, state.y);
      ctx.drawImage(heartImage, -currentSize / 2, -currentSize / 2, currentSize, currentSize);
      ctx.restore();
    }
  };

  processHand(leftIndex, 'left', targetScaleForLeftHeart);
  processHand(rightIndex, 'right', targetScaleForRightHeart);
};

// --- Helper: Radiant Lines ---
const drawHandRadiance = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "black"; 

  const count = 5;
  const radius = 60;

  for (let i = 0; i < count; i++) {
    const angle = Math.PI + (i / (count - 1)) * Math.PI; 
    const sx = Math.cos(angle) * radius;
    const sy = Math.sin(angle) * radius;
    
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(
        sx * 1.15 + (Math.random() * 10 - 5), 
        sy * 1.15, 
        sx * 1.3, 
        sy * 1.3
    );
    ctx.stroke();
  }
  ctx.restore();
};