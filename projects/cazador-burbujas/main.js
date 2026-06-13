const videoElement = document.querySelector('.input_video');
const canvasElement = document.querySelector('.output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const scoreValueEl = document.getElementById('scoreValue');
const timeValueEl = document.getElementById('timeValue');
const livesValueEl = document.getElementById('livesValue');
const loadingOverlay = document.getElementById('loadingOverlay');

const hudEl = document.getElementById('hud');
const timeBox = document.getElementById('timeBox');
const livesBox = document.getElementById('livesBox');
const targetColorContainer = document.getElementById('targetColorContainer');
const targetColorBlob = document.getElementById('targetColorBlob');

const startMenu = document.getElementById('startMenu');
const gameOverMenu = document.getElementById('gameOverMenu');
const menuHighScoreEl = document.getElementById('menuHighScore');
const finalScoreEl = document.getElementById('finalScore');
const newRecordMsg = document.getElementById('newRecordMsg');

const btnModeClassic = document.getElementById('btnModeClassic');
const btnModeColor = document.getElementById('btnModeColor');
const btnModeMines = document.getElementById('btnModeMines');
const restartBtn = document.getElementById('restartBtn');
const backToMenuBtn = document.getElementById('backToMenuBtn');

let score = 0;
let timeLeft = 60;
let lives = 3;
let highScore = localStorage.getItem('bubbleHighScore') || 0;
let gameMode = 'classic'; // 'classic', 'color', 'mines'
let gameState = 'menu'; // 'menu', 'playing', 'gameover'
let currentSpeedMultiplier = 1;
let handLandmarksList = [];
let bubbles = [];
let particles = [];
let gameInitialized = false;
let lastTimeUpdate = 0;
let targetColor = null;

const ALL_COLORS = ['#00f3ff', '#ff003c', '#bc13fe', '#00ff66'];

menuHighScoreEl.innerText = highScore;

// Start Game
function startGame(mode) {
  gameMode = mode;
  score = 0;
  timeLeft = 60;
  lives = 3;
  currentSpeedMultiplier = 1;
  bubbles = [];
  particles = [];
  scoreValueEl.innerText = score;
  timeValueEl.innerText = timeLeft;
  
  startMenu.style.display = 'none';
  gameOverMenu.style.display = 'none';
  hudEl.style.display = 'block';
  
  // Setup HUD based on mode
  if (gameMode === 'classic') {
    timeBox.style.display = 'flex';
    livesBox.style.display = 'none';
    targetColorContainer.style.display = 'none';
  } else if (gameMode === 'color') {
    timeBox.style.display = 'none'; // Survival mode, no timer
    livesBox.style.display = 'flex';
    targetColorContainer.style.display = 'flex';
    updateLivesDisplay();
    pickNewTargetColor();
  } else if (gameMode === 'mines') {
    timeBox.style.display = 'none'; // Survival mode, no timer
    livesBox.style.display = 'none';
    targetColorContainer.style.display = 'none';
  }
  
  gameState = 'playing';
}

function updateLivesDisplay() {
  let hearts = '';
  for(let i=0; i<lives; i++) hearts += '♥';
  livesValueEl.innerText = hearts || '☠';
  if (lives <= 0) {
    endGame();
  }
}

function pickNewTargetColor() {
  targetColor = ALL_COLORS[Math.floor(Math.random() * ALL_COLORS.length)];
  targetColorBlob.style.backgroundColor = targetColor;
}

// End Game
function endGame() {
  gameState = 'gameover';
  hudEl.style.display = 'none';
  gameOverMenu.style.display = 'flex';
  finalScoreEl.innerText = score;
  
  if (gameMode === 'classic' && score > highScore) {
    highScore = score;
    localStorage.setItem('bubbleHighScore', highScore);
    menuHighScoreEl.innerText = highScore;
    newRecordMsg.style.display = 'block';
  } else {
    newRecordMsg.style.display = 'none';
  }
}

function goToMenu() {
  gameState = 'menu';
  gameOverMenu.style.display = 'none';
  startMenu.style.display = 'flex';
}

btnModeClassic.addEventListener('click', () => startGame('classic'));
btnModeColor.addEventListener('click', () => startGame('color'));
btnModeMines.addEventListener('click', () => startGame('mines'));
restartBtn.addEventListener('click', () => startGame(gameMode));
backToMenuBtn.addEventListener('click', goToMenu);

// Resize canvas to fill window
function resizeCanvas() {
  canvasElement.width = window.innerWidth;
  canvasElement.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ==========================
// GAME ENTITIES
// ==========================
class Bubble {
  constructor() {
    this.radius = Math.random() * 20 + 30; // 30 to 50
    this.x = Math.random() * (canvasElement.width - this.radius * 2) + this.radius;
    this.y = -this.radius;
    this.baseSpeed = Math.random() * 2 + 2; // 2 to 4
    this.active = true;
    
    // In Mines mode, 25% chance of being a bomb
    this.isBomb = (gameMode === 'mines' && Math.random() < 0.25);
    
    if (this.isBomb) {
      this.color = '#ff0000'; // Pure red for bomb
    } else {
      this.color = ALL_COLORS[Math.floor(Math.random() * ALL_COLORS.length)];
    }
  }

  update() {
    this.y += this.baseSpeed * currentSpeedMultiplier;
    if (this.y - this.radius > canvasElement.height) {
      this.active = false;
      // In Color mode, missing the target color bubble doesn't lose a life, only POPPING the wrong one does.
      // (This makes it fairer for touchless control)
    }
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, 2 * Math.PI);
    ctx.fillStyle = this.color;
    ctx.globalAlpha = 0.8;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    
    if (this.isBomb) {
      // Draw a dark center to indicate danger
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 0.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#000000';
      ctx.fill();
    } else {
      // Add a highlight for a 3D glass effect
      ctx.beginPath();
      ctx.arc(this.x - this.radius * 0.3, this.y - this.radius * 0.3, this.radius * 0.2, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }
}

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.radius = Math.random() * 4 + 2;
    this.color = color;
    this.speedX = (Math.random() - 0.5) * 10;
    this.speedY = (Math.random() - 0.5) * 10;
    this.life = 1.0;
    this.decay = Math.random() * 0.05 + 0.02;
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.life -= this.decay;
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, 2 * Math.PI);
    ctx.fillStyle = this.color;
    ctx.globalAlpha = this.life;
    ctx.fill();
    ctx.globalAlpha = 1.0;
  }
}

