# Implementation Plan: Dashboard To-Do App — Test Suite

## Overview

The core app (HTML, CSS, JS) is already implemented. This plan covers the remaining work:
setting up the test infrastructure, verifying the implementation matches all requirements,
patching the one known gap (Notification permission request), and writing the full test suite
of 16 property-based tests and all unit/example tests across six test files.

All code is Vanilla JavaScript. Tests run with **Vitest** + **fast-check**.

---

## Tasks

- [x] 1. Set up test infrastructure
  - [x] 1.1 Initialise Vitest and fast-check
    - Create `package.json` with `vitest` and `fast-check` as dev dependencies (exact versions)
    - Add a `vitest.config.js` (or inline config in `package.json`) that sets the test environment to `jsdom` so DOM APIs are available
    - Add `"test": "vitest --run"` script to `package.json`
    - Create the `tests/` directory and an empty placeholder so the folder is committed
    - _Requirements: 6.8 (no third-party runtime libraries — test tools are dev-only)_

  - [x] 1.2 Export pure functions and module state for testability
    - Wrap the bottom of `js/script.js` in a conditional export block so pure functions (`escapeHtml`, `getGreeting`, `formatTime`) and logic helpers (`storageGet`, `storageSet`, `countRemaining`) are accessible to the test runner without changing runtime behaviour
    - Pattern: `if (typeof module !== "undefined") { module.exports = { ... }; }`
    - Also export `applyTheme`, `addTask`, `addLink`, the in-memory `tasks` and `links` arrays, and the timer-related variables (`timerDuration`, `timeLeft`, `isRunning`, `stopTimer`)
    - _Requirements: (enables all test tasks below)_

- [x] 2. Patch the Notification permission gap
  - [x] 2.1 Add Notification.requestPermission() call on app init
    - In `js/script.js`, inside the Focus Timer section, add a call to `Notification.requestPermission()` after the timer's DOM references are set up, guarded by `if (typeof Notification !== "undefined" && Notification.permission === "default")`
    - This satisfies Requirement 2.7: the app must be able to display a notification when the session ends, which requires permission to have been granted — requesting it on init is the standard pattern
    - _Requirements: 2.7_

- [x] 3. Write utility tests (`tests/utils.test.js`)
  - [x] 3.1 Write property test for escapeHtml sanitisation
    - **Property 13: escapeHtml removes all raw HTML-special characters**
    - Use `fc.string()` with the full unicode range; assert that the result contains none of the raw characters `& < > " '` and that HTML-decoding the output reproduces the original
    - `// Feature: dashboard-todo-app, Property 13: escapeHtml sanitises`
    - _Requirements: 3.13_

  - [x] 3.2 Write unit tests for escapeHtml edge cases
    - Test empty string → empty string
    - Test string with no special chars → unchanged
    - Test each of the five special characters individually
    - Test string with all five characters mixed together
    - _Requirements: 3.13_

  - [x] 3.3 Write property test for storageGet/storageSet userName round-trip
    - **Property 4: userName localStorage round-trip**
    - Use `fc.string()` (any string including empty); call `storageSet("userName", value)` then `storageGet("userName", "")` and assert equality
    - Mock `localStorage` with a simple in-memory object inside each test
    - `// Feature: dashboard-todo-app, Property 4: userName round-trip`
    - _Requirements: 1.10, 1.11_

  - [x] 3.4 Write property test for storageGet/storageSet tasks round-trip
    - **Property 12: tasks localStorage round-trip**
    - Use `fc.array(fc.record({ id: fc.integer(), text: fc.string(), done: fc.boolean() }))`
    - Assert deep equality between persisted and retrieved array
    - `// Feature: dashboard-todo-app, Property 12: tasks round-trip`
    - _Requirements: 3.12_

- [x] 4. Write greeting and clock tests (`tests/greeting.test.js`)
  - [x] 4.1 Write property test for greeting hour coverage
    - **Property 2: Greeting prefix covers all hours exactly**
    - Use `fc.integer({ min: 0, max: 23 })`; assert result is one of the four valid strings; assert boundary values (0, 4, 5, 11, 12, 16, 17, 20, 21, 23) hit the expected bucket
    - `// Feature: dashboard-todo-app, Property 2: greeting covers all hours`
    - _Requirements: 1.3, 1.4, 1.5, 1.6_

  - [x] 4.2 Write unit tests for getGreeting boundaries
    - Explicit test for each boundary hour: 0→night, 4→night, 5→morning, 11→morning, 12→afternoon, 16→afternoon, 17→evening, 20→evening, 21→night, 23→night
    - _Requirements: 1.3, 1.4, 1.5, 1.6_

  - [x] 4.3 Write property test for greeting includes name
    - **Property 3: Greeting includes name when name is non-empty**
    - Use `fc.string({ minLength: 1 })`; mock `greetingEl` with a stub `{ textContent: "" }`; call `updateGreeting()` with the generated name; assert the result contains the name as a substring
    - `// Feature: dashboard-todo-app, Property 3: greeting includes name`
    - _Requirements: 1.7_

  - [x] 4.4 Write unit tests for greeting with and without name
    - Test no name → greeting ends with "! 🌸" and no comma
    - Test name "Rayya" → greeting contains ", Rayya! 🌸"
    - _Requirements: 1.7, 1.8_

  - [x] 4.5 Write property test for clock HH:MM:SS validity
    - **Property 1: Clock display is always valid HH:MM:SS**
    - Use `fc.record({ h: fc.integer({ min: 0, max: 23 }), m: fc.integer({ min: 0, max: 59 }), s: fc.integer({ min: 0, max: 59 }) })`
    - Reconstruct the clock string using the same padding logic from `updateClock()` and assert it matches `/^\d{2}:\d{2}:\d{2}$/` and each segment is in valid range
    - `// Feature: dashboard-todo-app, Property 1: clock HH:MM:SS validity`
    - _Requirements: 1.1_

  - [x] 4.6 Write unit tests for save-name button confirmation feedback
    - Mock `setTimeout`; click the save button; assert `textContent` changes to "✓"; advance fake timer by 1200ms; assert it reverts to "Save"
    - _Requirements: 1.12_

