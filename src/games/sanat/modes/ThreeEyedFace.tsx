import { ColorTheme } from '../KeithHaring';

// --- CONFIGURATION ---
// Determines how "heavy" the movement feels. 
// 0.1 = Very smooth/slow (high latency)
// 0.5 = Snappy (some jitter)
// 0.2 is a good balance for a face mask.
const LERP_FACTOR = 0.2; 

// --- STATE MANAGEMENT ---
// We store these variables outside the function so they persist between frames.
// This allows us to remember where the face was 16ms ago.
let prevRotation = 0;
let prevSize = 0;
let hasInitialized = false;

// Helper: Linear Interpolation (Smoothing function)
const lerp = (start: number, end: number, factor: number) => {
  return start + (end - start) * factor;
};

export const drawThreeEyedFace = (
  ctx: CanvasRenderingContext2D,
  landmarks: any[],
  colors: ColorTheme,
  image: HTMLImageElement | null
) => {
  const nose = landmarks[0];
  const leftEye = landmarks[2];
  const rightEye = landmarks[5];

  // We strictly require the NOSE and BOTH EYES to be visible.
  // Using a single strict reference prevents the "size snapping" that happens
  // when switching between eyes and ears.
  if (nose && leftEye && rightEye) {
    
    // 1. Calculate Target Values (Raw Data)
    const rawWidth = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y);
    const rawRotation = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
    
    // 6.5 multiplier fits the "Three Eyed Face" asset proportions best based on eye distance
    const targetSize = rawWidth * 6.5; 
    const targetRotation = rawRotation;

    // 2. Initialize if first run (prevents the face growing from 0)
    if (!hasInitialized) {
      prevSize = targetSize;
      prevRotation = targetRotation;
      hasInitialized = true;
    }

    // 3. Apply Smoothing (Lerp)
    // We update the global variables with the new smoothed value
    prevSize = lerp(prevSize, targetSize, LERP_FACTOR);
    
    // Angle interpolation handles the wrap-around case (though rare for head tilt)
    // For simple head tilting, standard lerp is usually sufficient and stable.
    prevRotation = lerp(prevRotation, targetRotation, LERP_FACTOR);

    // 4. Draw
    ctx.save();
    ctx.translate(nose.x, nose.y);
    ctx.rotate(prevRotation);

    if (image) {
      // Draw Image
      ctx.drawImage(image, -prevSize / 2, -prevSize / 2, prevSize, prevSize);
      
      // Draw Border
      ctx.strokeStyle = "black";
      ctx.lineWidth = 8;
      ctx.strokeRect(-prevSize / 2, -prevSize / 2, prevSize, prevSize);
    } else {
      // Fallback Box
      ctx.fillStyle = colors.primary;
      ctx.fillRect(-prevSize / 2, -prevSize / 2, prevSize, prevSize);
      ctx.lineWidth = 8;
      ctx.strokeStyle = "black";
      ctx.strokeRect(-prevSize / 2, -prevSize / 2, prevSize, prevSize);
    }
    ctx.restore();
  } else {
    // If we lose tracking, we don't reset 'hasInitialized'. 
    // This ensures that when tracking returns, it snaps back smoothly 
    // from the last known good position rather than resetting to 0.
  }
};