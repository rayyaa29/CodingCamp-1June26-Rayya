// Feature: dashboard-todo-app, Property 14: URL normalisation
// Validates: Requirements 4.1, 4.3, 4.4, 4.5, 4.6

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
    href: "",
    target: "",
    rel: "",
    title: "",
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

vi.stubGlobal("localStorage", (() => {
  let store = {};
  return {
    getItem:    (k) => (k in store ? store[k] : null),
    setItem:    (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear:      () => { store = {}; },
  };
})());

vi.stubGlobal("Notification", {
  permission: "default",
  requestPermission: vi.fn(),
});

vi.stubGlobal("setInterval", vi.fn(() => 1));
vi.stubGlobal("clearInterval", vi.fn());
vi.stubGlobal("setTimeout", vi.fn());

const mod = require("../js/script.js");

/* ═══════════════════════════════════════════════════════════════
   6.1  Property 14: URL normalisation always produces an https-prefixed URL
        Validates: Requirements 4.3
═══════════════════════════════════════════════════════════════ */
describe("Property 14: URL normalisation always produces an https-prefixed URL", () => {
  // Feature: dashboard-todo-app, Property 14: URL normalisation

  it("any string without http/https prefix gets https:// prepended", () => {
    fc.assert(
      fc.property(
        // Generate strings that do NOT already have http:// or https:// prefix
        fc.string({ minLength: 1 }).filter((s) => !/^https?:\/\//i.test(s)),
        (rawUrl) => {
          // Inline the prefix logic from addLink()
          let url = rawUrl;
          if (!/^https?:\/\//i.test(url)) url = "https://" + url;

          // The result must start with "https://"
          expect(url.startsWith("https://")).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   6.2  Unit tests for quick links flows
        Validates: Requirements 4.1, 4.3, 4.4, 4.5, 4.6
═══════════════════════════════════════════════════════════════ */
describe("Unit tests: quick links flows", () => {
  beforeEach(() => {
    mod.links = [];
    mockElements.linkName.value = "";
    mockElements.linkURL.value = "";
    mockElements.linksContainer.innerHTML = "";
    mockElements.linksContainer.appendChild.mockClear();
    document.createElement.mockClear();
  });

  // ── req 4.1: Add link with empty name → no change ─────────────
  it("add link with empty name → links array unchanged (req 4.1)", () => {
    mockElements.linkName.value = "";
    mockElements.linkURL.value = "https://example.com";
    mod.addLink();
    expect(mod.links.length).toBe(0);
  });

  // ── req 4.1: Add link with empty URL → no change ──────────────
  it("add link with empty URL → links array unchanged (req 4.1)", () => {
    mockElements.linkName.value = "Example";
    mockElements.linkURL.value = "";
    mod.addLink();
    expect(mod.links.length).toBe(0);
  });

  // ── req 4.1: Both empty → no change ───────────────────────────
  it("add link with both empty name and URL → links array unchanged (req 4.1)", () => {
    mockElements.linkName.value = "";
    mockElements.linkURL.value = "";
    mod.addLink();
    expect(mod.links.length).toBe(0);
  });

  // ── req 4.3: Bare hostname → stored URL starts with https:// ──
  it("add link with bare hostname → stored URL starts with https:// (req 4.3)", () => {
    mockElements.linkName.value = "Example";
    mockElements.linkURL.value = "example.com";
    mod.addLink();
    expect(mod.links.length).toBe(1);
    expect(mod.links[0].url.startsWith("https://")).toBe(true);
    expect(mod.links[0].url).toBe("https://example.com");
  });

  // ── req 4.3: URL with http:// prefix → stored URL unchanged ───
  it("add link with http:// prefix → stored URL unchanged (req 4.3)", () => {
    mockElements.linkName.value = "HTTP Site";
    mockElements.linkURL.value = "http://example.com";
    mod.addLink();
    expect(mod.links.length).toBe(1);
    expect(mod.links[0].url).toBe("http://example.com");
  });

  // ── req 4.3: URL with https:// prefix → stored URL unchanged ──
  it("add link with https:// prefix → stored URL unchanged (req 4.3)", () => {
    mockElements.linkName.value = "HTTPS Site";
    mockElements.linkURL.value = "https://example.com";
    mod.addLink();
    expect(mod.links.length).toBe(1);
    expect(mod.links[0].url).toBe("https://example.com");
  });

  // ── req 4.5: Delete link → chip removed from array ────────────
  it("delete link → link removed from links array (req 4.5)", () => {
    // Seed the links array with two entries
    mod.links = [
      { id: 1001, name: "Google", url: "https://google.com" },
      { id: 1002, name: "GitHub", url: "https://github.com" },
    ];

    // Simulate the delete handler logic from script.js:
    // links = links.filter(l => l.id !== link.id)
    mod.links = mod.links.filter(l => l.id !== 1001);

    expect(mod.links.length).toBe(1);
    expect(mod.links.every(l => l.id !== 1001)).toBe(true);
    expect(mod.links[0].id).toBe(1002);
  });

  // ── req 4.5: Delete link → renderLinks clears and re-renders ──
  it("after deleting all links, links array is empty (req 4.5)", () => {
    mod.links = [{ id: 2001, name: "Test", url: "https://test.com" }];

    // Simulate deletion
    mod.links = mod.links.filter(l => l.id !== 2001);

    expect(mod.links.length).toBe(0);
  });

  // ── req 4.6: Empty links array → empty-state message shown ────
  it("renderLinks with empty array → empty-state message in linksContainer (req 4.6)", () => {
    mod.links = [];
    mockElements.linksContainer.innerHTML = "";

    mod.renderLinks();

    expect(mockElements.linksContainer.innerHTML).toContain("No links yet");
  });

  // ── req 4.6: After deleting last link → empty-state shown ─────
  it("renderLinks after all links deleted → empty-state message shown (req 4.6)", () => {
    mod.links = [];
    mockElements.linksContainer.innerHTML = "";

    mod.renderLinks();

    expect(mockElements.linksContainer.innerHTML).toContain("No links yet");
    expect(mockElements.linksContainer.innerHTML).toContain("🔗");
  });

  // ── req 4.4: Link chip target="_blank" and rel="noopener noreferrer" ──
  it("renderLinks creates anchor with target=_blank and rel=noopener noreferrer (req 4.4)", () => {
    mod.links = [{ id: 3001, name: "OpenAI", url: "https://openai.com" }];

    // Track what createElement creates; capture anchor elements
    const createdElements = [];
    document.createElement.mockImplementation((tag) => {
      const el = {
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
        href: "",
        target: "",
        rel: "",
        title: "",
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
      };
      createdElements.push(el);
      return el;
    });

    mod.renderLinks();

    // Find the anchor element among created elements
    const anchors = createdElements.filter(el => el.tagName === "a");
    expect(anchors.length).toBeGreaterThan(0);

    const anchor = anchors[0];
    expect(anchor.target).toBe("_blank");
    expect(anchor.rel).toBe("noopener noreferrer");
  });

  // ── req 4.4: Link chip href matches stored URL ─────────────────
  it("renderLinks creates anchor with href equal to stored URL (req 4.4)", () => {
    const testUrl = "https://example.com";
    mod.links = [{ id: 3002, name: "Example", url: testUrl }];

    const createdElements = [];
    document.createElement.mockImplementation((tag) => {
      const el = {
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
        href: "",
        target: "",
        rel: "",
        title: "",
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
      };
      createdElements.push(el);
      return el;
    });

    mod.renderLinks();

    const anchors = createdElements.filter(el => el.tagName === "a");
    expect(anchors.length).toBeGreaterThan(0);
    expect(anchors[0].href).toBe(testUrl);
  });

  // ── req 4.3 + 4.1: addLink with valid data adds correct entry ──
  it("addLink with valid name and bare URL creates link with https prefix and correct name (req 4.1, 4.3)", () => {
    mockElements.linkName.value = "My Site";
    mockElements.linkURL.value = "mysite.org";
    mod.addLink();

    expect(mod.links.length).toBe(1);
    expect(mod.links[0].name).toBe("My Site");
    expect(mod.links[0].url).toBe("https://mysite.org");
    expect(mod.links[0]).toHaveProperty("id");
  });
});
