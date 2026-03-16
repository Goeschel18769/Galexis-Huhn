// ============================================
// Konfiguration – hier kannst du Werte anpassen
// ============================================

const CONFIG = {
  GAME_DURATION_SECONDS: 90,
  INITIAL_AMMO: 30,
  AMMO_REGEN_INTERVAL_SECONDS: 4,
  AMMO_REGEN_AMOUNT: 1,
  MAX_AMMO: 45,
  MAX_CHICKENS: 10,
  CHICKEN_SPAWN_INTERVAL_SECONDS: 2,
  CHICKEN_BASE_SPEED: 100, // Pixel pro Sekunde (langsam für ruhige Bewegung)
  CHICKEN_SPEED_VARIATION: 40,
  HITBOX_PADDING: 16, // zusätzliche Pixel um das Huhn herum
  CROSSHAIR_EASING: 0.25, // 0–1: je kleiner, desto „ruhiger“ folgt das Fadenkreuz
  ASSETS: {
    BACKGROUND: "assets/backgrounds/background-placeholder.svg",
    CROSSHAIR: "assets/crosshair/crosshair.svg",
    CHICKEN_LARGE: "assets/chickens/chicken-large.svg",
    CHICKEN_MEDIUM: "assets/chickens/chicken-medium.svg",
    CHICKEN_SMALL: "assets/chickens/chicken-small.svg",
    // Audio-Dateien – hier kannst du eigene Dateien eintragen
    SOUND_BACKGROUND: "assets/audio/background.mp3",
    SOUND_SHOT: "assets/audio/shot.wav",
    SOUND_HIT: "assets/audio/hit.wav",
    SOUND_EMPTY: "assets/audio/empty.wav",
  },
  CHICKEN_TYPES: [
    {
      name: "large",
      width: 120,
      height: 90,
      points: 10,
    },
    {
      name: "medium",
      width: 80,
      height: 60,
      points: 25,
    },
    {
      name: "small",
      width: 56,
      height: 42,
      points: 50,
    },
  ],
};

const DIFFICULTIES = {
  easy: {
    label: "Leicht",
    scoreMultiplier: 1,
    GAME_DURATION_SECONDS: 90,
    INITIAL_AMMO: 50,
    AMMO_REGEN_INTERVAL_SECONDS: 3.5,
    MAX_AMMO: 70,
    MAX_CHICKENS: 4,
    CHICKEN_SPAWN_INTERVAL_SECONDS: 3,
    CHICKEN_BASE_SPEED: 60,
  },
  medium: {
    label: "Mittel",
    scoreMultiplier: 1.5,
    GAME_DURATION_SECONDS: 90,
    INITIAL_AMMO: 40,
    AMMO_REGEN_INTERVAL_SECONDS: 4,
    MAX_AMMO: 60,
    MAX_CHICKENS: 6,
    CHICKEN_SPAWN_INTERVAL_SECONDS: 2.5,
    CHICKEN_BASE_SPEED: 80,
  },
  hard: {
    label: "Schwierig",
    scoreMultiplier: 2,
    GAME_DURATION_SECONDS: 75,
    INITIAL_AMMO: 35,
    AMMO_REGEN_INTERVAL_SECONDS: 5,
    MAX_AMMO: 55,
    MAX_CHICKENS: 8,
    CHICKEN_SPAWN_INTERVAL_SECONDS: 2,
    CHICKEN_BASE_SPEED: 110,
  },
  impossible: {
    label: "Unmöglich",
    scoreMultiplier: 3,
    GAME_DURATION_SECONDS: 60,
    INITIAL_AMMO: 30,
    AMMO_REGEN_INTERVAL_SECONDS: 6,
    MAX_AMMO: 45,
    MAX_CHICKENS: 10,
    CHICKEN_SPAWN_INTERVAL_SECONDS: 1.6,
    CHICKEN_BASE_SPEED: 140,
  },
};

// =====================
// Globale Spielzustände
// =====================