// ==========================
// GAME LOOP & LOGIC
// ==========================
function updateScore(points) {
  score += points;
  scoreValueEl.innerText = score;
  
  scoreValueEl.style.transform = 'scale(1.5)';
  setTimeout(() => {
    scoreValueEl.style.transform = 'scale(1)';
  }, 100);
}

function createExplosion(x, y, color) {
  for (let i = 0; i < 15; i++) {
    particles.push(new Particle(x, y, color));
  }
}

function checkCollisions() {
  const pointerIndices = [8, 12];
  
  for (let b = bubbles.length - 1; b >= 0; b--) {
    let bubble = bubbles[b];
    if (!bubble.active) continue;

    let hit = false;

    for (let landmarks of handLandmarksList) {
      if (hit) break;
      for (let i of pointerIndices) {
        if (!landmarks[i]) continue;
        
        let pointerX = landmarks[i].x * canvasElement.width;
        let pointerY = landmarks[i].y * canvasElement.height;
        
        let dx = pointerX - bubble.x;
        let dy = pointerY - bubble.y;
        let distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= bubble.radius) {
          hit = true;
          break;
        }
      }
    }

    if (hit) {
      createExplosion(bubble.x, bubble.y, bubble.color);
      bubble.active = false;
      
      // Mode specific logic
      if (gameMode === 'color') {
        if (bubble.color === targetColor) {
          updateScore(10);
          pickNewTargetColor(); // Pick a new color requirement
        } else {
          // Wrong color!
          lives--;
          updateLivesDisplay();
          // Visual feedback for wrong color (shake score or show red X)
        }
      } else if (gameMode === 'mines') {
        if (bubble.isBomb) {
          endGame(); // Hit a bomb!
          return;
        } else {
          updateScore(10);
        }
      } else {
        // Classic mode
        updateScore(10);
      }
    }
  }
}

let lastSpawnTime = 0;
function spawnBubbles(timestamp) {
  let spawnDelay = 1000 / currentSpeedMultiplier;
  if (timestamp - lastSpawnTime > spawnDelay) {
    bubbles.push(new Bubble());
    lastSpawnTime = timestamp;
  }
}

function drawPointers(ctx) {
  const pointerIndices = [8, 12];
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#00ffff';
  ctx.shadowBlur = 15;
  
  for (let landmarks of handLandmarksList) {
    for (let i of pointerIndices) {
      if (!landmarks[i]) continue;
      
      let px = landmarks[i].x * canvasElement.width;
      let py = landmarks[i].y * canvasElement.height;
      
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
}

function gameLoop(timestamp) {
  if (gameState === 'playing') {
    // Increase difficulty over time for survival modes, and update timer for classic
    if (timestamp - lastTimeUpdate > 1000) {
      lastTimeUpdate = timestamp;
      
      if (gameMode === 'classic') {
        timeLeft--;
        timeValueEl.innerText = timeLeft;
        currentSpeedMultiplier = 1 + ((60 - timeLeft) / 60) * 2.5;
        if (timeLeft <= 0) endGame();
      } else {
        // For survival modes (Color and Mines), increase multiplier slightly every second
        // E.g., reach max speed after 90 seconds
        currentSpeedMultiplier += (2.5 / 90);
        if (currentSpeedMultiplier > 3.5) currentSpeedMultiplier = 3.5;
      }
    }
    
    spawnBubbles(timestamp);
    checkCollisions();
  }
  
  bubbles.forEach(b => b.update());
  particles.forEach(p => p.update());
  
  bubbles = bubbles.filter(b => b.active);
  particles = particles.filter(p => p.life > 0);

  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);
  
  bubbles.forEach(b => b.draw(canvasCtx));
  particles.forEach(p => p.draw(canvasCtx));
  drawPointers(canvasCtx);
  
  requestAnimationFrame(gameLoop);
}

// ==========================
// MEDIAPIPE & CAMERA SETUP
// ==========================
function onResults(results) {
  if (!gameInitialized) {
    loadingOverlay.style.opacity = '0';
    setTimeout(() => {
      loadingOverlay.style.display = 'none';
      requestAnimationFrame(gameLoop);
    }, 500);
    gameInitialized = true;
  }

  if (results.multiHandLandmarks) {
    handLandmarksList = results.multiHandLandmarks;
  } else {
    handLandmarksList = [];
  }
}

const hands = new Hands({locateFile: (file) => {
  return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});

hands.setOptions({
  maxNumHands: 2,
  modelComplexity: 1,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

hands.onResults(onResults);

const camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({image: videoElement});
  },
  width: 1280,
  height: 720
});

camera.start();
