// Feature: dashboard-todo-app, Property 5: formatTime MM:SS validity
// Feature: dashboard-todo-app, Property 6: timer reset restores duration
// Feature: dashboard-todo-app, Property 7: timerDuration round-trip
// Validates: Requirements 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11, 2.12, 2.13

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fc from "fast-check";

/* ─────────────────────────────────────────
   Mock DOM and globals so script.js can load
───────────────────────────────────────── */
const mockElements = {
  themeToggle:      { addEventListener: vi.fn() },
  greetingText:     { textContent: "" },
  clock:            { textContent: "" },
  dateDisplay:      { textContent: "" },
  usernameInput:    { value: "", addEventListener: vi.fn() },
  saveNameBtn:      { textContent: "Save", addEventListener: vi.fn() },
  timerDisplay:     { textContent: "" },
  ringProgress:     { style: {} },
  startBtn:         { textContent: "Start", addEventListener: vi.fn() },
  pauseBtn:         { addEventListener: vi.fn() },
  resetBtn:         { addEventListener: vi.fn() },
  timerSettingsBtn: { addEventListener: vi.fn() },
  timerPopover:     { hidden: true, contains: vi.fn(() => false), addEventListener: vi.fn() },
  customMinutes:    { value: "25", focus: vi.fn(), addEventListener: vi.fn() },
  applyTimerBtn:    { addEventListener: vi.fn() },
  closePopoverBtn:  { addEventListener: vi.fn() },
  taskInput:        { value: "", focus: vi.fn(), addEventListener: vi.fn() },
  addTaskBtn:       { addEventListener: vi.fn() },
  taskList:         { innerHTML: "", appendChild: vi.fn() },
  taskCount:        { textContent: "" },
  linkName:         { value: "", focus: vi.fn(), addEventListener: vi.fn() },
  linkURL:          { value: "", addEventListener: vi.fn() },
  addLinkBtn:       { addEventListener: vi.fn() },
  linksContainer:   { innerHTML: "", appendChild: vi.fn() },
};

vi.stubGlobal("document", {
  getElementById: (id) => mockElements[id] ?? null,
  documentElement: { setAttribute: vi.fn(), getAttribute: vi.fn(() => "light") },
  createElement: vi.fn((tag) => ({
    tagName: tag,
    className: "",
    dataset: {},
    style: {},
    innerHTML: "",
    textContent: "",
    type: "",
    value: "",
    checked: false,
    maxLength: 0,
    setAttribute: vi.fn(),
    getAttribute: vi.fn(),
    appendChild: vi.fn(),
    replaceChild: vi.fn(),
    querySelector: vi.fn(() => ({
      addEventListener: vi.fn(),
      checked: false,
      textContent: "",
    })),
    addEventListener: vi.fn(),
  })),
  addEventListener: vi.fn(),
});

vi.stubGlobal("window", {
  matchMedia: vi.fn(() => ({ matches: false })),
});

vi.stubGlobal("Notification", {
  permission: "default",
  requestPermission: vi.fn(),
});

// Use vi.fn() so we can spy on calls (do NOT use vi.useFakeTimers — it replaces
// setInterval with a non-spy version that doesn't work with .mock.calls).
const setIntervalSpy = vi.fn((cb, ms) => {
  // Store the callback so tests can invoke it manually
  setIntervalSpy._lastCb  = cb;
  setIntervalSpy._lastMs  = ms;
  return 42; // fake timer id
});
const clearIntervalSpy = vi.fn();

vi.stubGlobal("setInterval",   setIntervalSpy);
vi.stubGlobal("clearInterval", clearIntervalSpy);
vi.stubGlobal("setTimeout", vi.fn());

