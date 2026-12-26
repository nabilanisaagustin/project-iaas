// Toast & Confetti Helper
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => toast.classList.remove("show"), 2400);
}

function triggerConfetti() {
  const container = document.getElementById("confetti-container");
  const colors = ["#f598c4", "#b88cff", "#7fd8be", "#ffd1a8", "#9ec5ff"];

  for (let i = 0; i < 28; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    container.appendChild(piece);
    setTimeout(() => piece.remove(), 1800);
  }
}

// 1. Salam & Jam Real-Time
function updateDateTime() {
  const now = new Date();
  const hour = now.getHours();
  let greetingText = "Selamat Malam, Nabilanisa ✨";

  if (hour >= 4 && hour < 11) greetingText = "Selamat Pagi, Nabilanisa 🌸";
  else if (hour >= 11 && hour < 15) greetingText = "Selamat Siang, Nabilanisa ☀️";
  else if (hour >= 15 && hour < 18) greetingText = "Selamat Sore, Nabilanisa 🌷";

  document.getElementById("greeting").textContent = greetingText;

  const options = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  document.getElementById("current-date").textContent = now.toLocaleDateString("id-ID", options);

  const timeString = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  document.getElementById("live-clock").textContent = timeString;
}

updateDateTime();
setInterval(updateDateTime, 1000);

// 2. Circular Focus Timer & Session Counter
let totalSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let timerInterval = null;
let completedSessions = Number(localStorage.getItem("aurafocus_sessions") || 0);

const sessionCountEl = document.getElementById("session-count");
function renderSessionCount() {
  sessionCountEl.textContent = `${completedSessions} Sesi`;
}
renderSessionCount();

document.getElementById("reset-session-btn").addEventListener("click", () => {
  completedSessions = 0;
  localStorage.setItem("aurafocus_sessions", 0);
  renderSessionCount();
  showToast("Jumlah sesi fokus direset");
});

const timerDisplay = document.getElementById("timer-display");
const timerStatus = document.getElementById("timer-status");
const modeTag = document.getElementById("mode-tag");
const ringCircle = document.getElementById("progress-ring-circle");
const radius = 94;
const circumference = 2 * Math.PI * radius;

ringCircle.style.strokeDasharray = `${circumference} ${circumference}`;
ringCircle.style.strokeDashoffset = 0;

function renderTimer() {
  const minutes = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const seconds = String(remainingSeconds % 60).padStart(2, "0");
  timerDisplay.textContent = `${minutes}:${seconds}`;

  const progressRatio = remainingSeconds / totalSeconds;
  const offset = circumference - progressRatio * circumference;
  ringCircle.style.strokeDashoffset = offset;
}

const modeLabels = {
  focus: "DEEP FOCUS",
  short: "SHORT BREAK",
  long: "LONG REST"
};

const modeButtons = document.querySelectorAll(".mode-btn");
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;

    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const mins = Number(btn.dataset.minutes);
    totalSeconds = mins * 60;
    remainingSeconds = totalSeconds;
    modeTag.textContent = modeLabels[btn.dataset.mode];
    timerStatus.textContent = "Siap memulai sesi";
    renderTimer();
  });
});

document.getElementById("start-btn").addEventListener("click", () => {
  if (timerInterval) return;
  timerStatus.textContent = "Sesi sedang berlangsung ✨";
  showToast("Timer dimulai — selamat fokus!");

  timerInterval = setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds--;
      renderTimer();
    } else {
      clearInterval(timerInterval);
      timerInterval = null;
      completedSessions++;
      localStorage.setItem("aurafocus_sessions", completedSessions);
      renderSessionCount();
      timerStatus.textContent = "Sesi selesai! Kerja bagus 🎉";
      triggerConfetti();
      showToast("Yeay! Satu sesi fokus selesai 🎉");
    }
  }, 1000);
});

document.getElementById("pause-btn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerStatus.textContent = "Timer dijeda";
});

document.getElementById("reset-btn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  remainingSeconds = totalSeconds;
  timerStatus.textContent = "Timer diatur ulang";
  renderTimer();
});

renderTimer();

// 3. Ambient Sound Generator (Web Audio API)
let audioCtx = null;
let noiseSource = null;
let noiseGain = null;

function stopAmbientSound() {
  if (noiseSource) {
    try { noiseSource.stop(); } catch (_) {}
    noiseSource.disconnect();
    noiseSource = null;
  }
}

function playAmbientSound(type) {
  stopAmbientSound();
  if (type === "off") return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const bufferSize = audioCtx.sampleRate * 2;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);

  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    // Pink/brown-ish soft noise biar lembut di telinga
    data[i] = (lastOut + 0.04 * white) / 1.04;
    lastOut = data[i];
    data[i] *= type === "rain" ? 2.4 : 1.5;
  }

  noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = buffer;
  noiseSource.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = type === "rain" ? 950 : 420;

  noiseGain = audioCtx.createGain();
  noiseGain.gain.value = 0.06;

  noiseSource.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(audioCtx.destination);
  noiseSource.start();
}

