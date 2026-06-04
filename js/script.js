/* ═══════════════════════════════════════════
   Dashboard To-Do App  ·  script.js
═══════════════════════════════════════════ */

"use strict";

/* ─────────────────────────────────────────
   Utility helpers
───────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const storageGet = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const storageSet = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

/* ─────────────────────────────────────────
   Theme  (Light / Dark)
───────────────────────────────────────── */
const html        = document.documentElement;
const themeToggle = $("themeToggle");

const applyTheme = (theme) => {
  html.setAttribute("data-theme", theme);
  storageSet("theme", theme);
};

// Initialise from saved preference or system preference
const savedTheme = storageGet("theme", null);
if (savedTheme) {
  applyTheme(savedTheme);
} else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
  applyTheme("dark");
}

themeToggle.addEventListener("click", () => {
  applyTheme(html.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

/* ─────────────────────────────────────────
   Greeting / Clock / Date
───────────────────────────────────────── */
const greetingEl  = $("greetingText");
const clockEl     = $("clock");
const dateEl      = $("dateDisplay");
const nameInput   = $("usernameInput");
const saveNameBtn = $("saveNameBtn");

let userName = storageGet("userName", "");
if (userName) nameInput.value = userName;

const getGreeting = (hour) => {
  if (hour < 5)  return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
};

const updateGreeting = () => {
  const name = userName ? `, ${userName}` : "";
  const hour = new Date().getHours();
  greetingEl.textContent = `${getGreeting(hour)}${name}! 🌸`;
};

const updateClock = () => {
  const now  = new Date();
  const h    = String(now.getHours()).padStart(2, "0");
  const m    = String(now.getMinutes()).padStart(2, "0");
  const s    = String(now.getSeconds()).padStart(2, "0");
  clockEl.textContent = `${h}:${m}:${s}`;

  const opts = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  dateEl.textContent = now.toLocaleDateString(undefined, opts);

  updateGreeting();
};

updateClock();
setInterval(updateClock, 1000);

saveNameBtn.addEventListener("click", () => {
  userName = nameInput.value.trim();
  storageSet("userName", userName);
  updateGreeting();
  // Brief visual feedback
  saveNameBtn.textContent = "✓";
  setTimeout(() => { saveNameBtn.textContent = "Save"; }, 1200);
});

nameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveNameBtn.click();
});

/* ─────────────────────────────────────────
   Focus Timer
───────────────────────────────────────── */
const timerDisplay    = $("timerDisplay");
const ringProgress    = $("ringProgress");
const startBtn        = $("startBtn");
const pauseBtn        = $("pauseBtn");
const resetBtn        = $("resetBtn");
const timerSettingsBtn = $("timerSettingsBtn");
const timerPopover    = $("timerPopover");
const customMinutes   = $("customMinutes");
const applyTimerBtn   = $("applyTimerBtn");
const closePopoverBtn = $("closePopoverBtn");

// Ring circumference: 2π×52 ≈ 326.73
const CIRCUMFERENCE = 2 * Math.PI * 52;

let timerDuration = storageGet("timerDuration", 25) * 60; // seconds
let timeLeft      = timerDuration;
let timerInterval = null;
let isRunning     = false;

customMinutes.value = Math.round(timerDuration / 60);

// Request notification permission on init so session-end alerts can be shown (Req 2.7)
if (typeof Notification !== "undefined" && Notification.permission === "default") {
  Notification.requestPermission();
}

const formatTime = (secs) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const updateRing = () => {
  const progress = timeLeft / timerDuration;               // 1 → 0
  const offset   = CIRCUMFERENCE * (1 - progress);
  ringProgress.style.strokeDashoffset = offset;
};

const renderTimer = () => {
  timerDisplay.textContent = formatTime(timeLeft);
  updateRing();
};

renderTimer();

const stopTimer = () => {
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  startBtn.textContent = "Start";
};

startBtn.addEventListener("click", () => {
  if (isRunning) return;
  if (timeLeft <= 0) timeLeft = timerDuration; // auto-restart after end
  isRunning = true;
  startBtn.textContent = "Running…";

  timerInterval = setInterval(() => {
    timeLeft--;
    renderTimer();
    if (timeLeft <= 0) {
      stopTimer();
      timerDisplay.textContent = "00:00";
      // Gentle notification
      if (Notification && Notification.permission === "granted") {
        new Notification("Focus session complete! 🌸 Take a break.");
      }
    }
  }, 1000);
});

pauseBtn.addEventListener("click", () => {
  if (!isRunning) return;
  stopTimer();
});

resetBtn.addEventListener("click", () => {
  stopTimer();
  timeLeft = timerDuration;
  renderTimer();
});

// Timer settings popover
timerSettingsBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  timerPopover.hidden = !timerPopover.hidden;
  if (!timerPopover.hidden) {
    customMinutes.value = Math.round(timerDuration / 60);
    customMinutes.focus();
  }
});