- [x] 5. Write task tests (`tests/tasks.test.js`)
  - [x] 5.1 Write property test for countRemaining accuracy
    - **Property 9: countRemaining equals the number of tasks with done===false**
    - Use `fc.array(fc.record({ id: fc.nat(), text: fc.string(), done: fc.boolean() }))`; set the module's `tasks` array to the generated value; call `countRemaining()`; assert it equals `arr.filter(t => !t.done).length`
    - `// Feature: dashboard-todo-app, Property 9: countRemaining accuracy`
    - _Requirements: 3.3_

  - [x] 5.2 Write property test for add task grows list by one
    - **Property 8: Adding a task grows the incomplete list by exactly one**
    - Use `fc.string({ minLength: 1 })` for the task text; start from an arbitrary task array state; call `addTask()` with that text; assert `countRemaining()` increased by exactly 1 and the new task's trimmed text is present
    - Mock DOM for `taskInput`, `taskList`, `taskCount` elements
    - `// Feature: dashboard-todo-app, Property 8: add task grows list`
    - _Requirements: 3.2_

  - [x] 5.3 Write property test for render shows only incomplete tasks
    - **Property 10: Render shows only incomplete tasks**
    - Use `fc.array(fc.record({ id: fc.nat(), text: fc.string({ minLength: 1 }), done: fc.boolean() }))`; call `renderTasks()`; assert the rendered list item count equals `arr.filter(t => !t.done).length`; assert no task with `done === true` appears in the DOM
    - `// Feature: dashboard-todo-app, Property 10: render shows only incomplete`
    - _Requirements: 3.5_

  - [x] 5.4 Write property test for delete task shrinks array by one
    - **Property 11: Deleting a task shrinks the array by exactly one**
    - Use `fc.array(taskArb, { minLength: 1 })`; pick a random index; delete that task; assert `tasks.length` decreased by 1 and no task with that `id` remains
    - `// Feature: dashboard-todo-app, Property 11: delete shrinks array`
    - _Requirements: 3.10_

  - [x] 5.5 Write unit tests for task add/edit/delete flows
    - Add task with empty string → no change (req 3.2)
    - Add task with whitespace only → no change
    - Check checkbox → task removed from rendered list (req 3.6)
    - Edit with non-empty text → text updated and persisted (req 3.8)
    - Edit with empty text on confirm → original text restored (req 3.8)
    - Escape key during edit → original text restored (req 3.9)
    - Delete button → item removed from array and DOM (req 3.10)
    - Empty task array → empty-state message shown (req 3.11)
    - _Requirements: 3.2, 3.6, 3.8, 3.9, 3.10, 3.11_

- [x] 6. Write quick links tests (`tests/links.test.js`)
  - [x] 6.1 Write property test for URL normalisation
    - **Property 14: URL normalisation always produces an https-prefixed URL**
    - Use `fc.string({ minLength: 1 }).filter(s => !/^https?:\/\//i.test(s))`; pass through the prefix logic extracted from `addLink()`; assert the result starts with `"https://"`
    - `// Feature: dashboard-todo-app, Property 14: URL normalisation`
    - _Requirements: 4.3_

  - [x] 6.2 Write unit tests for quick links flows
    - Add link with empty name → no change (req 4.1)
    - Add link with empty URL → no change (req 4.1)
    - Add link with bare hostname → stored URL starts with `https://` (req 4.3)
    - Add link with `http://` prefix → stored URL unchanged (req 4.3)
    - Delete link → chip removed from DOM and array (req 4.5)
    - Empty links array → empty-state message shown (req 4.6)
    - Link chip `target="_blank"` and `rel="noopener noreferrer"` (req 4.4)
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 4.6_