const GameState = {
  MENU: "menu",
  RUNNING: "running",
  PAUSED: "paused",
  GAME_OVER: "gameOver",
};

let canvas;
let ctx;

let lastTimestamp = 0;
let gameState = GameState.MENU;

let score = 0;
let highScore = 0;
let remainingTime = CONFIG.GAME_DURATION_SECONDS;
let ammo = CONFIG.INITIAL_AMMO;
let currentDifficultyKey = "easy";


let ammoRegenAccumulator = 0;
let chickenSpawnAccumulator = 0;

let chickens = [];

// Fadenkreuz-Position (easing)
let mouseX = 0;
let mouseY = 0;
let crosshairX = 0;
let crosshairY = 0;

// UI-Elemente
let scoreValueEl;
let timeValueEl;
let ammoValueEl;
let highScoreValueEl;
let pauseButton;
let restartButton;
let overlayMessageEl;
let difficultyPanelEl;
let difficultyButtons;

// Bilder
const images = {
  background: new Image(),
  crosshair: new Image(),
  chickens: {
    large: new Image(),
    medium: new Image(),
    small: new Image(),
  },
};

// Audio
let backgroundAudio = null;
let shotAudio = null;
let hitAudio = null;
let emptyAudio = null;

// ============================
// Initialisierung & Event-Setup
// ============================

window.addEventListener("DOMContentLoaded", () => {
  canvas = document.getElementById("gameCanvas");
  ctx = canvas.getContext("2d");

  scoreValueEl = document.getElementById("scoreValue");
  timeValueEl = document.getElementById("timeValue");
  ammoValueEl = document.getElementById("ammoValue");
  highScoreValueEl = document.getElementById("highScoreValue");
  pauseButton = document.getElementById("pauseButton");
  restartButton = document.getElementById("restartButton");
  overlayMessageEl = document.getElementById("overlayMessage");
  difficultyPanelEl = document.getElementById("difficultyPanel");
  difficultyButtons = Array.from(
    document.querySelectorAll(".difficulty-button")
  );

  // Bilder laden
  images.background.src = CONFIG.ASSETS.BACKGROUND;
  images.crosshair.src = CONFIG.ASSETS.CROSSHAIR;
  images.chickens.large.src = CONFIG.ASSETS.CHiCKEN_LARGE || CONFIG.ASSETS.CHICKEN_LARGE;
  images.chickens.medium.src =
    CONFIG.ASSETS.CHiCKEN_MEDIUM || CONFIG.ASSETS.CHICKEN_MEDIUM;
  images.chickens.small.src = CONFIG.ASSETS.CHiCKEN_SMALL || CONFIG.ASSETS.CHICKEN_SMALL;

  // Audio laden (falls Dateien existieren)
  if (CONFIG.ASSETS.SOUND_BACKGROUND) {
    backgroundAudio = new Audio(CONFIG.ASSETS.SOUND_BACKGROUND);
    backgroundAudio.loop = true;
    backgroundAudio.volume = 0.3;
  }
  if (CONFIG.ASSETS.SOUND_SHOT) {
    shotAudio = new Audio(CONFIG.ASSETS.SOUND_SHOT);
    shotAudio.volume = 0.6;
  }
  if (CONFIG.ASSETS.SOUND_HIT) {
    hitAudio = new Audio(CONFIG.ASSETS.SOUND_HIT);
    hitAudio.volume = 0.7;
  }
  if (CONFIG.ASSETS.SOUND_EMPTY) {
    emptyAudio = new Audio(CONFIG.ASSETS.SOUND_EMPTY);
    emptyAudio.volume = 0.5;
  }

  // Startwerte setzen
  updateHud();
  showOverlay(
    "Willkommen zum Moorhuhn-Training!\n\n" +
      "1. Wähle eine Schwierigkeit.\n" +
      "2. Klicke ins Spielfeld, um zu beginnen."
  );
  showDifficultyPanel(true);

  // Event-Listener
  canvas.addEventListener("mousemove", handleMouseMove);
  canvas.addEventListener("mouseleave", handleMouseLeave);
  canvas.addEventListener("click", handleClick);

  pauseButton.addEventListener("click", () => {
    if (gameState === GameState.RUNNING) {
      pauseGame();
    }
  });

  restartButton.addEventListener("click", () => {
    returnToMenu();
  });

  difficultyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.difficulty;
      if (!DIFFICULTIES[key]) return;
      currentDifficultyKey = key;
      startNewGame();
    });
  });

  // Game Loop starten
  lastTimestamp = performance.now();
  requestAnimationFrame(gameLoop);
});