applyTimerBtn.addEventListener("click", () => {
  const mins = parseInt(customMinutes.value, 10);
  if (!isNaN(mins) && mins >= 1 && mins <= 120) {
    stopTimer();
    timerDuration = mins * 60;
    timeLeft      = timerDuration;
    storageSet("timerDuration", mins);
    renderTimer();
    timerPopover.hidden = true;
  }
});

closePopoverBtn.addEventListener("click", () => {
  timerPopover.hidden = true;
});

// Close popover when clicking outside
document.addEventListener("click", (e) => {
  if (!timerPopover.hidden &&
      !timerPopover.contains(e.target) &&
      e.target !== timerSettingsBtn) {
    timerPopover.hidden = true;
  }
});

customMinutes.addEventListener("keydown", (e) => {
  if (e.key === "Enter") applyTimerBtn.click();
  if (e.key === "Escape") closePopoverBtn.click();
});

/* ─────────────────────────────────────────
   Tasks
───────────────────────────────────────── */
const taskInput  = $("taskInput");
const addTaskBtn = $("addTaskBtn");
const taskList   = $("taskList");
const taskCount  = $("taskCount");

let tasks = storageGet("tasks", []); // [{id, text, done}]

const saveTasks = () => storageSet("tasks", tasks);

const countRemaining = () => tasks.filter(t => !t.done).length;

const updateBadge = () => {
  const n = countRemaining();
  taskCount.textContent = n === 0 ? "all done ✓" : `${n} left`;
};

const renderTasks = () => {
  taskList.innerHTML = "";
  const active = tasks.filter(t => !t.done);

  if (active.length === 0) {
    taskList.innerHTML = `<li class="empty-state">No tasks yet — add one above 🌸</li>`;
    updateBadge();
    return;
  }

  active.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item";
    li.dataset.id = task.id;

    li.innerHTML = `
      <input type="checkbox" aria-label="Mark task done" />
      <span class="task-text">${escapeHtml(task.text)}</span>
      <div class="task-actions">
        <button class="task-btn edit"   aria-label="Edit task">✏️</button>
        <button class="task-btn delete" aria-label="Delete task">🗑️</button>
      </div>
    `;

    const cb = li.querySelector('input[type="checkbox"]');
    cb.checked = false;
    cb.addEventListener("change", () => {
      const t = tasks.find(x => x.id === task.id);
      if (t) { t.done = true; saveTasks(); renderTasks(); }
    });

    li.querySelector(".edit").addEventListener("click", () => startEdit(li, task));
    li.querySelector(".delete").addEventListener("click", () => {
      tasks = tasks.filter(x => x.id !== task.id);
      saveTasks();
      renderTasks();
    });

    taskList.appendChild(li);
  });

  updateBadge();
};

