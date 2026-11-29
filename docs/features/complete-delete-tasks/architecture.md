# Complete and delete tasks architecture r1

Requirements r1 in [issue #4](https://github.com/DuduRPP/todo-lab/issues/4). Review with [test specification r1](test-spec.md). Base commit `787d83d7c31675de99a1a97470293b0adeb0bbad`.

```mermaid
flowchart LR
    Checkbox["Task checkbox"] -->|ID and checked state| App["App builds the next ordered list"]
    Delete["Row Delete button"] --> Prompt["TaskList asks for confirmation by ID"]
    Prompt -->|Cancel| Row["Row stays visible"]
    Prompt -->|Confirm with ID| App
    App --> Storage["taskStorage writes the list to localStorage"]
    Storage -->|Success| List["App publishes the saved list"]
    Storage -->|Failure| Retry["TaskList reports the error at the action and allows retry"]
```

## Ownership and behavior

- `App` owns the ordered list. Update completion by ID in place. Remove only the confirmed ID. Use one synchronous list write, then publish the new React state when it succeeds. The existing composer uses the same save order and continues to prepend new open tasks.
- `TaskList` renders a controlled native checkbox with the title as its accessible label. Checked state and a strike-through distinguish completed tasks. Keep the checkbox and Delete button available on every row. Give Delete and confirmation controls accessible names that identify their actions and task.
- Show one inline confirmation in the selected row with a permanent-deletion message and explicit Cancel and Delete task buttons. Track the pending ID. Opening another confirmation replaces the previous one. Opening or cancelling a confirmation performs zero writes. Escape also cancels while focus is in the confirmation.
- Focus Cancel when the confirmation opens. Return focus to the row's Delete button on cancellation. On successful deletion, focus the next row's Delete button, the previous row's button if the deleted row was last, or the composer field if the list is empty.
- If storage throws, keep the displayed list and the last saved records intact. Announce an action-specific error at the row. Retry completion by using the checkbox again. Keep a failed deletion's confirmation open so the user can confirm again or cancel. Clear feedback for the failed action when it succeeds or the confirmation is dismissed.
- Preserve the existing empty state and read retry. Use the current list styling as the starting point. Keep long titles, controls, confirmation, and errors readable in the same column at narrow widths.

## Application impact

- `taskStorage` owns the persisted format. Keep `todo-lab.tasks.v1` and add a boolean `completed` to the in-memory task and each newly written record. On read, default an absent field to `false` and reject a present non-boolean value through the existing invalid-list path. Reading performs zero writes. Keep title and ID validation and stored order.
- This design extends the task record described in the [Create Task architecture](../create-task/architecture.md). This feature document records the extension. A shared architecture edit would require ownership from the main coordinator.
- Update the root and client README sections that describe task actions and browser storage.

## Implementation order

1. Add backward-compatible storage, completion and reopening, and write-failure recovery for the checkbox.
2. Add confirmed deletion and its recovery, keyboard focus, list styling, and README updates.

Follow the [test-first sequence](test-spec.md#test-first-sequence).