- [x] 7. Write timer tests (`tests/timer.test.js`)
  - [x] 7.1 Write property test for formatTime MM:SS validity
    - **Property 5: formatTime produces valid MM:SS for all valid durations**
    - Use `fc.integer({ min: 0, max: 7200 })`; assert result matches `/^\d{2}:\d{2}$/`; assert minutes equals `Math.floor(secs / 60)` zero-padded, seconds equals `secs % 60` zero-padded
    - `// Feature: dashboard-todo-app, Property 5: formatTime MM:SS validity`
    - _Requirements: 2.2_

  - [x] 7.2 Write property test for timer reset restores full duration
    - **Property 6: Timer reset restores full duration regardless of state**
    - Use `fc.record({ timerDuration: fc.integer({ min: 60, max: 7200 }), timeLeft: fc.integer({ min: 0, max: 7200 }), isRunning: fc.boolean() })`; set module state; trigger reset logic; assert `timeLeft === timerDuration` and `isRunning === false`
    - `// Feature: dashboard-todo-app, Property 6: timer reset restores duration`
    - _Requirements: 2.5_

  - [x] 7.3 Write property test for timerDuration round-trip
    - **Property 7: timerDuration localStorage round-trip**
    - Use `fc.integer({ min: 1, max: 120 })`; call `storageSet("timerDuration", mins)` then `storageGet("timerDuration", 25)`; assert equality
    - `// Feature: dashboard-todo-app, Property 7: timerDuration round-trip`
    - _Requirements: 2.13_

  - [x] 7.4 Write unit tests for timer state machine
    - Start from idle → `isRunning` becomes true, interval started (req 2.3)
    - Pause while running → `isRunning` becomes false, `timeLeft` preserved (req 2.4)
    - Reset while running → stops, `timeLeft` = `timerDuration` (req 2.5)
    - Timer reaches zero → stops automatically, `timeLeft === 0` (req 2.6)
    - Start after reaching zero → `timeLeft` reset to `timerDuration` before counting (req 2.8)
    - Double-start guard → calling start twice does not create two intervals (req 2.3)
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.8_

  - [x] 7.5 Write unit tests for popover open/close/apply/cancel
    - Gear icon click → popover becomes visible (req 2.9)
    - Popover input pre-filled with current duration in minutes (req 2.10)
    - Apply with valid value (1–120) → duration updated, timer reset, popover closes (req 2.11)
    - Apply with invalid value (0 or 121) → popover stays open, duration unchanged (req 2.11)
    - Cancel button → popover closes, duration unchanged (req 2.12)
    - Click outside popover → popover closes, duration unchanged (req 2.12)
    - _Requirements: 2.9, 2.10, 2.11, 2.12_

  - [x] 7.6 Write unit test for Notification API call at session end
    - Mock `Notification` with `permission: "granted"` and a spy constructor; run the timer to zero; assert `Notification` constructor was called with the expected message "Focus session complete! 🌸 Take a break."
    - Assert no notification is attempted when `permission !== "granted"`
    - _Requirements: 2.7_

- [x] 8. Write theme tests (`tests/theme.test.js`)
  - [x] 8.1 Write property test for theme toggle involution
    - **Property 15: Theme toggle is an involution**
    - Use `fc.constantFrom("light", "dark")`; mock `document.documentElement` with a stub; apply `applyTheme(initial)`, then toggle twice; assert `data-theme` attribute and `localStorage["theme"]` equal the initial value
    - `// Feature: dashboard-todo-app, Property 15: theme toggle involution`
    - _Requirements: 5.4, 5.5_

  - [x] 8.2 Write property test for theme localStorage round-trip
    - **Property 16: Theme localStorage round-trip**
    - Use `fc.constantFrom("light", "dark")`; call `applyTheme(theme)` then `storageGet("theme", null)`; assert equality
    - `// Feature: dashboard-todo-app, Property 16: theme round-trip`
    - _Requirements: 5.7_

  - [x] 8.3 Write unit tests for theme initialisation and icon swap
    - No saved theme, dark system preference → dark theme applied on init (req 5.3)
    - Saved `"light"` theme → light theme applied regardless of system preference (req 5.2)
    - Saved `"dark"` theme → dark theme applied (req 5.7)
    - Light theme active → toggle button shows 🌙 icon (req 5.6)
    - Dark theme active → toggle button shows ☀️ icon (req 5.6)
    - _Requirements: 5.2, 5.3, 5.6, 5.7_

- [x] 9. Checkpoint — Verify all tests pass
  - Run `npm test` (which runs `vitest --run`); all 16 property tests and all unit tests must pass with zero failures.
  - Review any failing test to determine if it reveals a bug in the implementation or a gap in the test itself.
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- The one confirmed implementation gap (missing `Notification.requestPermission()` call) is patched in task 2.1 before the test suite exercises it
- Property tests run a minimum of 100 iterations each by default in fast-check
- `vitest --run` (non-watch mode) is used in the test script so it exits cleanly in CI
- The conditional `module.exports` block in task 1.2 is the standard pattern for making browser scripts testable without a bundler; it does not affect runtime behaviour in the browser

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1"] },
    { "id": 2, "tasks": ["3.1", "3.3", "3.4", "4.1", "4.3", "4.5", "5.1", "5.2", "5.3", "5.4", "6.1", "7.1", "7.2", "7.3", "8.1", "8.2"] },
    { "id": 3, "tasks": ["3.2", "4.2", "4.4", "4.6", "5.5", "6.2", "7.4", "7.5", "7.6", "8.3"] }
  ]
}
```