// ==========
// Game Loop
// ==========

function gameLoop(timestamp) {
  const deltaMs = timestamp - lastTimestamp;
  lastTimestamp = timestamp;
  const deltaSeconds = deltaMs / 1000;

  update(deltaSeconds);
  render();

  requestAnimationFrame(gameLoop);
}

// =======
// Update
// =======

function update(deltaSeconds) {
  // Fadenkreuz-Bewegung (Easing)
  const ease = CONFIG.CROSSHAIR_EASING;
  crosshairX += (mouseX - crosshairX) * ease;
  crosshairY += (mouseY - crosshairY) * ease;

  if (gameState !== GameState.RUNNING) {
    return;
  }

  // Zeit
  remainingTime -= deltaSeconds;
  if (remainingTime <= 0) {
    remainingTime = 0;
    endGame();
  }

  // Munition regenerieren
  ammoRegenAccumulator += deltaSeconds;
  if (
    ammoRegenAccumulator >= CONFIG.AMMO_REGEN_INTERVAL_SECONDS &&
    ammo < CONFIG.MAX_AMMO
  ) {
    const times = Math.floor(
      ammoRegenAccumulator / CONFIG.AMMO_REGEN_INTERVAL_SECONDS
    );
    ammoRegenAccumulator -=
      times * CONFIG.AMMO_REGEN_INTERVAL_SECONDS;
    ammo = Math.min(
      CONFIG.MAX_AMMO,
      ammo + times * CONFIG.AMMO_REGEN_AMOUNT
    );
  }

  // Hühner-Spawning
  chickenSpawnAccumulator += deltaSeconds;
  if (
    chickenSpawnAccumulator >= CONFIG.CHICKEN_SPAWN_INTERVAL_SECONDS &&
    chickens.length < CONFIG.MAX_CHICKENS
  ) {
    chickenSpawnAccumulator = 0;
    spawnChicken();
  }

  // Hühner bewegen
  for (const chicken of chickens) {
    chicken.x += chicken.vx * deltaSeconds;
    chicken.y += chicken.vy * deltaSeconds;
  }

  // Hühner entfernen, die ausserhalb sind
  const w = canvas.width;
  const h = canvas.height;
  chickens = chickens.filter((ch) => {
    return (
      ch.x + ch.width > -50 &&
      ch.x < w + 50 &&
      ch.y + ch.height > -50 &&
      ch.y < h + 50
    );
  });

  updateHud();
}

// =======
// Render
// =======

function render() {
  const w = canvas.width;
  const h = canvas.height;

  // Hintergrund
  if (images.background.complete && images.background.naturalWidth > 0) {
    ctx.drawImage(images.background, 0, 0, w, h);
  } else {
    // Fallback-Hintergrund
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#557faa");
    grd.addColorStop(1, "#2c4965");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  }

  // Hühner
  for (const chicken of chickens) {
    const img = images.chickens[chicken.size];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, chicken.x, chicken.y, chicken.width, chicken.height);
    } else {
      // Fallback-Rechteck
      ctx.fillStyle = "#ffeb3b";
      ctx.fillRect(chicken.x, chicken.y, chicken.width, chicken.height);
      ctx.fillStyle = "#000";
      ctx.font = "bold 18px system-ui";
      ctx.fillText("Huhn", chicken.x + 10, chicken.y + chicken.height / 2);
    }
  }

  // Fadenkreuz
  if (
    images.crosshair.complete &&
    images.crosshair.naturalWidth > 0
  ) {
    const size = 56;
    ctx.drawImage(
      images.crosshair,
      crosshairX - size / 2,
      crosshairY - size / 2,
      size,
      size
    );
  } else {
    // Fallback-Fadenkreuz
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(crosshairX, crosshairY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(crosshairX - 26, crosshairY);
    ctx.lineTo(crosshairX + 26, crosshairY);
    ctx.moveTo(crosshairX, crosshairY - 26);
    ctx.lineTo(crosshairX, crosshairY + 26);
    ctx.stroke();
  }
}