const soundButtons = document.querySelectorAll(".sound-btn");
soundButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    soundButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const soundType = btn.dataset.sound;
    playAmbientSound(soundType);
    showToast(soundType === "off" ? "Suara latar dimatikan" : `Suara latar: ${btn.textContent}`);
  });
});

// 4. Mood Selector & Dynamic Theme Switch
const moodQuotes = {
  calm: "Pelan-pelan tapi konsisten jauh lebih berarti daripada terburu-buru.",
  focused: "Satu tugas selesai dengan penuh perhatian lebih baik dari sepuluh yang setengah jalan.",
  motivated: "Energi positifmu hari ini cukup untuk menuntaskan target penting!",
  tired: "Istirahat sebentar bukan berarti mundur—isi ulang energimu lalu lanjut lagi."
};

const moodButtons = document.querySelectorAll(".mood-btn");
const moodQuoteEl = document.getElementById("mood-quote");
const moodBadgeEl = document.getElementById("current-mood-badge");

moodButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    moodButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const moodKey = btn.dataset.mood;
    document.body.setAttribute("data-theme", moodKey);
    moodBadgeEl.textContent = btn.dataset.label;
    moodQuoteEl.textContent = moodQuotes[moodKey];
    showToast(`Tema diubah ke ${btn.dataset.label}`);
  });
});

// 5. Daily Checklist + Progress Bar + Confetti
const STORAGE_KEY = "aurafocus_tasks_v3";
const defaultTasks = [
  { id: 1, text: "Menyiapkan server VPS (IaaS) di Cloud", done: true },
  { id: 2, text: "Deploy aplikasi web AuraFocus ke VPS", done: false },
  { id: 3, text: "Membuat slide presentasi (.ppt) & video demo", done: false }
];

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultTasks;

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const taskCounter = document.getElementById("task-counter");
const taskPercent = document.getElementById("task-percent");
const taskBarFill = document.getElementById("task-bar-fill");

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function renderTasks() {
  taskList.innerHTML = "";
  const completedCount = tasks.filter((t) => t.done).length;
  const totalCount = tasks.length;
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  taskCounter.textContent = `${completedCount}/${totalCount} Selesai`;
  taskPercent.textContent = `${percent}%`;
  taskBarFill.style.width = `${percent}%`;

  tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item ${task.done ? "done" : ""}`;

    li.innerHTML = `
      <label class="task-left">
        <input type="checkbox" ${task.done ? "checked" : ""} />
        <span class="task-text"></span>
      </label>
      <button class="delete-task-btn" title="Hapus tugas" type="button">✕</button>
    `;

    li.querySelector(".task-text").textContent = task.text;

    li.querySelector("input").addEventListener("change", () => {
      task.done = !task.done;
      saveTasks();
      renderTasks();
      if (task.done) {
        triggerConfetti();
        showToast("Target selesai! Keren ✨");
      }
    });

    li.querySelector(".delete-task-btn").addEventListener("click", () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      saveTasks();
      renderTasks();
    });

    taskList.appendChild(li);
  });
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = taskInput.value.trim();
  if (!value) return;

  tasks.unshift({
    id: Date.now(),
    text: value,
    done: false
  });

  taskInput.value = "";
  saveTasks();
  renderTasks();
  showToast("Target baru ditambahkan");
});

document.getElementById("clear-done-btn").addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  renderTasks();
  showToast("Tugas selesai dibersihkan");
});

renderTasks();

// 6. Quick Study Note
const NOTE_KEY = "aurafocus_quick_note_v1";
const noteTextarea = document.getElementById("quick-note");
const noteStatus = document.getElementById("note-status");

noteTextarea.value = localStorage.getItem(NOTE_KEY) || "";

function persistNote(showMsg = false) {
  localStorage.setItem(NOTE_KEY, noteTextarea.value);
  noteStatus.textContent = "Tersimpan";
  if (showMsg) showToast("Catatan cepat disimpan");
}

noteTextarea.addEventListener("input", () => {
  noteStatus.textContent = "Belum disimpan";
  clearTimeout(noteTextarea._autoSave);
  noteTextarea._autoSave = setTimeout(() => persistNote(false), 600);
});

document.getElementById("save-note-btn").addEventListener("click", () => persistNote(true));

document.getElementById("clear-note-btn").addEventListener("click", () => {
  noteTextarea.value = "";
  persistNote(false);
  showToast("Catatan dihapus");
});