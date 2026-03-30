import { HandTrackingManager } from './handTracking.js';
import { DrivingGame } from './drivingGame.js';

async function main() {
  const canvas = document.getElementById('game-canvas');
  
  console.log('🚗 Initializing Hand Tracking Driving Game...');
  
  const handTracking = new HandTrackingManager();
  await handTracking.initialize();
  
  const game = new DrivingGame(canvas);
  game.initialize();
  
  console.log('✅ Game initialized! Show your hand to start driving.');
  
  // Info Modal Logic
  const infoBtn = document.getElementById('info-btn');
  const infoModal = document.getElementById('info-modal');
  const closeBtn = document.getElementById('close-modal-btn');

  infoBtn.addEventListener('click', () => {
    infoModal.style.display = 'block';
  });

  closeBtn.addEventListener('click', () => {
    infoModal.style.display = 'none';
  });
  
  let lastTime = performance.now();
  
  function animate() {
    requestAnimationFrame(animate);
    
    const currentTime = performance.now();
    const deltaTime = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    
    const handData = handTracking.getHandData();
    game.updateInput(handData);
    game.update(deltaTime);
    game.render();
  }
  
  animate();
}

document.addEventListener('DOMContentLoaded', () => {
  main().catch(error => {
    console.error('Failed to start game:', error);
    document.getElementById('loading').innerHTML = 
      '<div>❌ Error loading game</div><div style="font-size: 14px; margin-top: 10px;">' + 
      error.message + '</div>';
  });
});