# Complete and delete tasks architecture r2

Requirements r1 in [issue #4](https://github.com/DuduRPP/todo-lab/issues/4). Review with [test specification r2](test-spec.md). This revision incorporates maintainer feedback on the controls and confirmation in [PR #5](https://github.com/DuduRPP/todo-lab/pull/5) at `ccb8780`.

```mermaid
flowchart LR
    Checkbox["Task checkbox"] -->|ID and checked state| App["App builds the next ordered list"]
    Delete["Row × button"] --> Prompt["Modal confirms deletion by ID"]
    Prompt -->|Cancel| Row["Row stays visible"]
    Prompt -->|Confirm with ID| App
    App --> Storage["taskStorage writes the list to localStorage"]
    Storage -->|Success| List["App publishes the saved list"]
    Storage -->|Failure| Retry["The row or dialog announces the error and allows retry"]
```

## Ownership and behavior

- `App` owns the ordered list. Update completion by ID in place. Remove only the confirmed ID. Use one synchronous list write, then publish the new React state when it succeeds. The existing composer uses the same save order and continues to prepend new open tasks.
- Use a compact square `+` submit button alongside the title field at desktop and narrow widths. Give it the accessible name “Add task” and preserve Enter submission. Use a quieter square `×` button at the end of each row with the accessible name “Delete” followed by the task title. Keep visible focus and 44 px touch targets for both icons.
- `TaskList` renders a controlled native checkbox with the title as its accessible label. Checked state and a strike-through distinguish completed tasks. Keep both row controls available for open and completed tasks.
- Show one centered native modal dialog above the list with the heading “Delete task?”, the selected task title, and “Cancel” and “Delete permanently” buttons. Associate the heading and task title with the dialog for assistive technology. Track the pending task by ID. Use the modal to keep focus inside and block interaction with the list while the dialog is open. Opening or cancelling performs zero writes. Escape cancels.
- Focus Cancel when the confirmation opens. Return focus to the row's Delete button on cancellation. On successful deletion, focus the next row's Delete button, the previous row's button if the deleted row was last, or the composer field if the list is empty.
- If storage throws, keep the displayed list and the last saved records intact. Announce a completion error at the row and retry through the checkbox. For failed deletion, announce “Couldn't delete. Try again.” inside the dialog and keep both actions available. Clear feedback when the action succeeds or the dialog closes.
- Keep long titles wrapped in the list and in the dialog. Constrain the dialog to the viewport, with scrolling if required, and keep its actions reachable at narrow widths.

## Application impact

- `taskStorage` owns the persisted format. Keep `todo-lab.tasks.v1` and add a boolean `completed` to the in-memory task and each newly written record. On read, default an absent field to `false` and reject a present non-boolean value through the existing invalid-list path. Reading performs zero writes. Keep title and ID validation and stored order.
- This design extends the task record described in the [Create Task architecture](../create-task/architecture.md). This feature document records the extension. A shared architecture edit would require ownership from the main coordinator.
- Update the root and client README sections that describe task actions and browser storage.

## Implementation order

1. Update the composer and row buttons and move confirmation to the dialog. Carry forward the task storage, cancellation, focus, and retry contracts.
2. Verify the new controls in the Orca browser and refresh the review screenshots.

Follow the [test-first sequence](test-spec.md#test-first-sequence).