/* ─────────────────────────────────────────
   In-memory localStorage mock factory
───────────────────────────────────────── */
function makeFreshLocalStorage() {
  let store = {};
  const mock = {
    getItem:    (k) => (k in store ? store[k] : null),
    setItem:    (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear:      () => { store = {}; },
  };
  vi.stubGlobal("localStorage", mock);
  return mock;
}

makeFreshLocalStorage();

const mod = require("../js/script.js");

/* ─────────────────────────────────────────
   Helpers: retrieve the click handlers registered by script.js
───────────────────────────────────────── */
function getHandler(element, eventName = "click") {
  const calls = element.addEventListener.mock.calls;
  const found = calls.find((c) => c[0] === eventName);
  return found ? found[1] : undefined;
}

const startHandler  = getHandler(mockElements.startBtn);
const pauseHandler  = getHandler(mockElements.pauseBtn);
const resetHandler  = getHandler(mockElements.resetBtn);
const gearHandler   = getHandler(mockElements.timerSettingsBtn);
const applyHandler  = getHandler(mockElements.applyTimerBtn);
const cancelHandler = getHandler(mockElements.closePopoverBtn);

/* ─────────────────────────────────────────
   document-level click handler (outside-popover close)
───────────────────────────────────────── */
const docClickHandlers = document.addEventListener.mock.calls
  .filter((c) => c[0] === "click")
  .map((c) => c[1]);
const docClickHandler = docClickHandlers[docClickHandlers.length - 1];

/* ═══════════════════════════════════════════════════════════════
   7.1  Property 5: formatTime produces valid MM:SS for all valid durations
        Validates: Requirements 2.2
═══════════════════════════════════════════════════════════════ */
describe("Property 5: formatTime MM:SS validity", () => {
  // Feature: dashboard-todo-app, Property 5: formatTime MM:SS validity

  it("result always matches /^\\d{2,}:\\d{2}$/ and encodes the correct minutes and seconds", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 7200 }),
        (secs) => {
          const result = mod.formatTime(secs);

          // Must match MM:SS pattern — minutes may have 2+ digits (e.g. 100:00 for 6000s),
          // seconds are always exactly 2 digits (zero-padded)
          expect(result).toMatch(/^\d{2,}:\d{2}$/);

          // Parse back the two segments
          const [mStr, sStr] = result.split(":");
          const minutes = parseInt(mStr, 10);
          const seconds = parseInt(sStr, 10);

          // Verify correct arithmetic, zero-padded
          expect(minutes).toBe(Math.floor(secs / 60));
          expect(seconds).toBe(secs % 60);

          // Verify zero-padding — each part must have at least 2 characters
          expect(mStr.length).toBeGreaterThanOrEqual(2);
          expect(sStr.length).toBeGreaterThanOrEqual(2);
        }
      ),
      { numRuns: 100 }
    );
  });

  it("formatTime boundary values", () => {
    expect(mod.formatTime(0)).toBe("00:00");
    expect(mod.formatTime(59)).toBe("00:59");
    expect(mod.formatTime(60)).toBe("01:00");
    expect(mod.formatTime(90)).toBe("01:30");
    expect(mod.formatTime(3600)).toBe("60:00");
    expect(mod.formatTime(7200)).toBe("120:00");
  });
});

