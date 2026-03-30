// gameStore.js

const LEVEL_CONFIG = [
  { speed: 1.2, interval: 5000 },
  { speed: 1.5, interval: 4500 },
  { speed: 1.8, interval: 4000 },
  { speed: 2.2, interval: 3500 },
  { speed: 2.6, interval: 3000 },
];

class GameStore {
  constructor() {
    this.state = {
      status: 'idle',
      score: 0,
      level: 1,
      lives: 3,
      catchCount: 0,
      missCount: 0,
      ballSpeed: LEVEL_CONFIG[0].speed,
      spawnInterval: LEVEL_CONFIG[0].interval,
      isHandOpen: false,
      handPosition: null,
      lastResult: null,
      resultScore: 0,
    };
    
    // State değişikliklerini dinleyecek fonksiyonlar (UI güncellemesi vb. için)
    this.listeners = [];
  }

  // Herhangi bir listener eklemek için
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // State'i güncelleyen ve dinleyicileri tetikleyen çekirdek metod
  set(partialState) {
    this.state = { ...this.state, ...partialState };
    this.listeners.forEach(listener => listener(this.state));
  }

  getState() {
    return this.state;
  }

  setStatus(status) {
    this.set({ status });
  }

  setHandOpen(isOpen) {
    this.set({ isHandOpen: isOpen });
  }

  setHandPosition(pos) {
    this.set({ handPosition: pos });
  }

  catchBall() {
    const { score, catchCount, level } = this.state;
    const earnedScore = level * 100;
    const newScore = score + earnedScore;
    const newCatchCount = catchCount + 1;
    
    // Ses çalma işlemini buraya entegre edebiliriz
    // audioManager.playSoundEffect('./sounds/catch.mp3', 0.7);

    if (newCatchCount % 5 === 0 && level < LEVEL_CONFIG.length) {
      const nextLevel = Math.min(level + 1, LEVEL_CONFIG.length);
      const config = LEVEL_CONFIG[nextLevel - 1];
      this.set({
        score: newScore,
        catchCount: newCatchCount,
        level: nextLevel,
        ballSpeed: config.speed,
        spawnInterval: config.interval,
        status: 'waiting',
        lastResult: 'catch',
        resultScore: earnedScore,
      });
    } else {
      this.set({
        score: newScore,
        catchCount: newCatchCount,
        status: 'waiting',
        lastResult: 'catch',
        resultScore: earnedScore,
      });
    }
  }

  missBall() {
    const { lives, missCount } = this.state;
    const newLives = lives - 1;
    if (newLives <= 0) {
      this.set({ lives: 0, missCount: missCount + 1, status: 'idle', lastResult: 'miss', resultScore: 0 });
    } else {
      this.set({ lives: newLives, missCount: missCount + 1, status: 'waiting', lastResult: 'miss', resultScore: 0 });
    }
  }

  resetGame() {
    const config = LEVEL_CONFIG[0];
    this.set({
      status: 'waiting',
      score: 0,
      level: 1,
      lives: 3,
      catchCount: 0,
      missCount: 0,
      ballSpeed: config.speed,
      spawnInterval: config.interval,
      lastResult: null,
      resultScore: 0,
    });
  }

  clearResult() {
    this.set({ lastResult: null, resultScore: 0 });
  }

  nextLevel() {
    const { level } = this.state;
    const nextLevel = Math.min(level + 1, LEVEL_CONFIG.length);
    const config = LEVEL_CONFIG[nextLevel - 1];
    this.set({
      level: nextLevel,
      ballSpeed: config.speed,
      spawnInterval: config.interval,
    });
  }
}

// Global olarak kullanabilmek için bir instance (singleton) dışa aktarıyoruz
export const gameStore = new GameStore();