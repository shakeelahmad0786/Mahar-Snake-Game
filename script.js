const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const SIZE = 20;
const CELLS = canvas.width / SIZE;

const scoreEl = document.getElementById("score");
const highEl = document.getElementById("highscore");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startBtn = document.getElementById("start");
const levelBtns = document.querySelectorAll(".level");

const levels = {
  easy:   { speed: 140, wrap: true,  obstacles: 0, speedUp: 0, min: 140 },
  medium: { speed: 110, wrap: false, obstacles: 0, speedUp: 3, min: 70 },
  hard:   { speed: 90,  wrap: false, obstacles: 8, speedUp: 4, min: 40 }
};

let level = "easy";
let snake, dir, nextDir, food, obstacles;
let score, speed, timer;
let running = false;
let paused = false;

/* ---------- High score ---------- */
function getHigh() {
  try {
    return Number(localStorage.getItem("snakeHigh_" + level)) || 0;
  } catch (e) {
    return 0;
  }
}

function saveHigh(value) {
  try {
    localStorage.setItem("snakeHigh_" + level, value);
  } catch (e) {}
}

/* ---------- Setup ---------- */
function isFree(x, y) {
  if (snake.some(s => s.x === x && s.y === y)) return false;
  if (obstacles.some(o => o.x === x && o.y === y)) return false;
  return true;
}

function randomFree() {
  let x, y;
  do {
    x = Math.floor(Math.random() * CELLS);
    y = Math.floor(Math.random() * CELLS);
  } while (!isFree(x, y));
  return { x, y };
}

function createObstacles(count) {
  obstacles = [];
  while (obstacles.length < count) {
    const x = Math.floor(Math.random() * CELLS);
    const y = Math.floor(Math.random() * CELLS);
    // saanp ke shuru wali jagah khali rakhein
    const nearStart = y >= 8 && y <= 12 && x <= 10;
    if (!nearStart && !obstacles.some(o => o.x === x && o.y === y)) {
      obstacles.push({ x, y });
    }
  }
}

function resetGame() {
  const cfg = levels[level];
  snake = [{ x: 5, y: 10 }, { x: 4, y: 10 }, { x: 3, y: 10 }];
  dir = { x: 1, y: 0 };
  nextDir = dir;
  score = 0;
  speed = cfg.speed;
  obstacles = [];
  createObstacles(cfg.obstacles);
  food = randomFree();
  scoreEl.textContent = 0;
  highEl.textContent = getHigh();
}

/* ---------- Game loop ---------- */
function step() {
  const cfg = levels[level];
  dir = nextDir;

  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  if (cfg.wrap) {
    head.x = (head.x + CELLS) % CELLS;
    head.y = (head.y + CELLS) % CELLS;
  } else if (head.x < 0 || head.y < 0 || head.x >= CELLS || head.y >= CELLS) {
    return gameOver();
  }

  const ate = head.x === food.x && head.y === food.y;
  const body = ate ? snake : snake.slice(0, -1);

  if (body.some(s => s.x === head.x && s.y === head.y)) return gameOver();
  if (obstacles.some(o => o.x === head.x && o.y === head.y)) return gameOver();

  snake.unshift(head);

  if (ate) {
    score++;
    scoreEl.textContent = score;
    speed = Math.max(cfg.min, speed - cfg.speedUp);
    food = randomFree();
  } else {
    snake.pop();
  }
}

function loop() {
  if (!running || paused) return;
  step();
  if (running) {
    draw();
    timer = setTimeout(loop, speed);
  }
}

function startGame() {
  clearTimeout(timer);
  resetGame();
  running = true;
  paused = false;
  overlay.classList.add("hidden");
  draw();
  timer = setTimeout(loop, speed);
}

function gameOver() {
  running = false;
  clearTimeout(timer);

  let msg = "Aapka score: " + score;
  if (score > getHigh()) {
    saveHigh(score);
    highEl.textContent = score;
    msg += "\nNaya High Score!";
  }

  overlayTitle.textContent = "Game Over";
  overlayText.innerText = msg;
  startBtn.textContent = "Dobara Khelein";
  overlay.classList.remove("hidden");
  draw();
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  if (paused) {
    clearTimeout(timer);
    overlayTitle.textContent = "Pause";
    overlayText.textContent = "Space dabayein dobara shuru karne ke liye";
    startBtn.style.display = "none";
    overlay.classList.remove("hidden");
  } else {
    overlay.classList.add("hidden");
    startBtn.style.display = "";
    timer = setTimeout(loop, speed);
  }
}

/* ---------- Drawing ---------- */
function draw() {
  // background
  for (let x = 0; x < CELLS; x++) {
    for (let y = 0; y < CELLS; y++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#0f172a" : "#111c33";
      ctx.fillRect(x * SIZE, y * SIZE, SIZE, SIZE);
    }
  }

  // obstacles
  ctx.fillStyle = "#64748b";
  obstacles.forEach(o => {
    ctx.fillRect(o.x * SIZE + 1, o.y * SIZE + 1, SIZE - 2, SIZE - 2);
  });

  // food
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(food.x * SIZE + SIZE / 2, food.y * SIZE + SIZE / 2, SIZE / 2 - 2, 0, Math.PI * 2);
  ctx.fill();

  // snake
  snake.forEach((part, i) => {
    ctx.fillStyle = i === 0 ? "#22c55e" : "#4ade80";
    ctx.fillRect(part.x * SIZE + 1, part.y * SIZE + 1, SIZE - 2, SIZE - 2);
  });
}

/* ---------- Controls ---------- */
const directions = {
  up:    { x: 0, y: -1 },
  down:  { x: 0, y: 1 },
  left:  { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

function setDirection(name) {
  if (!running || paused) return;
  const d = directions[name];
  // ulta (ulti taraf) mudna mana hai
  if (d.x === -dir.x && d.y === -dir.y) return;
  nextDir = d;
}

document.addEventListener("keydown", e => {
  const keys = {
    ArrowUp: "up", w: "up", W: "up",
    ArrowDown: "down", s: "down", S: "down",
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right"
  };

  if (keys[e.key]) {
    e.preventDefault();
    setDirection(keys[e.key]);
  } else if (e.key === " ") {
    e.preventDefault();
    togglePause();
  }
});

document.querySelectorAll(".ctrl").forEach(btn => {
  btn.addEventListener("click", () => setDirection(btn.dataset.dir));
});

// Mobile swipe
let touchX = 0, touchY = 0;
canvas.addEventListener("touchstart", e => {
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: true });

canvas.addEventListener("touchend", e => {
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    setDirection(dx > 0 ? "right" : "left");
  } else {
    setDirection(dy > 0 ? "down" : "up");
  }
});

/* ---------- Level selection ---------- */
levelBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    levelBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    level = btn.dataset.level;

    running = false;
    clearTimeout(timer);
    resetGame();
    draw();

    overlayTitle.textContent = "Snake Game";
    overlayText.textContent = "Start dabayein";
    startBtn.textContent = "Start";
    startBtn.style.display = "";
    overlay.classList.remove("hidden");
  });
});

startBtn.addEventListener("click", startGame);

/* ---------- Pehli dafa ---------- */
resetGame();
draw();