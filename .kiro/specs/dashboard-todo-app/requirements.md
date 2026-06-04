# Requirements Document

## Introduction

A single-page kawaii/aesthetic dashboard web app built with HTML, CSS, and Vanilla JavaScript. The dashboard presents four interactive widgets — a Greeting/Clock section, a Focus Timer (Pomodoro), a To-Do List, and a Quick Links panel — inside rounded card widgets on a warm beige/cream background with pastel accent colours. All user data is persisted via the browser's `localStorage`. Three optional challenges are included: Light/Dark mode toggle, custom name in the greeting, and configurable Pomodoro duration.

---

## Glossary

- **App**: The single-page dashboard web application (`index.html` + `css/style.css` + `js/script.js`).
- **Dashboard**: The main layout grid containing all four widget cards.
- **Greeting Widget**: The centre-top card that displays the live clock, date, and personalised greeting.
- **Focus Timer**: The top-right card that implements a Pomodoro-style countdown with a circular progress ring.
- **Task List**: The left-column card that manages the user's to-do items.
- **Quick Links Panel**: The bottom card that manages user-saved bookmark shortcuts.
- **LocalStorage**: The browser-native `localStorage` API used for all data persistence.
- **Settings Popover**: The inline popover dialog triggered by the gear icon (⚙️) in the Focus Timer card.
- **Dark Mode**: An alternative visual theme applied via the `data-theme="dark"` attribute on the `<html>` element.
- **Task Item**: A single to-do entry consisting of a unique ID, text content, and a completion flag.
- **Link Item**: A single bookmark entry consisting of a unique ID, a display name, and a URL.

---

## Requirements

### Requirement 1 — Greeting Widget

**User Story:** As a user, I want to see a personalised greeting with the current time and date, so that I feel welcomed and immediately oriented.

#### Acceptance Criteria

1. THE App SHALL display the current local time in `HH:MM:SS` format, updating every second.
2. THE App SHALL display the current full date in a human-readable format (e.g., "Wednesday, 25 June 2025") beneath the clock.
3. WHEN the current local hour is between 05:00 and 11:59, THE Greeting Widget SHALL display the greeting prefix "Good morning".
4. WHEN the current local hour is between 12:00 and 16:59, THE Greeting Widget SHALL display the greeting prefix "Good afternoon".
5. WHEN the current local hour is between 17:00 and 20:59, THE Greeting Widget SHALL display the greeting prefix "Good evening".
6. WHEN the current local hour is between 21:00 and 04:59, THE Greeting Widget SHALL display the greeting prefix "Good night".
7. WHEN a custom name has been saved, THE Greeting Widget SHALL append the stored name to the greeting prefix (e.g., "Good morning, Rayya! 🌸").
8. IF no custom name is stored, THEN THE Greeting Widget SHALL display the greeting without a name suffix.
9. THE App SHALL provide a text input and a "Save" button that allow the user to set or update their custom name.
10. WHEN the user submits a name via the Save button or by pressing the Enter key, THE App SHALL persist the name to LocalStorage under the key `"userName"`.
11. WHEN the App initialises, THE Greeting Widget SHALL read any previously saved name from LocalStorage and pre-populate the name input field with that value.
12. WHEN the Save button is clicked and a name is saved, THE App SHALL briefly display a visual confirmation (e.g., button label changes to "✓") for at least 1 second before reverting.

---

### Requirement 2 — Focus Timer

**User Story:** As a user, I want a configurable countdown timer with a visual progress ring, so that I can manage focused work sessions using the Pomodoro technique.

#### Acceptance Criteria

1. THE Focus Timer SHALL display a circular SVG progress ring that visually represents the proportion of time remaining in the current session.
2. THE Focus Timer SHALL display the remaining time in `MM:SS` format inside the centre of the ring.
3. WHEN the user clicks the Start button and the timer is not already running, THE Focus Timer SHALL begin counting down from the current remaining time.
4. WHEN the user clicks the Pause button and the timer is running, THE Focus Timer SHALL stop decrementing and preserve the remaining time.
5. WHEN the user clicks the Reset button, THE Focus Timer SHALL stop counting, restore the remaining time to the full configured duration, and update the ring display accordingly.
6. WHEN the countdown reaches 00:00, THE Focus Timer SHALL stop automatically.
7. WHEN the countdown reaches 00:00 and the browser's Notification API permission is "granted", THE App SHALL display a browser notification with the message "Focus session complete! 🌸 Take a break."
8. WHEN the user clicks the Start button after the timer has reached 00:00, THE Focus Timer SHALL restart from the full configured duration.
9. THE App SHALL display a gear icon button (⚙️) in the Focus Timer card header that, when clicked, opens the Settings Popover.
10. WHEN the Settings Popover is open, THE App SHALL display a numeric input pre-filled with the current configured duration in whole minutes.
11. WHEN the user enters a whole number between 1 and 120 in the Settings Popover and clicks Apply, THE Focus Timer SHALL update the configured duration, reset the timer to the new duration, stop any running countdown, and persist the new duration to LocalStorage under the key `"timerDuration"`.
12. WHEN the user clicks Cancel or clicks outside the Settings Popover, THE App SHALL close the Settings Popover without changing the configured duration.
13. WHEN the App initialises, THE Focus Timer SHALL read any previously saved duration from LocalStorage and use that value as the starting duration; IF no value is stored, THEN THE Focus Timer SHALL default to 25 minutes.

---

### Requirement 3 — To-Do List

**User Story:** As a user, I want to manage a list of tasks that persists across page reloads, so that I can track what I need to accomplish each day.

#### Acceptance Criteria

