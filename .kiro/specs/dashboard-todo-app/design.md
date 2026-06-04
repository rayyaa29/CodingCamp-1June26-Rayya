# Design Document — Dashboard To-Do App

## Overview

The Dashboard To-Do App is a single-page application (SPA) delivered as three static files: `index.html`, `css/style.css`, and `js/script.js`. It has no build step, no bundler, no framework, and no third-party runtime dependencies. The browser loads the page once; all subsequent interaction is handled by vanilla DOM manipulation in a single script.

The app presents four interactive widgets — Greeting/Clock, Focus Timer, Task List, and Quick Links — inside a CSS Grid layout. All user data is persisted to `localStorage`. The visual theme (light/dark) is driven entirely by a `data-theme` attribute on the `<html>` element and CSS custom properties.

### Design Goals

- Zero-dependency: no npm, no bundler, no CDN libraries.
- Instant load: a single HTML file, one stylesheet, one script — no network waterfalls.
- Resilient persistence: `localStorage` reads/writes are wrapped in try/catch so storage errors never break the UI.
- XSS-safe: all user-supplied text is passed through `escapeHtml()` before touching `innerHTML`.
- Accessible: ARIA labels on interactive controls, `aria-live` on the timer display.

---

## Architecture

The app follows a **flat module pattern** — there are no ES modules, no classes, and no module bundler. `script.js` is divided into clearly commented sections that behave like logical modules:

```
index.html
├── Loads css/style.css  (all visual styling)
└── Loads js/script.js   (all application logic)
    ├── Utility helpers
    ├── Theme
    ├── Greeting / Clock / Date
    ├── Focus Timer
    ├── Tasks
    └── Quick Links
```

Execution is **top-to-bottom**: each section reads from the DOM (elements must already exist in `index.html`), initialises its own state from `localStorage`, attaches event listeners, and performs an initial render. Sections interact only through shared `localStorage` — there is no inter-module pub/sub, no shared state object, and no global event bus.

### Data Flow Summary

```
localStorage  ──read──▶  in-memory state  ──render──▶  DOM
                                │
              user event ───────┘ (mutates state, saves to localStorage, re-renders)
```

Every user interaction follows the same three-step cycle:

1. **Mutate** in-memory array or scalar variable.
2. **Persist** the new value via `storageSet()`.
3. **Re-render** the affected section of the DOM.

---

## Components and Interfaces

### 1. Utility Helpers

| Symbol | Signature | Purpose |
|--------|-----------|---------|
| `$` | `(id: string) => HTMLElement` | Shorthand for `document.getElementById` |
| `storageGet` | `(key, fallback) => any` | JSON-parse from `localStorage` with try/catch; returns `fallback` on any error |
| `storageSet` | `(key, value) => void` | JSON-stringify to `localStorage` with try/catch; silently swallows errors |
| `escapeHtml` | `(str: string) => string` | Escapes `& < > " '` to HTML entities; used before all `innerHTML` writes |

### 2. Theme Module

| Symbol | Type | Purpose |
|--------|------|---------|
| `applyTheme(theme)` | `(string) => void` | Sets `data-theme` attribute on `<html>` and persists to `localStorage["theme"]` |
| `themeToggle` | `HTMLButtonElement` | Click handler reads current theme, toggles, calls `applyTheme` |

Initialisation order:
1. Read `localStorage["theme"]`.
2. If absent, check `window.matchMedia("(prefers-color-scheme: dark)")`.
3. Call `applyTheme` with the resolved value.

CSS reacts to the attribute; no JS applies individual style properties directly.

### 3. Greeting / Clock Module

| Symbol | Type | Purpose |
|--------|------|---------|
| `userName` | `string` | In-memory copy of the saved name (initialised from `localStorage["userName"]`) |
| `getGreeting(hour)` | `(number) => string` | Pure function returning greeting prefix based on hour range |
| `updateGreeting()` | `() => void` | Writes `greetingEl.textContent` from `getGreeting` + `userName` |
| `updateClock()` | `() => void` | Updates `clockEl` and `dateEl`, then calls `updateGreeting()` |
| Clock interval | `setInterval(updateClock, 1000)` | Ticks every second |

`getGreeting` hour ranges:

| Range | Greeting |
|-------|----------|
| 0–4 | "Good night" |
| 5–11 | "Good morning" |
| 12–16 | "Good afternoon" |
| 17–20 | "Good evening" |
| 21–23 | "Good night" |

### 4. Focus Timer Module

