# Complete and delete tasks test specification r2

Requirements r1 in [issue #4](https://github.com/DuduRPP/todo-lab/issues/4). Review with [architecture r2](architecture.md).

## Scenarios

| Criterion | Setup | Action | Expected outcome | Owning test |
| --- | --- | --- | --- | --- |
| AC-1, AC-5 | Render an ordered list with at least three rows, including duplicate titles with distinct IDs. | Check one duplicate with a mouse and reopen it with Space while focused. | Only that checkbox changes state. The completed row has distinct styling and stays in place through both actions. The checkbox exposes the title and checked state. | App integration |
| AC-2, AC-5 | Render open and completed tasks, including a duplicate-title pair. | Open the × button by keyboard for the completed duplicate and activate Cancel. Repeat with Escape in Orca. | A named modal shows the selected title and offers Cancel and Delete permanently. Cancel receives focus on open. Both cancellation paths restore focus to ×, preserve order and checked state, and perform zero writes. | App integration and Orca |
| AC-2, AC-3, AC-5 | Render open and completed tasks with duplicate titles and other rows. | Confirm by mouse on a completed duplicate and by keyboard on an open task. Remount after deletion. | Only the chosen IDs disappear and stay absent. Surviving state and order persist. Focus moves to an adjacent row or to the title field when the last task is deleted. The empty list displays “No tasks yet” after deletion and remount. | App integration |
| AC-3 | Seed legacy records. Create a task through the composer, then complete and reopen a task with a remount after each action. | Inspect the new and legacy rows, then check, remount, uncheck, and remount. | Legacy and new tasks start unchecked. Both changes survive remount in the same row position. Creation still prepends the task and resets composer focus. | App integration |
| AC-3 | Seed a mixed array with omitted, true, and false completion values. Also exercise invalid completion values. | Read. Write and read the valid list. | Legacy records load open with zero writes on read. Boolean states, IDs, titles, and order round-trip. Present non-boolean completion data triggers the invalid-list path and preserves the original bytes. | Storage tests |
| AC-4 | Seed distinct IDs and make the next `setItem` throw once. Exercise a completion, a reopening, and a confirmed deletion. | Attempt the action, inspect the list and storage, then retry the same action. | An alert explains the failure. The visible order, checkbox state, and exact stored bytes are preserved. A failed deletion keeps the confirmation available. Retry applies only the intended change, clears the error, and survives remount. | App integration |
| Control design, AC-5 | Render the composer and a task. | Inspect the + and × controls. Submit with + and with Enter. Open deletion and tab in both directions. | The icons have accessible action names and visible focus. Both add paths work. Focus stays within the modal and background controls are inactive while it is open. | App integration and Orca |

## Boundaries and fixtures

- App integration scenarios belong in `client/src/App.test.tsx`. Use the real `App` and `taskStorage` with jsdom localStorage. Use user-event and accessible role queries scoped to list rows. Use IDs in storage fixtures and assertions to check which duplicate changed.
- Storage scenarios belong in `client/src/taskStorage.test.ts`. Test through `readTasks` and `writeTasks`. Spy on the storage boundary for exceptions. Assert zero or one write where it is part of the contract.
- Keep existing creation, read failure, validation, and ordering coverage. Update existing expectations to query task titles and checkbox state through the new controls and account for the persisted completion field.
- Exercise app-owned behavior in integration tests, supplying a narrow dialog API double only if jsdom lacks the needed method. Verify native modal focus containment, background inertness, and Escape in Orca.

## Test-first sequence

1. Update focused App tests for the accessible icon controls and named dialog. Expect the old text buttons and inline confirmation to fail those checks.
2. Pass the full client suite, then verify modal behavior and responsive styling in the browser.

## Exploratory and automated verification

- From `client/` with Node 26 and npm registry access for the lockfile dependencies, run `npm ci`, `npm test`, `npm run lint`, and `npm run build`. The existing [Client checks workflow](../../../.github/workflows/client-checks.yml) runs all four on PRs. Verify the current PR head's checks before marking it ready.
- Run the client dev server from `client/` with `npm run dev` and open the reported URL in the Orca browser. Use sample tasks and a legacy fixture on that origin. Check and reopen with Space, reload after each change, and verify order. Cancel once with the Cancel button and once with Escape. Confirm deletion of an open and a completed task, including one duplicate title. Reload and verify the surviving tasks and the final empty state.
- At desktop and narrow widths, check the 44 px icon targets, the input and + button on one line, and wrapping of long titles in rows and the centered dialog. Verify Tab and Shift+Tab stay inside the dialog and Escape restores focus. Capture the icon controls and active modal for review.
- Simulate a one-shot storage write failure with a temporary page-local test stub in the development browser where available. Exercise both completion and confirmed deletion, check that the list stays intact and that retry works, then restore normal storage behavior. Use the App integration cases to verify exact stored bytes and retry for both operations.
