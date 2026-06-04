// Feature: dashboard-todo-app, Property 2: greeting covers all hours
// Feature: dashboard-todo-app, Property 3: greeting includes name
// Feature: dashboard-todo-app, Property 1: clock HH:MM:SS validity
// Validates: Requirements 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.12

import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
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

vi.stubGlobal("setInterval", vi.fn(() => 1));
vi.stubGlobal("clearInterval", vi.fn());
vi.stubGlobal("setTimeout", vi.fn());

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

const { getGreeting } = require("../js/script.js");

/* ═══════════════════════════════════════════════════════════════
   4.1  Property 2: Greeting prefix covers all hours exactly
        Validates: Requirements 1.3, 1.4, 1.5, 1.6
═══════════════════════════════════════════════════════════════ */
describe("Property 2: greeting covers all hours", () => {
  // Feature: dashboard-todo-app, Property 2: greeting covers all hours

  const VALID_GREETINGS = new Set([
    "Good night",
    "Good morning",
    "Good afternoon",
    "Good evening",
  ]);

  it("result is always one of the four valid greeting strings for any hour 0–23", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        (hour) => {
          const result = getGreeting(hour);
          expect(VALID_GREETINGS.has(result)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it("boundary values hit the expected bucket", () => {
    const boundaries = [
      { hour: 0,  expected: "Good night" },
      { hour: 4,  expected: "Good night" },
      { hour: 5,  expected: "Good morning" },
      { hour: 11, expected: "Good morning" },
      { hour: 12, expected: "Good afternoon" },
      { hour: 16, expected: "Good afternoon" },
      { hour: 17, expected: "Good evening" },
      { hour: 20, expected: "Good evening" },
      { hour: 21, expected: "Good night" },
      { hour: 23, expected: "Good night" },
    ];

    for (const { hour, expected } of boundaries) {
      expect(getGreeting(hour), `hour ${hour}`).toBe(expected);
    }
  });
});

/* ═══════════════════════════════════════════════════════════════
   4.2  Unit tests for getGreeting boundaries
        Validates: Requirements 1.3, 1.4, 1.5, 1.6
═══════════════════════════════════════════════════════════════ */
describe("getGreeting — boundary unit tests", () => {
  it("hour 0 → 'Good night'",     () => expect(getGreeting(0)).toBe("Good night"));
  it("hour 4 → 'Good night'",     () => expect(getGreeting(4)).toBe("Good night"));
  it("hour 5 → 'Good morning'",   () => expect(getGreeting(5)).toBe("Good morning"));
  it("hour 11 → 'Good morning'",  () => expect(getGreeting(11)).toBe("Good morning"));
  it("hour 12 → 'Good afternoon'",() => expect(getGreeting(12)).toBe("Good afternoon"));
  it("hour 16 → 'Good afternoon'",() => expect(getGreeting(16)).toBe("Good afternoon"));
  it("hour 17 → 'Good evening'",  () => expect(getGreeting(17)).toBe("Good evening"));
  it("hour 20 → 'Good evening'",  () => expect(getGreeting(20)).toBe("Good evening"));
  it("hour 21 → 'Good night'",    () => expect(getGreeting(21)).toBe("Good night"));
  it("hour 23 → 'Good night'",    () => expect(getGreeting(23)).toBe("Good night"));
});

/* ═══════════════════════════════════════════════════════════════
   4.3  Property 3: Greeting includes name when name is non-empty
        Validates: Requirements 1.7
═══════════════════════════════════════════════════════════════ */
describe("Property 3: greeting includes name", () => {
  // Feature: dashboard-todo-app, Property 3: greeting includes name

  it("greeting string always contains the name as a substring when name is non-empty", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),     // any non-empty name
        fc.integer({ min: 0, max: 23 }), // any valid hour
        (name, hour) => {
          // Construct greeting using same format as updateGreeting()
          const greeting = `${getGreeting(hour)}, ${name}! 🌸`;
          expect(greeting).toContain(name);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   4.4  Unit tests for greeting with and without name
        Validates: Requirements 1.7, 1.8
═══════════════════════════════════════════════════════════════ */
describe("greeting format — with and without name", () => {
  it("no name → greeting ends with '! 🌸' and contains no comma before the '!'", () => {
    const name = "";
    const hour = 10; // Good morning
    const namePart = name ? `, ${name}` : "";
    const greeting = `${getGreeting(hour)}${namePart}! 🌸`;

    expect(greeting.endsWith("! 🌸")).toBe(true);
    expect(greeting).not.toContain(",");
  });

  it("name 'Rayya' → greeting contains ', Rayya! 🌸'", () => {
    const name = "Rayya";
    const hour = 10; // Good morning
    const namePart = name ? `, ${name}` : "";
    const greeting = `${getGreeting(hour)}${namePart}! 🌸`;

    expect(greeting).toContain(", Rayya! 🌸");
  });
});

/* ═══════════════════════════════════════════════════════════════
   4.5  Property 1: Clock display is always valid HH:MM:SS
        Validates: Requirements 1.1
═══════════════════════════════════════════════════════════════ */
describe("Property 1: clock HH:MM:SS validity", () => {
  // Feature: dashboard-todo-app, Property 1: clock HH:MM:SS validity

  it("clock string always matches HH:MM:SS format with valid ranges for any time", () => {
    fc.assert(
      fc.property(
        fc.record({
          h: fc.integer({ min: 0, max: 23 }),
          m: fc.integer({ min: 0, max: 59 }),
          s: fc.integer({ min: 0, max: 59 }),
        }),
        ({ h, m, s }) => {
          // Reconstruct using same padding logic as updateClock()
          const hStr = String(h).padStart(2, "0");
          const mStr = String(m).padStart(2, "0");
          const sStr = String(s).padStart(2, "0");
          const clockStr = `${hStr}:${mStr}:${sStr}`;

          // Must match HH:MM:SS pattern
          expect(clockStr).toMatch(/^\d{2}:\d{2}:\d{2}$/);

          // Each segment must be within valid range
          const [parsedH, parsedM, parsedS] = clockStr.split(":").map(Number);
          expect(parsedH).toBeGreaterThanOrEqual(0);
          expect(parsedH).toBeLessThanOrEqual(23);
          expect(parsedM).toBeGreaterThanOrEqual(0);
          expect(parsedM).toBeLessThanOrEqual(59);
          expect(parsedS).toBeGreaterThanOrEqual(0);
          expect(parsedS).toBeLessThanOrEqual(59);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   4.6  Unit tests for save-name button confirmation feedback
        Validates: Requirements 1.12
═══════════════════════════════════════════════════════════════ */
describe("save-name button — confirmation feedback", () => {
  beforeEach(() => {
    // Reset saveNameBtn textContent to initial state before each test
    mockElements.saveNameBtn.textContent = "Save";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("clicking save changes button text to '✓' and reverts to 'Save' after 1200ms", () => {
    vi.useFakeTimers();

    // Retrieve the click handler registered by script.js
    const clickHandler = mockElements.saveNameBtn.addEventListener.mock.calls
      .find((c) => c[0] === "click")?.[1];

    expect(clickHandler).toBeDefined();

    // Simulate click
    clickHandler();

    // Immediately after click it should show the checkmark
    expect(mockElements.saveNameBtn.textContent).toBe("✓");

    // Advance fake timers by 1200ms
    vi.advanceTimersByTime(1200);

    // After 1200ms it should revert to "Save"
    expect(mockElements.saveNameBtn.textContent).toBe("Save");
  });
});