| Symbol | Type | Purpose |
|--------|------|---------|
| `CIRCUMFERENCE` | `number` | `2π × 52 ≈ 326.73` — total stroke length of the SVG circle |
| `timerDuration` | `number` | Total session length in seconds (from `localStorage["timerDuration"]`, default 25 × 60) |
| `timeLeft` | `number` | Seconds remaining in current countdown |
| `timerInterval` | `number \| null` | Handle from `setInterval`; `null` when stopped |
| `isRunning` | `boolean` | Guards against double-starting |
| `formatTime(secs)` | `(number) => string` | Returns `"MM:SS"` zero-padded string |
| `updateRing()` | `() => void` | Computes `strokeDashoffset` and applies it to the SVG progress circle |
| `renderTimer()` | `() => void` | Calls `formatTime` + `updateRing`, writes to `timerDisplay` |
| `stopTimer()` | `() => void` | Clears interval, sets `isRunning = false` |

### 5. Tasks Module

| Symbol | Type | Purpose |
|--------|------|---------|
| `tasks` | `Task[]` | In-memory array; initialised from `localStorage["tasks"]` |
| `saveTasks()` | `() => void` | `storageSet("tasks", tasks)` |
| `countRemaining()` | `() => number` | `tasks.filter(t => !t.done).length` |
| `updateBadge()` | `() => void` | Updates `taskCount` text based on `countRemaining()` |
| `renderTasks()` | `() => void` | Clears `taskList.innerHTML`, re-renders all incomplete tasks |
| `startEdit(li, task)` | `(HTMLElement, Task) => void` | Replaces `<span>` with `<input>` for inline editing |
| `addTask()` | `() => void` | Reads `taskInput`, pushes new `Task`, saves, renders, clears input |

### 6. Quick Links Module

| Symbol | Type | Purpose |
|--------|------|---------|
| `links` | `Link[]` | In-memory array; initialised from `localStorage["links"]` |
| `saveLinks()` | `() => void` | `storageSet("links", links)` |
| `renderLinks()` | `() => void` | Clears `linksContainer.innerHTML`, re-renders all link chips |
| `addLink()` | `() => void` | Reads name + URL inputs, auto-prefixes `https://` if needed, pushes new `Link`, saves, renders, clears inputs |

---

## Data Models

### Task Object

```js
{
  id:   number,   // Date.now() at creation time — used as unique key
  text: string,   // User-supplied task description (max 200 chars)
  done: boolean   // false = incomplete/visible; true = complete/hidden
}
```

### Link Object

```js
{
  id:   number,   // Date.now() at creation time — used as unique key
  name: string,   // Display label for the chip
  url:  string    // Fully-qualified URL (always starts with http:// or https://)
}
```

### LocalStorage Keys

| Key | Type stored | Default | Module |
|-----|-------------|---------|--------|
| `"theme"` | `"light" \| "dark"` | (system preference or `"light"`) | Theme |
| `"userName"` | `string` | `""` | Greeting |
| `"timerDuration"` | `number` (whole minutes, 1–120) | `25` | Focus Timer |
| `"tasks"` | `Task[]` (JSON array) | `[]` | Tasks |
| `"links"` | `Link[]` (JSON array) | `[]` | Quick Links |

All values are serialised with `JSON.stringify` and deserialised with `JSON.parse`. A failed parse (corrupted storage) returns the declared fallback value without throwing.

---

## CSS Architecture

### Custom Properties (Design Tokens)

All colour and transition values are defined as CSS custom properties on `:root` (light theme) and overridden in `[data-theme="dark"]`. No JS ever touches colour values — the entire theme switch is a single attribute change on `<html>`.

**Light theme token groups:**

| Group | Tokens |
|-------|--------|
| Backgrounds | `--bg`, `--bg2`, `--card` |
| Text | `--text`, `--text-muted`, `--header-text`, `--footer-text` |
| Borders & Shadows | `--border`, `--card-shadow`, `--overlay` |
| Accent colours | `--accent-purple`, `--accent-pink`, `--accent-green`, `--accent-blue`, `--accent-yellow` |
| Buttons | `--btn-primary`, `--btn-primary-h`, `--btn-ghost`, `--btn-ghost-h` |
| Ring | `--ring-track`, `--ring-fill` |
| Inputs | `--input-bg`, `--input-border` |
| Badge | `--badge-bg`, `--badge-text` |
| Links | `--link-btn`, `--link-btn-h` |
| Danger | `--danger`, `--danger-h` |
| Animation | `--transition: .25s ease` |