// ===============
// Hühner-Logik
// ===============

function spawnChicken() {
  const w = canvas.width;
  const h = canvas.height;

  const type =
    CONFIG.CHICKEN_TYPES[
      Math.floor(Math.random() * CONFIG.CHICKEN_TYPES.length)
    ];

  const fromLeft = Math.random() < 0.5;
  const startX = fromLeft ? -type.width - 20 : w + 20;

  const minY = h * 0.1;
  const maxY = h * 0.7;
  const startY = minY + Math.random() * (maxY - minY);

  const baseSpeed =
    CONFIG.CHICKEN_BASE_SPEED +
    (Math.random() * 2 - 1) * CONFIG.CHICKEN_SPEED_VARIATION;
  const vx = fromLeft ? baseSpeed : -baseSpeed;

  // leichte vertikale Schwankung
  const vy = (Math.random() * 2 - 1) * (baseSpeed * 0.2);

  chickens.push({
    x: startX,
    y: startY,
    width: type.width,
    height: type.height,
    size: type.name,
    points: type.points,
    vx,
    vy,
  });
}

function handleHit(x, y) {
  if (ammo <= 0) {
    if (emptyAudio) {
      emptyAudio.currentTime = 0;
      emptyAudio.play().catch(() => {});
    }
    return;
  }

  ammo = Math.max(0, ammo - 1);
  if (shotAudio) {
    shotAudio.currentTime = 0;
    shotAudio.play().catch(() => {});
  }

  const padding = CONFIG.HITBOX_PADDING;

  // Von oben nach unten – falls mehrere Hühner übereinander liegen, triff das „oberste“
  for (let i = chickens.length - 1; i >= 0; i--) {
    const ch = chickens[i];
    const left = ch.x - padding;
    const right = ch.x + ch.width + padding;
    const top = ch.y - padding;
    const bottom = ch.y + ch.height + padding;

    if (x >= left && x <= right && y >= top && y <= bottom) {
      const diff = DIFFICULTIES[currentDifficultyKey] || DIFFICULTIES.easy;
      score += Math.round(ch.points * diff.scoreMultiplier);
      if (hitAudio) {
        hitAudio.currentTime = 0;
        hitAudio.play().catch(() => {});
      }
      chickens.splice(i, 1);
      break;
    }
  }

  updateHud();
}

// =================
// Input-Handling
// =================

function handleMouseMove(event) {
  const rect = canvas.getBoundingClientRect();
  mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
}

function handleMouseLeave() {
  // Fadenkreuz bleibt einfach an letzter Position stehen
}

function handleClick(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  // Im Menü- oder Game-Over-Zustand startet ein Klick direkt ein neues Spiel
  if (gameState === GameState.MENU || gameState === GameState.GAME_OVER) {
    startNewGame();
    return;
  }

  if (gameState === GameState.PAUSED) {
    resumeGame();
    return;
  }
  if (gameState !== GameState.RUNNING) return;

  handleHit(x, y);
}

// ===================
// HUD & Game-State
// ===================

function updateHud() {
  scoreValueEl.textContent = String(score);
  timeValueEl.textContent = String(Math.ceil(remainingTime));
  ammoValueEl.textContent = String(ammo);
  if (highScoreValueEl) {
    highScoreValueEl.textContent = String(highScore);
  }
}