1. THE App SHALL display a text input and an Add button that allow the user to enter a new task.
2. WHEN the user submits a non-empty task via the Add button or by pressing the Enter key, THE Task List SHALL append the new Task Item to the in-memory task array, persist the array to LocalStorage under the key `"tasks"`, clear the input field, and re-render the list.
3. THE App SHALL display a badge in the Task List card header showing the count of incomplete tasks in the format `"N left"`.
4. WHEN all tasks are marked as done, THE App SHALL update the badge to display `"all done ✓"`.
5. THE Task List SHALL render only Task Items whose `done` flag is `false` (incomplete tasks are visible; completed tasks are auto-hidden).
6. WHEN the user checks the checkbox on a Task Item, THE Task List SHALL set that item's `done` flag to `true`, persist the updated array to LocalStorage, and remove the item from the visible list.
7. THE Task List SHALL provide an Edit button (✏️) on each Task Item that, when clicked, replaces the task text with an inline text input pre-filled with the current task text.
8. WHEN the user confirms an inline edit via the Enter key or by removing focus from the edit input, THE Task List SHALL update the task text, persist the updated array to LocalStorage, and re-render the list; IF the edit input is empty on confirmation, THEN THE Task List SHALL discard the edit and restore the original text.
9. WHEN the user presses the Escape key while an inline edit input is focused, THE Task List SHALL discard the edit and re-render the list with the original text.
10. THE Task List SHALL provide a Delete button (🗑️) on each Task Item that, when clicked, removes that item from the task array, persists the updated array to LocalStorage, and re-renders the list.
11. WHEN the task array contains no incomplete tasks, THE Task List SHALL display an empty-state message (e.g., "No tasks yet — add one above 🌸").
12. WHEN the App initialises, THE Task List SHALL read the task array from LocalStorage and render all incomplete tasks.
13. THE App SHALL sanitise all task text before inserting it into the DOM to prevent cross-site scripting.

---

### Requirement 4 — Quick Links Panel

**User Story:** As a user, I want to save frequently visited URLs as named shortcut buttons, so that I can navigate to them quickly from the dashboard.

#### Acceptance Criteria

1. THE App SHALL display a name text input, a URL input, and an Add button that allow the user to save a new Link Item.
2. WHEN the user submits a non-empty name and URL via the Add button or by pressing the Enter key in either input, THE Quick Links Panel SHALL append the new Link Item to the in-memory links array, persist the array to LocalStorage under the key `"links"`, clear both inputs, and re-render the links grid.
3. WHEN a submitted URL does not begin with `http://` or `https://`, THE App SHALL prepend `"https://"` to the URL before persisting and rendering it.
4. THE Quick Links Panel SHALL render each Link Item as a clickable button-style chip that opens the corresponding URL in a new browser tab with `rel="noopener noreferrer"`.
5. THE Quick Links Panel SHALL render a delete control (✕) inside each link chip that, when clicked, removes the corresponding Link Item from the links array, persists the updated array to LocalStorage, and re-renders the panel.
6. WHEN the links array is empty, THE Quick Links Panel SHALL display an empty-state message (e.g., "No links yet — add one above 🔗").
7. WHEN the App initialises, THE Quick Links Panel SHALL read the links array from LocalStorage and render all saved Link Items.

---

### Requirement 5 — Light / Dark Mode Toggle

**User Story:** As a user, I want to switch between a warm light theme and a soft dark theme, so that I can use the dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL display a theme toggle button in the top-right corner of the page header.
2. THE App SHALL apply the light theme by default when no preference has been stored.
3. WHEN the browser reports a `prefers-color-scheme: dark` system preference and no theme has been explicitly saved, THE App SHALL apply the dark theme on initialisation.
4. WHEN the user clicks the theme toggle button while the light theme is active, THE App SHALL switch to the dark theme, update all CSS custom properties via the `data-theme="dark"` attribute on the `<html>` element, and persist the selection to LocalStorage under the key `"theme"`.
5. WHEN the user clicks the theme toggle button while the dark theme is active, THE App SHALL switch to the light theme, remove the `data-theme="dark"` attribute (or set it to `"light"`), and persist the selection to LocalStorage.
6. THE theme toggle button SHALL display a sun icon (☀️) when the dark theme is active and a moon icon (🌙) when the light theme is active.
7. WHEN the App initialises, THE App SHALL read the saved theme preference from LocalStorage and apply it before the page is rendered.

---

### Requirement 6 — Visual Design and Layout

**User Story:** As a user, I want the dashboard to have a kawaii/aesthetic appearance with a responsive layout, so that using the app feels delightful on any device.

#### Acceptance Criteria

1. THE App SHALL use a warm beige/cream background colour (`#fdf6ec` in light mode) and pastel accent colours (purple, pink, green, blue) defined as CSS custom properties.
2. THE App SHALL render all four widgets inside rounded card elements with a minimum border-radius of 16px and a subtle drop shadow.
3. THE App SHALL display decorative illustrative images (sticky note, leaf, flower, coffee, books) as fixed, pointer-events-disabled background elements.
4. THE App SHALL arrange the four widget cards in a three-column CSS Grid layout on viewports wider than 860px (Tasks spanning full height on the left, Greeting and Timer stacked in the centre-right, Quick Links spanning the bottom).
5. WHEN the viewport width is between 540px and 860px, THE App SHALL reflow the grid to a two-column layout with the Greeting card spanning both columns at the top.
6. WHEN the viewport width is 540px or narrower, THE App SHALL reflow the grid to a single-column layout with cards stacked vertically in the order: Greeting, Tasks, Timer, Quick Links.
7. THE App SHALL apply smooth CSS transitions (0.25 seconds) to background colour, text colour, border colour, and card background changes caused by theme switching.
8. THE App SHALL use a single external stylesheet (`css/style.css`) and a single external script (`js/script.js`) with no third-party libraries or frameworks.