### CSS Grid Layout

The `.dashboard` container uses named `grid-template-areas`:

```
Desktop (> 860px):          Tablet (540–860px):      Mobile (≤ 540px):
┌───────┬──────────┬──────┐ ┌───────────────────┐   ┌───────────────┐
│       │ greeting │ timer│ │ greeting  greeting│   │   greeting    │
│ tasks │──────────┴──────│ │ tasks     tasks   │   │    tasks      │
│       │    links        │ │ timer     timer   │   │    timer      │
└───────┴─────────────────┘ │ links     links   │   │    links      │
3 cols: 2fr / 1.25fr / 1.25fr└───────────────────┘   └───────────────┘
                             2 cols: 1fr / 1fr        1 col: 1fr
```

Breakpoints:
- `> 860px` — three-column grid, tasks spanning two rows on the left.
- `540px–860px` — two-column grid; greeting spans both columns at the top.
- `≤ 540px` — single column; header becomes flex-column; theme toggle loses `position: absolute`.

### SVG Timer Ring

The progress ring uses an SVG circle with:
- `r = 52`, centred at `(60, 60)` in a `120×120` viewBox.
- `stroke-dasharray = CIRCUMFERENCE = 2π×52 ≈ 326.73px`.
- `stroke-dashoffset` is animated from `0` (full ring) to `CIRCUMFERENCE` (empty ring).
- The SVG is rotated `−90deg` so the ring starts at the 12-o'clock position.
- CSS provides a `0.6s ease` transition on `stroke-dashoffset` for smooth animation between ticks.

### Transitions

All theme-sensitive properties (`background`, `color`, `border-color`, `box-shadow`) carry `transition: var(--transition)` (`0.25s ease`). This ensures smooth visual changes when toggling the theme.

### Animation

Two `@keyframes` are defined:
- `slideIn` — used on `.task-item` and `.link-chip` for a subtle fade+translate-in on insertion.
- `popIn` — used on `.popover` for a scale+translate-in entrance.

---

## Module Interaction / Data Flow

```
┌─────────────────────────────────────────────┐
│                  index.html                 │
│  DOM elements referenced by id              │
└────────────────┬────────────────────────────┘
                 │ script.js reads DOM on load
                 ▼
┌──────────────────────────────────────────────────────┐
│                      script.js                       │
│                                                      │
│  ┌─────────────┐   ┌──────────────────────────────┐  │
│  │  Utilities  │◀──│  All modules use $ and       │  │
│  │  $()        │   │  storageGet/storageSet        │  │
│  │  storageGet │   └──────────────────────────────┘  │
│  │  storageSet │                                      │
│  │  escapeHtml │                                      │
│  └─────────────┘                                      │
│                                                      │
│  Theme ──────────────────────────────────────────    │
│    reads: localStorage["theme"], matchMedia          │
│    writes: html[data-theme], localStorage["theme"]   │
│                                                      │
│  Greeting/Clock ────────────────────────────────    │
│    reads: localStorage["userName"]                   │
│    writes: greetingEl, clockEl, dateEl               │
│    writes: localStorage["userName"] (on save)        │
│    triggers: setInterval every 1s                    │
│                                                      │
│  Focus Timer ───────────────────────────────────    │
│    reads: localStorage["timerDuration"]              │
│    writes: timerDisplay, ringProgress                │
│    writes: localStorage["timerDuration"] (on apply)  │
│    triggers: setInterval every 1s (while running)    │
│                                                      │
│  Tasks ─────────────────────────────────────────    │
│    reads: localStorage["tasks"]                      │
│    writes: taskList innerHTML, taskCount badge       │
│    writes: localStorage["tasks"] (on any mutation)   │
│                                                      │
│  Quick Links ───────────────────────────────────    │
│    reads: localStorage["links"]                      │
│    writes: linksContainer innerHTML                  │
│    writes: localStorage["links"] (on any mutation)   │
└──────────────────────────────────────────────────────┘
```

**Key constraint**: No module directly calls into another module's functions. The only shared surface is `localStorage` (for persistence) and the DOM (for display). This keeps each section independently understandable and testable.

---

## Key Algorithms

### Timer Ring Calculation

The SVG progress ring animates by varying `stroke-dashoffset`:

```
CIRCUMFERENCE = 2π × r = 2π × 52 ≈ 326.73

progress = timeLeft / timerDuration      // 1.0 → 0.0 as timer runs
offset   = CIRCUMFERENCE × (1 - progress)  // 0 → CIRCUMFERENCE

ringProgress.style.strokeDashoffset = offset
```

When `offset = 0`, the full circle is drawn (timer at full). When `offset = CIRCUMFERENCE`, the stroke is entirely hidden (timer at zero). The CSS `transition: stroke-dashoffset .6s ease` smooths out the per-second jumps.

### Greeting Logic

`getGreeting(hour)` is a pure, total function from integer hours (0–23) to strings:

```
hour < 5   → "Good night"
hour < 12  → "Good morning"
hour < 17  → "Good afternoon"
hour < 21  → "Good evening"
else       → "Good night"
```

The boundary at `5` (not `6`) means the greeting changes from "night" to "morning" at 05:00. Hours 21–23 and 0–4 both map to "Good night", making the function non-injective at the extremes.

### Theme Initialisation

```
1. savedTheme = storageGet("theme", null)
2. if savedTheme:
     applyTheme(savedTheme)
   else if window.matchMedia("(prefers-color-scheme: dark)").matches:
     applyTheme("dark")
   // else: html[data-theme="light"] is the HTML default; nothing to do
```

Priority: explicit user preference > OS system preference > HTML default (light).

### Task Rendering (DOM Diffing Approach)

The app uses **full re-render** rather than incremental DOM diffing. On every mutation, `taskList.innerHTML = ""` is called and the list is rebuilt from the in-memory array. This is simple and correct for small lists (≤ a few hundred tasks). The scrollable container (`max-height: 380px; overflow-y: auto`) prevents layout overflow.

Tasks with `done: true` are excluded from the rendered list via `tasks.filter(t => !t.done)` before the loop. Completed tasks remain in the array so they are preserved in `localStorage` (they are never re-shown, but could support future features like a completed-tasks view).

### URL Auto-Prefixing

```js
if (!/^https?:\/\//i.test(url)) url = "https://" + url;
```

A case-insensitive regex guards against bare hostnames (`github.com`) and protocol-relative URLs (`//github.com`). Both get `https://` prepended. The test is applied before the link is pushed to the array, so the stored URL is always fully qualified.

### XSS Prevention via escapeHtml

```js
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
```

This function is called on every user-supplied string before it is placed inside an `innerHTML` assignment. Link names and URLs are inserted via `textContent` (safe by default) rather than `innerHTML`, so they don't need `escapeHtml`. Task text is inserted via `innerHTML` template literal, so it does go through `escapeHtml`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The following properties are derived from the acceptance criteria via prework analysis. Properties cover the pure-function and stateful-logic core of the app. UI-only, DOM-structure, and external-API criteria are covered by example tests or smoke tests instead.

**Property reflection notes:**
- Requirements 1.3–1.6 all test the same `getGreeting(hour)` function with different input ranges; they are consolidated into one property.
- Requirements 3.2 and 3.10 (add task / delete task) are mirror operations; each is its own property because the assertions differ.
- Requirements 4.3 (URL auto-prefix) and 3.13 (XSS escaping) are independent pure functions — each gets its own property.

---

### Property 1: Clock display is always valid HH:MM:SS

*For any* local time value, the formatted clock string produced by the clock update logic shall match the pattern `HH:MM:SS` where each segment is zero-padded to two digits and represents a valid hour (00–23), minute (00–59), and second (00–59).

**Validates: Requirements 1.1**

---

### Property 2: Greeting prefix covers all hours exactly

*For any* integer hour in the range 0–23, `getGreeting(hour)` shall return exactly one of "Good morning", "Good afternoon", "Good evening", or "Good night", consistent with the defined time-range boundaries (night: 21–4, morning: 5–11, afternoon: 12–16, evening: 17–20).

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 3: Greeting includes name when name is non-empty

*For any* non-empty name string stored in `userName`, the greeting text produced by `updateGreeting()` shall contain the name as a substring.

**Validates: Requirements 1.7**

---

### Property 4: userName localStorage round-trip

*For any* string (including the empty string), setting `userName` and calling `storageSet("userName", userName)` followed by `storageGet("userName", "")` shall return the original string unchanged.

**Validates: Requirements 1.10, 1.11**

---

### Property 5: formatTime produces valid MM:SS for all valid durations

*For any* integer number of seconds in the range 0–7200 (0 to 120 minutes), `formatTime(secs)` shall return a string matching `MM:SS` where minutes equals `Math.floor(secs / 60)` and seconds equals `secs % 60`, both zero-padded to two digits.

