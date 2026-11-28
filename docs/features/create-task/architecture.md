# Create Task architecture r1

Requirements r1 in [issue #1](https://github.com/DuduRPP/todo-lab-client/issues/1). Review with [test specification r1](test-spec.md).

```mermaid
flowchart LR
    Start["App loads"] --> Read["Task storage reads and validates the list"]
    Read -->|Success| List["App displays tasks in stored order"]
    Read -->|Failure| Unavailable["App explains the read failure and offers retry"]
    Form["Click Add task or press Enter"] --> Validate["Form trims and validates the title"]
    Validate -->|Invalid| Error["Inline feedback. Draft and list stay intact"]
    Validate -->|Valid| Save["Task storage writes the new list to localStorage"]
    Save -->|Failure| Error
    Save -->|Success| List
    Save -->|Success| Reset["Form clears and refocuses the title field"]
```

## Ownership and behavior

- `App` owns the loaded list and the storage read state. A single React form owns the draft and inline feedback. Both click and Enter use the native form submit event.
- Trim surrounding whitespace on submit. Accept 1 to 120 characters after trimming. Show “Enter a task title.” for a blank title and “Use 120 characters or fewer.” for an overlong title. Associate validation feedback with the title field and expose it to assistive technology.
- The storage module in `client/src/taskStorage.ts` reads and writes one ordered JSON array under `todo-lab.tasks.v1`. Each record contains a string ID and a title. Generate an ID with `crypto.randomUUID()` for each new task. Use the ID as the React key so duplicate titles stay distinct. Treat a missing key as an empty list.
- Prepend the new record and write the complete array with one synchronous `setItem` call. Publish the new list only after the write succeeds. Keep the raw draft and existing list on failure. Show “Couldn't save the task. Try again.” inline and allow another submit. On success, clear the draft and feedback and focus the title field.
- If storage access throws or the stored array cannot be parsed or validated, show “Couldn't load your tasks.” and a “Retry loading” button. Keep creation unavailable until a read succeeds. Preserve the stored value and any list already displayed. Validate the array and record shape, including unique nonempty IDs and valid titles, before using it.

## Interface

```text
Wide                                  Narrow
My tasks                              My tasks
Task title                            Task title
[                       ] [Add task]   [                  ]
Inline feedback when needed           [Add task          ]
                                      Inline feedback when needed
No tasks yet
                                      No tasks yet
```

- Left-align the heading, composer, and list in one centered column. Keep the title field flexible and the button adjacent to it while the row fits. Stack them at narrow widths and keep the button below the input. Replace “No tasks yet” with a semantic list after creation. Wrap long titles inside list rows.
- Use Barlow with a system sans fallback. Use 32 px semibold for the heading and 16 px for labels, controls, and task titles. Use pale blue `#EFF5FA` for the page, white `#FFFFFF` for the input and list, ink `#18263A` for text, cobalt `#2449C4` for the primary action and focus outline, and `#A12632` for errors.
- Give the composer the strongest visual emphasis through the cobalt action and keep list rows quiet. Use a persistent “Task title” label, a visible keyboard focus outline, and text for error feedback. Use a single column so the first task appears directly below the composer at either width.

## Application impact

- The feature replaces the Vite starter screen and stores one personal list per browser origin. Simultaneous edits across tabs have no coordination. Completion, editing, deletion, due dates, notes, accounts, and sync are outside requirements r1.
- The client test script and an app CI job are proposed shared changes. Confirm ownership before editing those files.

## Implementation order

Follow the [test-first sequence](test-spec.md#test-first-sequence). Establish storage and restoration, then add the composer, failure recovery, responsive styling, and CI.
