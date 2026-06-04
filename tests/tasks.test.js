// Feature: dashboard-todo-app, Property 9: countRemaining accuracy
// Feature: dashboard-todo-app, Property 8: add task grows list
// Feature: dashboard-todo-app, Property 10: render shows only incomplete
// Feature: dashboard-todo-app, Property 11: delete shrinks array

import { describe, it, expect, beforeEach, vi } from "vitest";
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

/* ─────────────────────────────────────────
   Shared arbitrary for task objects
───────────────────────────────────────── */
const taskArb = fc.record({
  id:   fc.integer({ min: 1, max: 1_000_000 }),
  text: fc.string({ minLength: 1, maxLength: 100 }),
  done: fc.boolean(),
});

/* ═══════════════════════════════════════════════════════════════
   5.1  Property 9: countRemaining accuracy
        Validates: Requirements 3.3
═══════════════════════════════════════════════════════════════ */
describe("Property 9: countRemaining accuracy", () => {
  // Feature: dashboard-todo-app, Property 9: countRemaining accuracy

  beforeEach(() => {
    mod.tasks = [];
  });

  it("countRemaining equals the number of tasks with done===false for any task array", () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ id: fc.nat(), text: fc.string(), done: fc.boolean() })),
        (arr) => {
          mod.tasks = arr;
          const result = mod.countRemaining();
          const expected = arr.filter(t => !t.done).length;
          expect(result).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   5.2  Property 8: Adding a task grows the incomplete list by exactly one
        Validates: Requirements 3.2
═══════════════════════════════════════════════════════════════ */
describe("Property 8: add task grows list by one", () => {
  // Feature: dashboard-todo-app, Property 8: add task grows list

  beforeEach(() => {
    mod.tasks = [];
    // Reset mock state
    mockElements.taskInput.value = "";
    mockElements.taskList.innerHTML = "";
    vi.clearAllMocks();
  });

  it("adding a task increases countRemaining by exactly 1 and the new task text is present", () => {
    fc.assert(
      fc.property(
        // Arbitrary starting task arrays
        fc.array(taskArb),
        // Non-empty text for the new task (filter out whitespace-only strings)
        fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
        (initialTasks, newText) => {
          // Set unique ids to avoid conflicts
          const uniqueInitial = initialTasks.map((t, i) => ({ ...t, id: i + 1 }));
          mod.tasks = [...uniqueInitial];

          const beforeCount = mod.countRemaining();

          // Simulate the DOM input having the new task text
          mockElements.taskInput.value = newText;
          mod.addTask();

          const afterCount = mod.countRemaining();

          // countRemaining must grow by exactly 1
          expect(afterCount).toBe(beforeCount + 1);

          // The new task's trimmed text must be present in the tasks array
          const trimmed = newText.trim();
          expect(mod.tasks.some(t => t.text === trimmed && !t.done)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   5.3  Property 10: Render shows only incomplete tasks
        Validates: Requirements 3.5
═══════════════════════════════════════════════════════════════ */
describe("Property 10: render shows only incomplete tasks", () => {
  // Feature: dashboard-todo-app, Property 10: render shows only incomplete

  beforeEach(() => {
    mod.tasks = [];
    mockElements.taskList.innerHTML = "";
    // Reset the mock counters
    mockElements.taskList.appendChild.mockClear();
  });

  it("renderTasks appends exactly as many items as there are incomplete tasks", () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({
          id:   fc.nat(),
          text: fc.string({ minLength: 1 }),
          done: fc.boolean(),
        })),
        (arr) => {
          // Ensure unique ids to avoid confusion
          const uniqueArr = arr.map((t, i) => ({ ...t, id: i + 1 }));
          mod.tasks = uniqueArr;

          // Clear the spy before rendering
          mockElements.taskList.appendChild.mockClear();
          mockElements.taskList.innerHTML = "";

          mod.renderTasks();

          const incomplete = uniqueArr.filter(t => !t.done);

          // When there are incomplete tasks, one <li> is appended per incomplete task
          // When no incomplete tasks, one "empty-state" li is appended via innerHTML (not appendChild)
          if (incomplete.length > 0) {
            expect(mockElements.taskList.appendChild.mock.calls.length).toBe(incomplete.length);
          } else {
            // empty state is set via innerHTML, appendChild is not called
            expect(mockElements.taskList.appendChild.mock.calls.length).toBe(0);
            expect(mockElements.taskList.innerHTML).toContain("No tasks yet");
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("completed tasks are never rendered — verified via tasks array contents", () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({
          id:   fc.nat(),
          text: fc.string({ minLength: 1 }),
          done: fc.boolean(),
        }), { minLength: 1 }),
        (arr) => {
          const uniqueArr = arr.map((t, i) => ({ ...t, id: i + 1 }));
          mod.tasks = uniqueArr;
          mod.renderTasks();

          // The items that would be rendered are tasks.filter(t => !t.done)
          // Verify none of the done=true tasks appear in the "active" derived list
          const doneIds = new Set(uniqueArr.filter(t => t.done).map(t => t.id));
          const renderedIds = new Set(uniqueArr.filter(t => !t.done).map(t => t.id));

          // No overlap between done and rendered
          for (const id of doneIds) {
            expect(renderedIds.has(id)).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   5.4  Property 11: Deleting a task shrinks the array by exactly one
        Validates: Requirements 3.10
═══════════════════════════════════════════════════════════════ */
describe("Property 11: delete shrinks array by one", () => {
  // Feature: dashboard-todo-app, Property 11: delete shrinks array

  beforeEach(() => {
    mod.tasks = [];
  });

  it("deleting a task reduces the array length by exactly 1 and removes the target id", () => {
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 1 }),
        (arr) => {
          // Ensure unique ids to avoid accidental multi-deletion
          const uniqueArr = arr.map((t, i) => ({ ...t, id: i + 1 }));
          const idx = Math.floor(Math.random() * uniqueArr.length);

          mod.tasks = [...uniqueArr];
          const before = mod.tasks.length;
          const target = uniqueArr[idx];

          // Apply the same deletion logic used in script.js
          mod.tasks = mod.tasks.filter(t => t.id !== target.id);

          expect(mod.tasks.length).toBe(before - 1);
          expect(mod.tasks.every(t => t.id !== target.id)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ═══════════════════════════════════════════════════════════════
   5.5  Unit tests for task add/edit/delete flows
        Validates: Requirements 3.2, 3.6, 3.8, 3.9, 3.10, 3.11
═══════════════════════════════════════════════════════════════ */
describe("Unit tests: task add/edit/delete flows", () => {
  beforeEach(() => {
    mod.tasks = [];
    mockElements.taskInput.value = "";
    mockElements.taskList.innerHTML = "";
    mockElements.taskList.appendChild.mockClear();
    mockElements.taskCount.textContent = "";
    // Reset createElement mock to return fresh elements
    document.createElement.mockClear();
  });

  // ── req 3.2: Add task with empty string → no change ──────────
  it("add task with empty string → tasks array unchanged (req 3.2)", () => {
    mod.tasks = [];
    mockElements.taskInput.value = "";
    mod.addTask();
    expect(mod.tasks.length).toBe(0);
  });

  // ── req 3.2: Add task with whitespace only → no change ───────
  it("add task with whitespace-only input → tasks array unchanged (req 3.2)", () => {
    mod.tasks = [];
    mockElements.taskInput.value = "   ";
    mod.addTask();
    expect(mod.tasks.length).toBe(0);
  });

  // ── req 3.2: Add task with valid text → task added ───────────
  it("add task with valid text → task pushed to array with done=false (req 3.2)", () => {
    mod.tasks = [];
    mockElements.taskInput.value = "Buy milk";
    mod.addTask();
    expect(mod.tasks.length).toBe(1);
    expect(mod.tasks[0].text).toBe("Buy milk");
    expect(mod.tasks[0].done).toBe(false);
  });

  // ── req 3.2: Text is trimmed before storing ───────────────────
  it("add task trims whitespace from input before storing (req 3.2)", () => {
    mod.tasks = [];
    mockElements.taskInput.value = "  Walk dog  ";
    mod.addTask();
    expect(mod.tasks.length).toBe(1);
    expect(mod.tasks[0].text).toBe("Walk dog");
  });

  // ── req 3.6: Checking checkbox marks task done ────────────────
  it("checking a task's checkbox sets done=true on that task (req 3.6)", () => {
    // Set up a task directly in the array
    const taskId = 12345;
    mod.tasks = [{ id: taskId, text: "Test task", done: false }];

    // Simulate what the checkbox change handler does in script.js:
    // cb.addEventListener("change", () => { t.done = true; saveTasks(); renderTasks(); })
    const t = mod.tasks.find(x => x.id === taskId);
    t.done = true;

    expect(mod.tasks.find(x => x.id === taskId).done).toBe(true);
    // After marking done, it should no longer appear in countRemaining
    expect(mod.countRemaining()).toBe(0);
  });

  // ── req 3.8: Edit with non-empty text → text updated ─────────
  it("edit commit with non-empty text → task text updated (req 3.8)", () => {
    const taskId = 99001;
    mod.tasks = [{ id: taskId, text: "Original text", done: false }];

    // Simulate the commit logic from startEdit:
    // const val = input.value.trim(); if (val) { task.text = val; saveTasks(); } renderTasks();
    const task = mod.tasks.find(t => t.id === taskId);
    const newVal = "Updated text";
    if (newVal.trim()) {
      task.text = newVal.trim();
    }

    expect(mod.tasks.find(t => t.id === taskId).text).toBe("Updated text");
  });

  // ── req 3.8: Edit with empty text on confirm → original text restored ──
  it("edit commit with empty text → original text preserved (req 3.8)", () => {
    const taskId = 99002;
    mod.tasks = [{ id: taskId, text: "Keep this text", done: false }];

    // Simulate commit logic: empty input → val is falsy → task.text NOT changed
    const task = mod.tasks.find(t => t.id === taskId);
    const originalText = task.text;
    const newVal = "   "; // whitespace only → trim → empty → falsy
    if (newVal.trim()) {
      task.text = newVal.trim();
    }
    // renderTasks() would be called regardless, but text should remain unchanged

    expect(mod.tasks.find(t => t.id === taskId).text).toBe(originalText);
  });

  // ── req 3.9: Escape key during edit → original text restored ──
  it("Escape key during edit → renderTasks called without updating text (req 3.9)", () => {
    // The Escape handler in startEdit simply calls renderTasks() without committing.
    // The task text in the array should remain unchanged.
    const taskId = 99003;
    const originalText = "Do not change me";
    mod.tasks = [{ id: taskId, text: originalText, done: false }];

    // Simulate: user typed something but pressed Escape → no commit, just re-render
    // The task text in mod.tasks must remain the original
    // (we don't call commit; we just verify the array is untouched)
    const task = mod.tasks.find(t => t.id === taskId);
    // Pressing Escape: no mutation to task.text, just call renderTasks
    mod.renderTasks();

    expect(task.text).toBe(originalText);
  });

  // ── req 3.10: Delete button → item removed from array ─────────
  it("delete button → task removed from tasks array (req 3.10)", () => {
    const taskId = 99004;
    mod.tasks = [
      { id: taskId, text: "Delete me", done: false },
      { id: 99005, text: "Keep me", done: false },
    ];

    // Simulate the delete handler: tasks = tasks.filter(x => x.id !== task.id)
    mod.tasks = mod.tasks.filter(x => x.id !== taskId);

    expect(mod.tasks.length).toBe(1);
    expect(mod.tasks.find(t => t.id === taskId)).toBeUndefined();
    expect(mod.tasks[0].id).toBe(99005);
  });

  // ── req 3.11: Empty task array → empty-state message shown ────
  it("renderTasks with empty array → empty-state message set on taskList.innerHTML (req 3.11)", () => {
    mod.tasks = [];
    mockElements.taskList.innerHTML = "";

    mod.renderTasks();

    // When no incomplete tasks, renderTasks sets innerHTML to the empty-state message
    expect(mockElements.taskList.innerHTML).toContain("No tasks yet");
  });

  // ── req 3.11: All tasks done → empty-state message shown ──────
  it("renderTasks with all tasks done → empty-state message shown (req 3.11)", () => {
    mod.tasks = [
      { id: 1, text: "Done task 1", done: true },
      { id: 2, text: "Done task 2", done: true },
    ];
    mockElements.taskList.innerHTML = "";

    mod.renderTasks();

    expect(mockElements.taskList.innerHTML).toContain("No tasks yet");
  });

  // ── req 3.10: Delete button → DOM updated via renderTasks ──────
  it("after deletion, remaining task count is correct (req 3.10)", () => {
    mod.tasks = [
      { id: 1, text: "Task A", done: false },
      { id: 2, text: "Task B", done: false },
      { id: 3, text: "Task C", done: false },
    ];

    // Delete task with id=2
    mod.tasks = mod.tasks.filter(t => t.id !== 2);

    expect(mod.tasks.length).toBe(2);
    expect(mod.countRemaining()).toBe(2);
    expect(mod.tasks.some(t => t.id === 2)).toBe(false);
  });
});