const startEdit = (li, task) => {
  const span  = li.querySelector(".task-text");
  const input = document.createElement("input");
  input.type  = "text";
  input.value = task.text;
  input.className = "task-edit-input";
  input.maxLength = 200;

  li.replaceChild(input, span);
  input.focus();
  input.select();

  const commit = () => {
    const val = input.value.trim();
    if (val) {
      task.text = val;
      saveTasks();
    }
    renderTasks();
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter")  commit();
    if (e.key === "Escape") renderTasks();
  });
  input.addEventListener("blur", commit);
};

const addTask = () => {
  const text = taskInput.value.trim();
  if (!text) return;
  tasks.push({ id: Date.now(), text, done: false });
  saveTasks();
  renderTasks();
  taskInput.value = "";
  taskInput.focus();
};

addTaskBtn.addEventListener("click", addTask);
taskInput.addEventListener("keydown", (e) => { if (e.key === "Enter") addTask(); });

renderTasks();

/* ─────────────────────────────────────────
   Quick Links
───────────────────────────────────────── */
const linkNameInput  = $("linkName");
const linkURLInput   = $("linkURL");
const addLinkBtn     = $("addLinkBtn");
const linksContainer = $("linksContainer");

let links = storageGet("links", []); // [{id, name, url}]

const saveLinks = () => storageSet("links", links);

const renderLinks = () => {
  linksContainer.innerHTML = "";

  if (links.length === 0) {
    linksContainer.innerHTML = `<p class="empty-state">No links yet — add one above 🔗</p>`;
    return;
  }

  links.forEach((link) => {
    const wrapper = document.createElement("span");
    wrapper.style.display = "inline-flex";
    wrapper.style.alignItems = "center";

    const a = document.createElement("a");
    a.className  = "link-chip";
    a.href       = link.url;
    a.target     = "_blank";
    a.rel        = "noopener noreferrer";
    a.textContent = link.name;

    const delBtn = document.createElement("button");
    delBtn.className = "link-chip-del";
    delBtn.title     = "Remove link";
    delBtn.setAttribute("aria-label", `Remove ${link.name}`);
    delBtn.textContent = "✕";

    delBtn.addEventListener("click", (e) => {
      e.preventDefault();
      links = links.filter(l => l.id !== link.id);
      saveLinks();
      renderLinks();
    });

    a.appendChild(delBtn);
    wrapper.appendChild(a);
    linksContainer.appendChild(wrapper);
  });
};

const addLink = () => {
  const name = linkNameInput.value.trim();
  let   url  = linkURLInput.value.trim();

  if (!name || !url) return;

  // Auto-prefix protocol if missing
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;

  links.push({ id: Date.now(), name, url });
  saveLinks();
  renderLinks();
  linkNameInput.value = "";
  linkURLInput.value  = "";
  linkNameInput.focus();
};

addLinkBtn.addEventListener("click", addLink);
[linkNameInput, linkURLInput].forEach(inp => {
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") addLink(); });
});

renderLinks();

/* ─────────────────────────────────────────
   Escape helper (XSS prevention)
───────────────────────────────────────── */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/* ─────────────────────────────────────────
   Test exports (Node / CommonJS only)
   Does not affect runtime browser behaviour.
───────────────────────────────────────── */
if (typeof module !== "undefined") {
  module.exports = {
    // Pure utility functions
    escapeHtml,
    getGreeting,
    formatTime,
    // Storage helpers
    storageGet,
    storageSet,
    // Task helpers
    countRemaining,
    renderTasks,
    // Module-level functions
    applyTheme,
    addTask,
    addLink,
    stopTimer,
    // In-memory state arrays (exported by reference so tests can mutate them)
    get tasks() { return tasks; },
    set tasks(v) { tasks = v; },
    get links() { return links; },
    set links(v) { links = v; },
    // Timer state variables
    get timerDuration() { return timerDuration; },
    set timerDuration(v) { timerDuration = v; },
    get timeLeft() { return timeLeft; },
    set timeLeft(v) { timeLeft = v; },
    get isRunning() { return isRunning; },
    set isRunning(v) { isRunning = v; },
  };
}
