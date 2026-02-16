const SHIFT_DURATION = 90;
const ANOMALY_LIMIT_MS = 7000;
const ANOMALY_SPAWN_BASE_MS = 2200;

const panels = [...document.querySelectorAll('.panel')];
const startBtn = document.getElementById('start-btn');
const scoreEl = document.getElementById('score');
const timeLeftEl = document.getElementById('time-left');
const oldestEl = document.getElementById('oldest-anomaly');
const statusEl = document.getElementById('status');

let score = 0;
let timeLeft = SHIFT_DURATION;
let playing = false;
let timerTick;
let spawnTick;
let loopTick;
const activeAnomalies = new Map();

function setPanelTitle(panel, title) {
  panel.querySelector('h3').textContent = title;
}

function spawnAnomaly() {
  const available = panels.filter((p) => !activeAnomalies.has(p));
  if (!available.length) {
    return;
  }

  const panel = available[Math.floor(Math.random() * available.length)];
  panel.classList.add('anomaly');
  panel.classList.remove('critical');
  setPanelTitle(panel, panel.dataset.anomalyTitle);
  activeAnomalies.set(panel, Date.now());
}

function clearAnomaly(panel, fromPlayer = false) {
  panel.classList.remove('anomaly', 'critical');
  setPanelTitle(panel, panel.dataset.normalTitle);
  activeAnomalies.delete(panel);

  if (fromPlayer) {
    score += 10;
    scoreEl.textContent = String(score);
    statusEl.textContent = 'Anomaly patched. Keep scanning the site.';
  }
}

function endGame(message) {
  playing = false;
  clearInterval(timerTick);
  clearInterval(spawnTick);
  clearInterval(loopTick);
  startBtn.disabled = false;

  for (const panel of [...activeAnomalies.keys()]) {
    clearAnomaly(panel, false);
  }

  statusEl.textContent = `${message} Final score: ${score}. Press Start Shift to try again.`;
}

function gameLoop() {
  const now = Date.now();
  let oldestMs = 0;

  for (const [panel, started] of activeAnomalies.entries()) {
    const age = now - started;
    oldestMs = Math.max(oldestMs, age);

    if (age > ANOMALY_LIMIT_MS * 0.65) {
      panel.classList.add('critical');
    }

    if (age >= ANOMALY_LIMIT_MS) {
      endGame('A live anomaly remained too long. Shift failed.');
      return;
    }
  }

  oldestEl.textContent = `${(oldestMs / 1000).toFixed(1)}s`;
}

function startGame() {
  score = 0;
  timeLeft = SHIFT_DURATION;
  playing = true;
  scoreEl.textContent = '0';
  timeLeftEl.textContent = String(timeLeft);
  oldestEl.textContent = '0.0s';
  statusEl.textContent = 'Shift active. Click any anomalous panel immediately.';
  startBtn.disabled = true;

  for (const panel of [...activeAnomalies.keys()]) {
    clearAnomaly(panel, false);
  }

  spawnAnomaly();

  timerTick = setInterval(() => {
    if (!playing) {
      return;
    }

    timeLeft -= 1;
    timeLeftEl.textContent = String(Math.max(timeLeft, 0));

    if (timeLeft <= 0) {
      endGame('Shift complete! Great monitoring.');
    }
  }, 1000);

  spawnTick = setInterval(() => {
    if (!playing) {
      return;
    }

    spawnAnomaly();
  }, ANOMALY_SPAWN_BASE_MS);

  loopTick = setInterval(() => {
    if (playing) {
      gameLoop();
    }
  }, 100);
}

panels.forEach((panel) => {
  panel.addEventListener('click', () => {
    if (!playing || !activeAnomalies.has(panel)) {
      return;
    }

    clearAnomaly(panel, true);
  });
});

startBtn.addEventListener('click', () => {
  if (!playing) {
    startGame();
  }
});