function showOverlay(text) {
  overlayMessageEl.textContent = text;
  overlayMessageEl.classList.remove("hidden");
}

function hideOverlay() {
  overlayMessageEl.classList.add("hidden");
}

function showDifficultyPanel(show) {
  if (!difficultyPanelEl) return;
  if (show) {
    difficultyPanelEl.classList.remove("hidden");
  } else {
    difficultyPanelEl.classList.add("hidden");
  }
}

function returnToMenu() {
  gameState = GameState.MENU;
  chickens = [];
  ammoRegenAccumulator = 0;
  chickenSpawnAccumulator = 0;

  // UI: Startscreen anzeigen
  pauseButton.disabled = true;
  restartButton.disabled = true;
  showDifficultyPanel(true);
  updateHud();
  showOverlay(
    "Willkommen zum Moorhuhn-Training!\n\n" +
      "1. Wähle eine Schwierigkeit.\n" +
      "2. Klicke ins Spielfeld, um zu beginnen."
  );

  if (backgroundAudio) {
    backgroundAudio.pause();
  }
}

function startNewGame() {
  const diff = DIFFICULTIES[currentDifficultyKey] || DIFFICULTIES.easy;

  // Schwierigkeitsabhängige Werte in die Config übernehmen
  CONFIG.GAME_DURATION_SECONDS = diff.GAME_DURATION_SECONDS;
  CONFIG.INITIAL_AMMO = diff.INITIAL_AMMO;
  CONFIG.AMMO_REGEN_INTERVAL_SECONDS = diff.AMMO_REGEN_INTERVAL_SECONDS;
  CONFIG.MAX_AMMO = diff.MAX_AMMO;
  CONFIG.MAX_CHICKENS = diff.MAX_CHICKENS;
  CONFIG.CHICKEN_SPAWN_INTERVAL_SECONDS = diff.CHICKEN_SPAWN_INTERVAL_SECONDS;
  CONFIG.CHICKEN_BASE_SPEED = diff.CHICKEN_BASE_SPEED;

  gameState = GameState.RUNNING;
  score = 0;
  remainingTime = CONFIG.GAME_DURATION_SECONDS;
  ammo = CONFIG.INITIAL_AMMO;
  ammoRegenAccumulator = 0;
  chickenSpawnAccumulator = 0;
  chickens = [];

  pauseButton.disabled = false;
  restartButton.disabled = false;

  hideOverlay();
  showDifficultyPanel(false);
  updateHud();

  // Hintergrundmusik starten
  if (backgroundAudio) {
    backgroundAudio.currentTime = 0;
    backgroundAudio.play().catch(() => {});
  }
}

function pauseGame() {
  if (gameState !== GameState.RUNNING) return;
  gameState = GameState.PAUSED;
  showOverlay("Pause\nKlicken Sie ins Spielfeld, um fortzufahren.");
  pauseButton.disabled = true;

  if (backgroundAudio) {
    backgroundAudio.pause();
  }
}

function resumeGame() {
  if (gameState !== GameState.PAUSED) return;
  gameState = GameState.RUNNING;
  hideOverlay();
  pauseButton.disabled = false;

  if (backgroundAudio) {
    backgroundAudio.play().catch(() => {});
  }
}

function endGame() {
  gameState = GameState.GAME_OVER;
  pauseButton.disabled = true;
  restartButton.disabled = false;

  if (score > highScore) {
    highScore = score;
  }
  updateHud();

  const diff = DIFFICULTIES[currentDifficultyKey] || DIFFICULTIES.easy;
  const summary = `Runde beendet (${diff.label}).\n\nPunkte: ${score}\nBester Wert (Session): ${highScore}\n\nWähle eine Schwierigkeit oder klicke „Neu starten“, um es erneut zu versuchen.`;
  showOverlay(summary);
  showDifficultyPanel(true);

  if (backgroundAudio) {
    backgroundAudio.pause();
  }
}