**Validates: Requirements 2.2**

---

### Property 6: Timer reset restores full duration regardless of state

*For any* combination of `timerDuration`, `timeLeft`, and `isRunning` state, triggering a reset shall set `timeLeft` equal to `timerDuration` and set `isRunning` to `false`.

**Validates: Requirements 2.5**

---

### Property 7: timerDuration localStorage round-trip

*For any* integer duration in the range 1–120 (minutes), persisting it via `storageSet("timerDuration", mins)` and reading it back via `storageGet("timerDuration", 25)` shall return the same integer.

**Validates: Requirements 2.13**

---

### Property 8: Adding a task grows the incomplete list by exactly one

*For any* task list state and any non-empty task text string, calling `addTask()` with that text shall increase the count of tasks where `done === false` by exactly one, and the new task's text shall equal the trimmed input.

**Validates: Requirements 3.2**

---

### Property 9: countRemaining equals the number of tasks with done===false

*For any* array of Task objects with arbitrary `done` flags, `countRemaining()` shall return exactly the count of items where `done === false`.

**Validates: Requirements 3.3**

---

### Property 10: Render shows only incomplete tasks

*For any* array of Task objects with mixed `done` flags, `renderTasks()` shall produce a DOM list that contains exactly the tasks with `done === false` and excludes all tasks with `done === true`.

**Validates: Requirements 3.5**

---

### Property 11: Deleting a task shrinks the array by exactly one

*For any* non-empty task array, deleting the task with a given `id` shall result in an array of length `original.length - 1` that contains no task with that `id`.

**Validates: Requirements 3.10**

---

### Property 12: tasks localStorage round-trip

*For any* array of Task objects, persisting it via `storageSet("tasks", tasks)` and reading it back via `storageGet("tasks", [])` shall return an array equal (by deep value) to the original.

**Validates: Requirements 3.12**

---

### Property 13: escapeHtml removes all raw HTML-special characters

*For any* string containing characters from the set `{ &, <, >, ", ' }`, `escapeHtml(str)` shall return a string that contains no occurrences of unescaped `&`, `<`, `>`, `"`, or `'`, and decoding the HTML entities in the result shall reproduce the original string.

**Validates: Requirements 3.13**

---

### Property 14: URL normalisation always produces an https-prefixed URL

*For any* string that does not begin with `http://` or `https://` (case-insensitive), the URL stored after calling `addLink()` shall begin with `"https://"`.

**Validates: Requirements 4.3**

---

### Property 15: Theme toggle is an involution (double-toggle returns to original)

*For any* initial theme state (`"light"` or `"dark"`), toggling the theme twice shall return the `data-theme` attribute and `localStorage["theme"]` to their original values.

**Validates: Requirements 5.4, 5.5**

---

### Property 16: Theme localStorage round-trip

*For any* valid theme value (`"light"` or `"dark"`), persisting it via `applyTheme(theme)` and reading back `storageGet("theme", null)` shall return the same value.

**Validates: Requirements 5.7**

---

## Error Handling

### localStorage Errors

Both `storageGet` and `storageSet` wrap all `localStorage` calls in try/catch blocks. This handles:
- Storage quota exceeded (`QuotaExceededError`) — write silently dropped.
- JSON parse errors (corrupted storage value) — returns the declared fallback.
- Private-browsing mode on some browsers where `localStorage` throws on access.

The application degrades gracefully: if persistence fails, the in-memory state is still valid and the UI continues to function for the current session.

### Input Validation

| Module | Validation rule | Behaviour on failure |
|--------|----------------|----------------------|
| Tasks | `text.trim()` must be non-empty | `addTask()` returns early; no change |
| Links | Both `name.trim()` and `url.trim()` must be non-empty | `addLink()` returns early; no change |
| Timer settings | `mins` must be a valid integer, 1 ≤ mins ≤ 120 | `applyTimerBtn` handler returns early; popover stays open |
| Username | No validation — any string (including empty) is accepted | Saves empty string; greeting shows without name suffix |

### Timer Edge Cases

- **Double-start prevention**: `startBtn` click handler exits immediately if `isRunning === true`.
- **Restart after completion**: if `timeLeft <= 0` when Start is clicked, `timeLeft` is reset to `timerDuration` before starting the interval.
- **Interval leak prevention**: `stopTimer()` always calls `clearInterval(timerInterval)` and sets `timerInterval = null` before returning. Reset and Apply both call `stopTimer()` before modifying `timerDuration`.

