// Feature: dashboard-todo-app, Property 13: escapeHtml sanitises
// Feature: dashboard-todo-app, Property 4: userName round-trip
// Feature: dashboard-todo-app, Property 12: tasks round-trip
// Validates: Requirements 3.13, 1.10, 1.11, 3.12

import { describe, it, expect, beforeEach, vi } from "vitest";
import fc from "fast-check";

/* ─────────────────────────────────────────
   Mock DOM and globals so script.js can load
   (same pattern as tasks.test.js)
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

/* ─────────────────────────────────────────
   In-memory localStorage mock factory
   Returns a fresh mock and sets it on global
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

// Set up initial mock so script.js loads cleanly
makeFreshLocalStorage();

// Load the module under test (CommonJS require so DOM mocks are already applied)
const { escapeHtml, storageGet, storageSet } = require("../js/script.js");

/* ═══════════════════════════════════════════════════════════════
   3.1  Property 13: escapeHtml removes all raw HTML-special chars
        Validates: Requirements 3.13
═══════════════════════════════════════════════════════════════ */
describe("Property 13: escapeHtml sanitises HTML-special characters", () => {
  // Feature: dashboard-todo-app, Property 13: escapeHtml sanitises

  // Simple entity-decode map for the round-trip check (no DOMParser needed in Node)
  const decodeEntities = (str) =>
    str
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'");

  it("result never contains raw < > \" ' characters, & only appears as a valid entity, and decoding reproduces the original", () => {
    fc.assert(
      fc.property(
        fc.string(), // full unicode range
        (str) => {
          const escaped = escapeHtml(str);

          // No raw angle brackets, quotes, or apostrophes
          expect(escaped).not.toMatch(/[<>"']/);

          // Any & must be immediately followed by a valid entity sequence
          // (amp; lt; gt; quot; #039;) — i.e. no bare &
          const strippedEntities = escaped
            .replace(/&amp;/g, "")
            .replace(/&lt;/g, "")
            .replace(/&gt;/g, "")
            .replace(/&quot;/g, "")
            .replace(/&#039;/g, "");
          expect(strippedEntities).not.toContain("&");

          // Decoding the entities must reproduce the original string
          expect(decodeEntities(escaped)).toEqual(str);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   3.2  Unit tests for escapeHtml edge cases
        Validates: Requirements 3.13
═══════════════════════════════════════════════════════════════ */
describe("escapeHtml — unit / edge-case tests", () => {
  it("empty string → empty string", () => {
    expect(escapeHtml("")).toBe("");
  });

  it("string with no special chars → unchanged", () => {
    expect(escapeHtml("hello world 123")).toBe("hello world 123");
  });

  it("& alone → &amp;", () => {
    expect(escapeHtml("&")).toBe("&amp;");
  });

  it("< alone → &lt;", () => {
    expect(escapeHtml("<")).toBe("&lt;");
  });

  it("> alone → &gt;", () => {
    expect(escapeHtml(">")).toBe("&gt;");
  });

  it('" alone → &quot;', () => {
    expect(escapeHtml('"')).toBe("&quot;");
  });

  it("' alone → &#039;", () => {
    expect(escapeHtml("'")).toBe("&#039;");
  });

  it("all five special characters mixed together are all escaped", () => {
    const input    = `&<>"'`;
    const expected = "&amp;&lt;&gt;&quot;&#039;";
    expect(escapeHtml(input)).toBe(expected);
  });
});

/* ═══════════════════════════════════════════════════════════════
   3.3  Property 4: userName localStorage round-trip
        Validates: Requirements 1.10, 1.11
═══════════════════════════════════════════════════════════════ */
describe("Property 4: userName localStorage round-trip", () => {
  // Feature: dashboard-todo-app, Property 4: userName round-trip

  beforeEach(() => {
    makeFreshLocalStorage();
  });

  it("storageSet then storageGet returns the original userName for any string value", () => {
    fc.assert(
      fc.property(
        fc.string(), // any string, including empty
        (value) => {
          // Use a fresh in-memory store for every generated value
          makeFreshLocalStorage();

          storageSet("userName", value);
          const retrieved = storageGet("userName", "");
          expect(retrieved).toEqual(value);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   3.4  Property 12: tasks localStorage round-trip
        Validates: Requirements 3.12
═══════════════════════════════════════════════════════════════ */
describe("Property 12: tasks localStorage round-trip", () => {
  // Feature: dashboard-todo-app, Property 12: tasks round-trip

  beforeEach(() => {
    makeFreshLocalStorage();
  });

  it("persisting a tasks array and reading it back produces a deeply equal array", () => {
    const taskArb = fc.record({
      id:   fc.integer(),
      text: fc.string(),
      done: fc.boolean(),
    });

    fc.assert(
      fc.property(
        fc.array(taskArb),
        (tasksArr) => {
          // Use a fresh in-memory store for every generated value
          makeFreshLocalStorage();

          storageSet("tasks", tasksArr);
          const retrieved = storageGet("tasks", []);
          expect(retrieved).toEqual(tasksArr);
        }
      ),
      { numRuns: 100 }
    );
  });
});
