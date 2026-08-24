const STORAGE_KEY = "math-tug-of-war-settings";
const WINNERS_KEY = "math-tug-of-war-winners";

const els = {
  playerOneName: document.getElementById("playerOneName"),
  playerTwoName: document.getElementById("playerTwoName"),
  difficulty: document.getElementById("difficulty"),
  operation: document.getElementById("operation"),
  theme: document.getElementById("theme"),
  startBtn: document.getElementById("startBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  resumeBtn: document.getElementById("resumeBtn"),
  resetBtn: document.getElementById("resetBtn"),
  timer: document.getElementById("timer"),
  question: document.getElementById("question"),
  announcement: document.getElementById("announcement"),
  labelOne: document.getElementById("labelOne"),
  labelTwo: document.getElementById("labelTwo"),
  formOne: document.getElementById("formOne"),
  formTwo: document.getElementById("formTwo"),
  answerOne: document.getElementById("answerOne"),
  answerTwo: document.getElementById("answerTwo"),
  rope: document.getElementById("rope"),
  score: document.getElementById("score"),
  winners: document.getElementById("winners")
};

const limits = { easy: 10, medium: 30, hard: 100 };
const timers = { easy: 12, medium: 10, hard: 8 };

const state = {
  running: false,
  paused: false,
  ropePosition: 0,
  winTarget: 5,
  timerCount: 10,
  timerId: null,
  players: ["Player 1", "Player 2"],
  points: [0, 0],
  currentAnswer: null,
  answered: false,
  winners: []
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOperation() {
  const selected = els.operation.value;
  if (selected !== "all") return selected;
  const options = ["add", "subtract", "multiply", "divide"];
  return options[randomInt(0, options.length - 1)];
}

function generateQuestion() {
  const limit = limits[els.difficulty.value];
  const operation = pickOperation();
  let a = randomInt(1, limit);
  let b = randomInt(1, limit);
  let text = "";
  let answer = 0;

  if (operation === "add") {
    text = `${a} + ${b}`;
    answer = a + b;
  } else if (operation === "subtract") {
    if (b > a) [a, b] = [b, a];
    text = `${a} - ${b}`;
    answer = a - b;
  } else if (operation === "multiply") {
    text = `${a} × ${b}`;
    answer = a * b;
  } else {
    answer = randomInt(1, Math.max(2, Math.floor(limit / 2)));
    b = randomInt(1, Math.max(2, Math.floor(limit / 2)));
    a = answer * b;
    text = `${a} ÷ ${b}`;
  }

  state.currentAnswer = answer;
  state.answered = false;
  els.question.textContent = text;
  clearAnswers();
  resetTimer();
}

function clearAnswers() {
  els.answerOne.value = "";
  els.answerTwo.value = "";
}

function moveRope(playerIndex) {
  state.ropePosition += playerIndex === 0 ? -1 : 1;
  const visualOffset = state.ropePosition * 8;
  els.rope.style.left = `calc(50% - 45px + ${visualOffset}%)`;
}

function updateScore() {
  els.score.textContent = `${state.players[0]}: ${state.points[0]} | ${state.players[1]}: ${state.points[1]}`;
}

function setAnnouncement(message) {
  els.announcement.textContent = message;
}

function saveSettings() {
  const data = {
    playerOneName: els.playerOneName.value.trim(),
    playerTwoName: els.playerTwoName.value.trim(),
    difficulty: els.difficulty.value,
    operation: els.operation.value,
    theme: els.theme.value
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.playerOneName) els.playerOneName.value = data.playerOneName;
    if (data.playerTwoName) els.playerTwoName.value = data.playerTwoName;
    if (data.difficulty) els.difficulty.value = data.difficulty;
    if (data.operation) els.operation.value = data.operation;
    if (data.theme) els.theme.value = data.theme;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function loadWinners() {
  try {
    const raw = localStorage.getItem(WINNERS_KEY);
    state.winners = raw ? JSON.parse(raw) : [];
  } catch {
    state.winners = [];
  }
  renderWinners();
}

function renderWinners() {
  els.winners.innerHTML = "";
  state.winners.slice(0, 5).forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = `${entry.name} (${entry.when})`;
    els.winners.appendChild(li);
  });
}

function saveWinner(name) {
  state.winners.unshift({ name, when: new Date().toLocaleString() });
  state.winners = state.winners.slice(0, 10);
  localStorage.setItem(WINNERS_KEY, JSON.stringify(state.winners));
  renderWinners();
}

function setTheme() {
  const isDark = els.theme.value === "dark";
  document.body.classList.toggle("dark", isDark);
}

function playTone(frequency, duration = 0.12) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  const ctx = new AudioContextClass();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = "triangle";
  gain.gain.value = 0.06;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

function resetTimer() {
  clearInterval(state.timerId);
  state.timerCount = timers[els.difficulty.value];
  els.timer.textContent = `Time: ${state.timerCount}`;
  state.timerId = setInterval(() => {
    if (state.paused || !state.running) return;
    state.timerCount -= 1;
    els.timer.textContent = `Time: ${state.timerCount}`;
    if (state.timerCount <= 0) {
      playTone(240, 0.15);
      setAnnouncement("⏱️ Time up! New question.");
      generateQuestion();
    }
  }, 1000);
}

function toggleAnswerState(disabled) {
  [els.answerOne, els.answerTwo].forEach((input) => {
    input.disabled = disabled;
  });
}

function checkAnswer(playerIndex, value) {
  if (!state.running || state.paused || state.answered) return;
  if (Number(value) !== state.currentAnswer) {
    setAnnouncement(`${state.players[playerIndex]} answer is incorrect.`);
    playTone(170, 0.1);
    return;
  }

  state.answered = true;
  state.points[playerIndex] += 1;
  moveRope(playerIndex);
  updateScore();
  setAnnouncement(`✅ ${state.players[playerIndex]} wins this round!`);
  playTone(600, 0.12);

  if (Math.abs(state.ropePosition) >= state.winTarget) {
    const winner = state.players[playerIndex];
    state.running = false;
    clearInterval(state.timerId);
    toggleAnswerState(true);
    els.pauseBtn.disabled = true;
    els.resumeBtn.disabled = true;
    setAnnouncement(`🏆 ${winner} wins the match!`);
    playTone(800, 0.2);
    saveWinner(winner);
    return;
  }

  setTimeout(() => {
    if (state.running) generateQuestion();
  }, 400);
}

function startGame() {
  state.players = [
    els.playerOneName.value.trim() || "Player 1",
    els.playerTwoName.value.trim() || "Player 2"
  ];
  els.labelOne.textContent = state.players[0];
  els.labelTwo.textContent = state.players[1];
  state.points = [0, 0];
  state.ropePosition = 0;
  state.running = true;
  state.paused = false;
  els.rope.style.left = "calc(50% - 45px)";
  els.pauseBtn.disabled = false;
  els.resumeBtn.disabled = true;
  toggleAnswerState(false);
  updateScore();
  setAnnouncement("Game started! Solve quickly.");
  saveSettings();
  setTheme();
  generateQuestion();
}

function pauseGame() {
  if (!state.running) return;
  state.paused = true;
  els.pauseBtn.disabled = true;
  els.resumeBtn.disabled = false;
  setAnnouncement("⏸️ Game paused");
}

function resumeGame() {
  if (!state.running) return;
  state.paused = false;
  els.pauseBtn.disabled = false;
  els.resumeBtn.disabled = true;
  setAnnouncement("▶️ Game resumed");
}

function resetGame() {
  clearInterval(state.timerId);
  state.running = false;
  state.paused = false;
  state.points = [0, 0];
  state.ropePosition = 0;
  els.timer.textContent = "Time: 10";
  els.question.textContent = "Press Start to begin.";
  setAnnouncement("Game reset.");
  updateScore();
  toggleAnswerState(true);
  els.pauseBtn.disabled = true;
  els.resumeBtn.disabled = true;
  els.rope.style.left = "calc(50% - 45px)";
  clearAnswers();
  saveSettings();
}

els.startBtn.addEventListener("click", startGame);
els.pauseBtn.addEventListener("click", pauseGame);
els.resumeBtn.addEventListener("click", resumeGame);
els.resetBtn.addEventListener("click", resetGame);
els.theme.addEventListener("change", () => {
  setTheme();
  saveSettings();
});
[els.playerOneName, els.playerTwoName, els.difficulty, els.operation].forEach((el) => {
  el.addEventListener("change", saveSettings);
});

els.formOne.addEventListener("submit", (event) => {
  event.preventDefault();
  checkAnswer(0, els.answerOne.value);
});

els.formTwo.addEventListener("submit", (event) => {
  event.preventDefault();
  checkAnswer(1, els.answerTwo.value);
});

loadSettings();
setTheme();
loadWinners();
resetGame();