/* ═══════════════════════════════════════════════════════════════
   7.2  Property 6: Timer reset restores full duration regardless of state
        Validates: Requirements 2.5
═══════════════════════════════════════════════════════════════ */
describe("Property 6: timer reset restores full duration", () => {
  // Feature: dashboard-todo-app, Property 6: timer reset restores duration

  it("reset always sets timeLeft === timerDuration and isRunning === false", () => {
    expect(resetHandler).toBeDefined();

    fc.assert(
      fc.property(
        fc.record({
          timerDuration: fc.integer({ min: 60, max: 7200 }),
          timeLeft:      fc.integer({ min: 0,  max: 7200 }),
          isRunning:     fc.boolean(),
        }),
        ({ timerDuration, timeLeft, isRunning }) => {
          // Inject arbitrary state into the module
          mod.timerDuration = timerDuration;
          mod.timeLeft      = timeLeft;
          mod.isRunning     = isRunning;

          // Trigger reset
          resetHandler();

          // Postconditions
          expect(mod.timeLeft).toBe(timerDuration);
          expect(mod.isRunning).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   7.3  Property 7: timerDuration localStorage round-trip
        Validates: Requirements 2.13
═══════════════════════════════════════════════════════════════ */
describe("Property 7: timerDuration localStorage round-trip", () => {
  // Feature: dashboard-todo-app, Property 7: timerDuration round-trip

  beforeEach(() => {
    makeFreshLocalStorage();
  });

  it("storageSet then storageGet returns the original timerDuration for any valid minute value", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 120 }),
        (mins) => {
          makeFreshLocalStorage();

          mod.storageSet("timerDuration", mins);
          const retrieved = mod.storageGet("timerDuration", 25);
          expect(retrieved).toBe(mins);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   7.4  Unit tests for timer state machine
        Validates: Requirements 2.3, 2.4, 2.5, 2.6, 2.8
═══════════════════════════════════════════════════════════════ */
describe("Unit tests: timer state machine", () => {
  beforeEach(() => {
    // Reset timer state to a known baseline
    mod.timerDuration = 25 * 60; // 1500 seconds
    mod.timeLeft      = 25 * 60;
    mod.isRunning     = false;
    // Reset mocks so previous test calls don't contaminate
    setIntervalSpy.mockClear();
    clearIntervalSpy.mockClear();
    setIntervalSpy._lastCb = undefined;
    mockElements.startBtn.textContent = "Start";
  });

  // ── req 2.3: Start from idle → isRunning becomes true, interval created ──
  it("clicking Start from idle → isRunning becomes true and setInterval is called (req 2.3)", () => {
    expect(startHandler).toBeDefined();

    mod.isRunning = false;
    mod.timeLeft  = 1500;

    startHandler();

    expect(mod.isRunning).toBe(true);
    expect(setIntervalSpy).toHaveBeenCalled();
  });

  // ── req 2.3: Double-start guard — calling start twice does not create two intervals ──
  it("calling Start twice does not create two intervals (req 2.3)", () => {
    expect(startHandler).toBeDefined();

    mod.isRunning = false;
    mod.timeLeft  = 1500;

    startHandler(); // first call — starts the interval
    const callCountAfterFirst = setIntervalSpy.mock.calls.length;

    startHandler(); // second call — isRunning is true, should return early

    // setInterval should not have been called a second time
    expect(setIntervalSpy.mock.calls.length).toBe(callCountAfterFirst);
  });

  // ── req 2.4: Pause while running → isRunning becomes false, timeLeft preserved ──
  it("clicking Pause while running → isRunning becomes false and timeLeft is preserved (req 2.4)", () => {
    expect(pauseHandler).toBeDefined();

    mod.isRunning = true;
    mod.timeLeft  = 900; // 15 minutes remaining

    pauseHandler();

    expect(mod.isRunning).toBe(false);
    expect(mod.timeLeft).toBe(900); // unchanged
  });

  // ── req 2.5: Reset while running → stops, timeLeft = timerDuration ──
  it("clicking Reset while running → isRunning becomes false and timeLeft = timerDuration (req 2.5)", () => {
    expect(resetHandler).toBeDefined();

    mod.timerDuration = 1500;
    mod.isRunning     = true;
    mod.timeLeft      = 300; // 5 minutes in

    resetHandler();

    expect(mod.isRunning).toBe(false);
    expect(mod.timeLeft).toBe(1500);
  });

  // ── req 2.5: Reset while idle → timeLeft = timerDuration ─────────────
  it("clicking Reset while idle → timeLeft restored to timerDuration (req 2.5)", () => {
    mod.timerDuration = 1500;
    mod.isRunning     = false;
    mod.timeLeft      = 600;

    resetHandler();

    expect(mod.timeLeft).toBe(1500);
    expect(mod.isRunning).toBe(false);
  });

  // ── req 2.6: Timer reaches zero → stops automatically, timeLeft === 0 ──
  it("timer interval callback reaching zero stops the timer (req 2.6)", () => {
    expect(startHandler).toBeDefined();

    mod.isRunning     = false;
    mod.timeLeft      = 1;   // one tick away from zero
    mod.timerDuration = 1500;

    startHandler();

    // Capture the callback passed to setInterval via the spy's stored _lastCb
    const intervalCb = setIntervalSpy._lastCb;
    expect(intervalCb).toBeDefined();

    // Execute the tick — timeLeft goes from 1 to 0
    intervalCb();

    expect(mod.timeLeft).toBe(0);
    expect(mod.isRunning).toBe(false);
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  // ── req 2.8: Start after reaching zero → timeLeft reset to timerDuration ──
  it("clicking Start after timer has reached zero → timeLeft resets to timerDuration before counting (req 2.8)", () => {
    mod.isRunning     = false;
    mod.timeLeft      = 0;   // timer previously ran to zero
    mod.timerDuration = 1500;

    startHandler();

    // timeLeft must have been restored before the interval starts
    expect(mod.timeLeft).toBe(1500);
    expect(mod.isRunning).toBe(true);
  });
});

/* ═══════════════════════════════════════════════════════════════
   7.5  Unit tests for popover open/close/apply/cancel
        Validates: Requirements 2.9, 2.10, 2.11, 2.12
═══════════════════════════════════════════════════════════════ */
describe("Unit tests: popover open/close/apply/cancel", () => {
  beforeEach(() => {
    // Reset timer state
    mod.timerDuration = 25 * 60;
    mod.timeLeft      = 25 * 60;
    mod.isRunning     = false;
    // Reset popover state
    mockElements.timerPopover.hidden   = true;
    mockElements.customMinutes.value   = "25";
    mockElements.timerPopover.contains = vi.fn(() => false);
    setIntervalSpy.mockClear();
    clearIntervalSpy.mockClear();
    setIntervalSpy._lastCb = undefined;
    mockElements.startBtn.textContent = "Start";
  });

  // ── req 2.9: Gear icon click → popover becomes visible ───────
  it("clicking gear icon opens the popover (req 2.9)", () => {
    expect(gearHandler).toBeDefined();

    mockElements.timerPopover.hidden = true;

    // gearHandler calls e.stopPropagation() — pass a mock event
    gearHandler({ stopPropagation: vi.fn() });

    expect(mockElements.timerPopover.hidden).toBe(false);
  });

  // ── req 2.9: Gear icon click again → popover toggles closed ──
  it("clicking gear icon when popover is open closes it (req 2.9)", () => {
    mockElements.timerPopover.hidden = false;

    gearHandler({ stopPropagation: vi.fn() });

    expect(mockElements.timerPopover.hidden).toBe(true);
  });

  // ── req 2.10: Popover input pre-filled with current duration in minutes ──
  it("opening popover sets customMinutes.value to current timerDuration in whole minutes (req 2.10)", () => {
    mod.timerDuration = 45 * 60; // 45 minutes
    mockElements.timerPopover.hidden = true;

    gearHandler({ stopPropagation: vi.fn() });

    // customMinutes.value should reflect the current duration
    // (script sets it as a number via Math.round — compare with ==)
    expect(Number(mockElements.customMinutes.value)).toBe(45);
  });

  // ── req 2.11: Apply with valid value (1–120) → duration updated, timer reset, popover closes ──
  it("applying a valid value (30 min) → timerDuration updated, timeLeft reset, popover closes (req 2.11)", () => {
    expect(applyHandler).toBeDefined();

    mod.timerDuration = 25 * 60;
    mod.timeLeft      = 25 * 60;
    mockElements.timerPopover.hidden  = false;
    mockElements.customMinutes.value  = "30";

    applyHandler();

    expect(mod.timerDuration).toBe(30 * 60);
    expect(mod.timeLeft).toBe(30 * 60);
    expect(mockElements.timerPopover.hidden).toBe(true);
  });

  // ── req 2.11: Apply with valid value 1 (minimum) → accepted ──
  it("applying minimum valid value (1 min) → duration updated (req 2.11)", () => {
    mockElements.timerPopover.hidden = false;
    mockElements.customMinutes.value = "1";
    const prevDuration = mod.timerDuration;

    applyHandler();

    expect(mod.timerDuration).toBe(1 * 60);
    expect(mockElements.timerPopover.hidden).toBe(true);
  });

  // ── req 2.11: Apply with valid value 120 (maximum) → accepted ──
  it("applying maximum valid value (120 min) → duration updated (req 2.11)", () => {
    mockElements.timerPopover.hidden = false;
    mockElements.customMinutes.value = "120";

    applyHandler();

    expect(mod.timerDuration).toBe(120 * 60);
    expect(mockElements.timerPopover.hidden).toBe(true);
  });

  // ── req 2.11: Apply with invalid value (0) → popover stays open, duration unchanged ──
  it("applying invalid value (0) → popover stays open and duration unchanged (req 2.11)", () => {
    const originalDuration = mod.timerDuration;
    mockElements.timerPopover.hidden = false;
    mockElements.customMinutes.value = "0";

    applyHandler();

    expect(mod.timerDuration).toBe(originalDuration); // unchanged
    expect(mockElements.timerPopover.hidden).toBe(false); // still open
  });

  // ── req 2.11: Apply with invalid value (121) → popover stays open, duration unchanged ──
  it("applying invalid value (121) → popover stays open and duration unchanged (req 2.11)", () => {
    const originalDuration = mod.timerDuration;
    mockElements.timerPopover.hidden = false;
    mockElements.customMinutes.value = "121";

    applyHandler();

    expect(mod.timerDuration).toBe(originalDuration); // unchanged
    expect(mockElements.timerPopover.hidden).toBe(false); // still open
  });

  // ── req 2.12: Cancel button → popover closes, duration unchanged ──
  it("clicking Cancel → popover closes, duration unchanged (req 2.12)", () => {
    expect(cancelHandler).toBeDefined();

    const originalDuration = mod.timerDuration;
    mockElements.timerPopover.hidden = false;

    cancelHandler();

    expect(mockElements.timerPopover.hidden).toBe(true);
    expect(mod.timerDuration).toBe(originalDuration);
  });

  // ── req 2.12: Click outside popover → popover closes, duration unchanged ──
  it("clicking outside the popover → popover closes, duration unchanged (req 2.12)", () => {
    expect(docClickHandler).toBeDefined();

    const originalDuration = mod.timerDuration;
    mockElements.timerPopover.hidden  = false;
    // Simulate: click target is not inside popover and not the gear button
    mockElements.timerPopover.contains = vi.fn(() => false);

    // The document click handler receives a synthetic event
    const outsideTarget = { id: "someOtherElement" };
    docClickHandler({ target: outsideTarget });

    expect(mockElements.timerPopover.hidden).toBe(true);
    expect(mod.timerDuration).toBe(originalDuration);
  });

  // ── req 2.12: Click inside popover → popover stays open ──────
  it("clicking inside the popover does not close it (req 2.12)", () => {
    mockElements.timerPopover.hidden  = false;
    // Simulate: click target IS inside the popover
    mockElements.timerPopover.contains = vi.fn(() => true);

    const insideTarget = {};
    docClickHandler({ target: insideTarget });

    expect(mockElements.timerPopover.hidden).toBe(false); // still open
  });
});

/* ═══════════════════════════════════════════════════════════════
   7.6  Unit test for Notification API call at session end
        Validates: Requirements 2.7
═══════════════════════════════════════════════════════════════ */
describe("Unit tests: Notification API at session end", () => {
  beforeEach(() => {
    mod.timerDuration = 25 * 60;
    mod.isRunning     = false;
    mod.timeLeft      = 1;
    setIntervalSpy.mockClear();
    clearIntervalSpy.mockClear();
    setIntervalSpy._lastCb = undefined;
    mockElements.startBtn.textContent = "Start";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ── req 2.7: Notification fired with correct message when permission === "granted" ──
  it("timer reaching zero fires Notification with the exact message when permission is 'granted' (req 2.7)", () => {
    // Set up a spy constructor for Notification with permission "granted"
    const notificationSpy = vi.fn();
    vi.stubGlobal("Notification", Object.assign(notificationSpy, {
      permission: "granted",
      requestPermission: vi.fn(),
    }));

    // Start the timer with 1 second left
    mod.isRunning = false;
    mod.timeLeft  = 1;

    startHandler();

    // Capture and invoke the interval callback via the spy's stored _lastCb
    const intervalCb = setIntervalSpy._lastCb;
    expect(intervalCb).toBeDefined();
    intervalCb(); // timeLeft: 1 → 0

    // Notification constructor should have been called with the exact message
    expect(notificationSpy).toHaveBeenCalledTimes(1);
    expect(notificationSpy).toHaveBeenCalledWith(
      "Focus session complete! 🌸 Take a break."
    );
  });

  // ── req 2.7: No notification when permission !== "granted" ────
  it("no notification is created when permission is 'denied' (req 2.7)", () => {
    const notificationSpy = vi.fn();
    vi.stubGlobal("Notification", Object.assign(notificationSpy, {
      permission: "denied",
      requestPermission: vi.fn(),
    }));

    mod.isRunning = false;
    mod.timeLeft  = 1;

    startHandler();

    const intervalCb = setIntervalSpy._lastCb;
    expect(intervalCb).toBeDefined();
    intervalCb(); // timeLeft: 1 → 0

    expect(notificationSpy).not.toHaveBeenCalled();
  });

  // ── req 2.7: No notification when permission === "default" ────
  it("no notification is created when permission is 'default' (req 2.7)", () => {
    const notificationSpy = vi.fn();
    vi.stubGlobal("Notification", Object.assign(notificationSpy, {
      permission: "default",
      requestPermission: vi.fn(),
    }));

    mod.isRunning = false;
    mod.timeLeft  = 1;

    startHandler();

    const intervalCb = setIntervalSpy._lastCb;
    expect(intervalCb).toBeDefined();
    intervalCb();

    expect(notificationSpy).not.toHaveBeenCalled();
  });
});
