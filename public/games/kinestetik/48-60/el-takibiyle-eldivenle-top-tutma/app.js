// js/app.js
import { gameStore } from './gameStore.js';
import { HandTracker } from './handTracking.js';
import { BaseballScene } from './threeScene.js';
 
document.addEventListener('DOMContentLoaded', () => {
    
  const els = {
    overlay: document.getElementById('game-overlay'),
    startBtn: document.getElementById('start-btn'),
    bgmToggleBtn: document.getElementById('bgm-toggle-btn'), // Müzik Butonu
    overlayTitle: document.getElementById('overlay-title'),
    overlaySubtitle: document.getElementById('overlay-subtitle'),
    overlayIcon: document.getElementById('overlay-icon'),
    hud: document.getElementById('hud'),
    handController: document.getElementById('hand-controller'),
    score: document.getElementById('score-display'),
    level: document.getElementById('level-display'),
    stats: document.getElementById('stats-display'),
    lives: document.querySelectorAll('.life-icon'),
    statusCard: document.getElementById('status-card'),
    statusTitle: document.getElementById('status-title'),
    statusSubtitle: document.getElementById('status-subtitle'),
    video: document.getElementById('video-element'),
    canvas: document.getElementById('skeleton-canvas'),
    gestureLabel: document.getElementById('gesture-label')
  };

  // SES YÖNETİCİSİ (Audio)
  const audioManager = {
    bgm: new Audio('sounds/bgm.mp3'),
    catch: new Audio('sounds/catch.mp3'),
    isBgmPlaying: false,
    init() {
      this.bgm.loop = true;
      this.bgm.volume = 0.4;
      this.catch.volume = 0.8;
    },
    playBgm() {
      if (!this.isBgmPlaying) {
        this.bgm.play().catch(e => console.log("BGM çalınamadı:", e));
        this.isBgmPlaying = true;
        els.bgmToggleBtn.textContent = '🔊';
      }
    },
    toggleBgm() {
      if (this.bgm.paused) {
        this.bgm.play().catch(e => console.log(e));
        this.isBgmPlaying = true;
        els.bgmToggleBtn.textContent = '🔊';
      } else {
        this.bgm.pause();
        this.isBgmPlaying = false;
        els.bgmToggleBtn.textContent = '🔇';
      }
    },
    playCatch() {
      this.catch.currentTime = 0;
      this.catch.play().catch(e => console.log("Yakalama sesi çalınamadı:", e));
    }
  };
  audioManager.init();

  // BGM Tuşu Etkileşimi
  els.bgmToggleBtn.addEventListener('click', () => {
    audioManager.toggleBgm();
  });

  const sceneContainer = document.getElementById('three-container');
  const threeScene = new BaseballScene(sceneContainer);

  const ctx = els.canvas.getContext('2d');
  
  const handTracker = new HandTracker(els.video, (result) => {
    gameStore.setHandOpen(result.gesture === 'open');
    gameStore.setHandPosition(result.position);
    threeScene.updateHandState(result.position, result.gesture === 'closed');
    
    ctx.clearRect(0, 0, els.canvas.width, els.canvas.height);
    if (result.gesture === 'open') els.gestureLabel.textContent = 'Açık ✋';
    else if (result.gesture === 'closed') els.gestureLabel.textContent = 'Yumruk ✊';
    else els.gestureLabel.textContent = 'Aranıyor...';

    if (result.landmarks && result.landmarks.length > 0) {
      const hand = result.landmarks[0];
      const width = els.canvas.width;
      const height = els.canvas.height;
      
      ctx.strokeStyle = result.gesture === 'closed' ? '#22c55e' : '#3b82f6';
      ctx.fillStyle = result.gesture === 'closed' ? '#22c55e' : '#3b82f6';
      ctx.lineWidth = 2;

      const connections = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20],[5,9],[9,13],[13,17]];
      
      connections.forEach(([start, end]) => {
        ctx.beginPath();
        // İskelet Çizimi: CSS'teki transform -scale-x-100 ile uyumlu çalışması için ham 'x' değerleri kullanılır
        ctx.moveTo(hand[start].x * width, hand[start].y * height);
        ctx.lineTo(hand[end].x * width, hand[end].y * height);
        ctx.stroke();
      });

      hand.forEach((lm, i) => {
        ctx.beginPath();
        ctx.arc(lm.x * width, lm.y * height, i === 0 ? 4 : 2, 0, Math.PI * 2);
        if(i === 0) ctx.fillStyle = '#ef4444'; 
        ctx.fill();
      });
    }
  });

  let lastStatus = null;
  
  gameStore.subscribe((state) => {
    
    if (state.status === 'idle') {
      els.overlay.classList.remove('hidden-state');
      els.hud.classList.add('hidden-state');
      els.handController.classList.add('hidden-state');
      
      const isGameOver = state.catchCount > 0 || state.score > 0 || state.missCount > 0;
      if (isGameOver) {
        els.overlayTitle.textContent = 'Oyun Bitti';
        els.overlayIcon.textContent = '⚾';
        els.overlaySubtitle.innerHTML = `Final Skor: <strong class="text-white text-2xl">${state.score}</strong><br/>Seviye ${state.level} - ${state.catchCount} Yakalama`;
        els.startBtn.textContent = 'Tekrar Oyna';
      }
    } else {
      els.overlay.classList.add('hidden-state');
      els.hud.classList.remove('hidden-state');
      els.handController.classList.remove('hidden-state');
    }

    els.score.textContent = state.score.toLocaleString();
    els.level.textContent = `Lv.${state.level}`;
    els.stats.textContent = `${state.catchCount} Yakalama / ${state.missCount} Kaçırma`;

    els.lives.forEach((life, idx) => {
      if (idx < state.lives) {
        life.style.opacity = "1";
        life.style.transform = "scale(1)";
      } else {
        life.style.opacity = "0.3";
        life.style.transform = "scale(0.8)";
      }
    });

    if (state.status !== lastStatus) {
      els.statusCard.classList.remove('hidden-state');
      
      if (state.status === 'waiting') {
        els.statusTitle.textContent = "Hazır";
        els.statusSubtitle.textContent = "✋ Açık El ile atış başlat";
        els.statusCard.className = "bg-black/70 border border-blue-500 p-6 rounded-xl";
      } else if (state.status === 'pitching') {
        els.statusTitle.textContent = "Atış...";
        els.statusSubtitle.textContent = "Hazırlanıyor";
        els.statusCard.className = "bg-black/70 border border-orange-500 p-6 rounded-xl";
      } else if (state.status === 'flying') {
        els.statusTitle.textContent = "Geliyor!";
        els.statusSubtitle.textContent = "✊ Yumruk ile yakala";
        els.statusCard.className = "bg-black/70 border border-green-500 p-6 rounded-xl";
      }

      if (state.lastResult === 'catch' && state.status === 'waiting') {
        audioManager.playCatch();
        els.statusTitle.textContent = "Harika Yakalama!";
        els.statusSubtitle.textContent = `+${state.resultScore} pts`;
        els.statusCard.className = "bg-green-900/80 border border-green-400 p-6 rounded-xl scale-110 transition-transform";
      } else if (state.lastResult === 'miss' && state.status === 'waiting') {
        els.statusTitle.textContent = "Kaçırdın...";
        els.statusSubtitle.textContent = "Dikkatli ol!";
        els.statusCard.className = "bg-red-900/80 border border-red-400 p-6 rounded-xl";
      }
      
      lastStatus = state.status;
    }

    if (state.status === 'waiting' && state.isHandOpen && !threeScene.ball) {
      gameStore.setStatus('pitching');
      threeScene.triggerPitch();
    }
  });

  els.startBtn.addEventListener('click', () => {
    handTracker.start();
    audioManager.playBgm();
    threeScene.resetScene(); 
    gameStore.resetGame();
  });

});