### XSS Prevention

`escapeHtml()` is called on all user-supplied text before being set via `innerHTML`. Link names are set via `a.textContent` (which is inherently XSS-safe). Link URLs go into `a.href` directly — the browser's built-in URL parsing provides defence there; additionally, the `https://` prefix normalisation prevents `javascript:` URLs from being stored as-is (though a user could still type `https://javascript:...`; a future hardening could add a protocol allowlist check).

### Notification API

The browser Notification API check is guarded with `if (Notification && Notification.permission === "granted")`. No notification request (`Notification.requestPermission()`) is made automatically; permission must have been granted previously by the user.

---

## Testing Strategy

### Dual-Testing Approach

The testing strategy combines example-based unit tests with property-based tests:

- **Unit/example tests** — verify specific expected behaviours, edge cases, and DOM side effects.
- **Property-based tests** — verify universal correctness invariants across generated inputs using a PBT library such as [fast-check](https://fast-check.io/) for JavaScript.

### Property-Based Testing Configuration

Library: **fast-check** (JavaScript PBT library, no runtime dependency required in production).

Each property test:
- Runs a **minimum of 100 iterations** per property.
- Is tagged with a comment referencing the property number:
  `// Feature: dashboard-todo-app, Property N: <property text>`

### What to Test with PBT

| Property | Function under test | Generator inputs |
|----------|--------------------|--------------------|
| P1 — Clock HH:MM:SS validity | Clock formatting logic | Random `{h: 0-23, m: 0-59, s: 0-59}` |
| P2 — Greeting covers all hours | `getGreeting(hour)` | `fc.integer({ min: 0, max: 23 })` |
| P3 — Greeting includes name | `updateGreeting()` with mock DOM | `fc.string({ minLength: 1 })` |
| P4 — userName round-trip | `storageGet`/`storageSet` | `fc.string()` |
| P5 — formatTime MM:SS | `formatTime(secs)` | `fc.integer({ min: 0, max: 7200 })` |
| P6 — Reset restores duration | Timer state mutation | Random `{timerDuration, timeLeft, isRunning}` |
| P7 — timerDuration round-trip | `storageGet`/`storageSet` | `fc.integer({ min: 1, max: 120 })` |
| P8 — Add task grows list | `addTask()` | `fc.string({ minLength: 1 })` |
| P9 — countRemaining accuracy | `countRemaining()` | `fc.array(fc.record({ done: fc.boolean() }))` |
| P10 — Render shows only incomplete | `renderTasks()` | `fc.array(fc.record({ done: fc.boolean(), text: fc.string() }))` |
| P11 — Delete shrinks array by 1 | Task deletion logic | Non-empty `fc.array(taskArb)` |
| P12 — tasks round-trip | `storageGet`/`storageSet` | `fc.array(taskArb)` |
| P13 — escapeHtml sanitises | `escapeHtml(str)` | `fc.string()` with HTML special chars |
| P14 — URL normalisation | `addLink()` URL prefix logic | Strings without `http(s)://` prefix |
| P15 — Theme toggle involution | `applyTheme()` | `fc.constantFrom("light", "dark")` |
| P16 — Theme round-trip | `storageGet`/`storageSet` | `fc.constantFrom("light", "dark")` |

### What to Test with Unit/Example Tests

- DOM structure smoke tests (elements exist on page load).
- Timer start/pause/stop state machine (specific sequences).
- Popover show/hide and apply/cancel flows.
- Inline task edit (Enter commits, Escape discards, blur commits).
- Theme toggle icon visibility (☀️ / 🌙 swap).
- Notification API call when timer completes (mock `Notification`).
- Responsive layout breakpoints (viewport resize tests).
- Empty-state messages display when arrays are empty.

### Test File Organisation

```
tests/
├── utils.test.js         // escapeHtml, storageGet, storageSet
├── greeting.test.js      // getGreeting, formatTime (pure functions)
├── tasks.test.js         // addTask, renderTasks, countRemaining, task deletion
├── links.test.js         // addLink, URL normalisation, renderLinks
├── timer.test.js         // formatTime, reset logic, timerDuration persistence
└── theme.test.js         // applyTheme, toggle involution, theme persistence
```

No test runner configuration requires a build step — tests can be run with a zero-config runner like Vitest (`vitest --run`) or Jest with default settings, as all source functions are extractable as plain JS.
