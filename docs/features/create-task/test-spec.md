# Create Task test specification r1

Requirements r1 in [issue #1](https://github.com/DuduRPP/todo-lab-client/issues/1). Review with [architecture r1](architecture.md).

## Scenarios

| Criterion | Setup | Action | Expected result | Owning test |
| --- | --- | --- | --- | --- |
| AC-1 | Seed an older task. Run once per input method. | Type a new title and click Add task or press Enter. | Exactly one new record is stored and displayed first. The field is empty and focused. | Integration, `client/src/App.test.tsx` |
| AC-2 | Seed an older task. | Submit titles with surrounding whitespace and trimmed lengths of 0, 120, and 121. | A 120-character title is saved trimmed. Blank and overlong titles show their inline errors, retain the draft, and leave storage and the list intact. | Integration, `client/src/App.test.tsx` |
| AC-3 | Start with an empty list. | Submit the same title twice. | Two rows and two stored records have the same title and distinct IDs. | Integration, `client/src/App.test.tsx` |
| AC-4 | Create two tasks through the form and keep the storage contents. | Unmount and remount App. | Both titles reappear newest first with the same stored IDs. A missing key produces “No tasks yet.” | Integration, `client/src/App.test.tsx` |
| AC-5 | Seed an older task and make the first write throw. | Submit a title with surrounding spaces, then restore writes and resubmit. | The first attempt shows inline feedback and preserves the raw draft, existing list, and stored value. Retry saves exactly one trimmed task, clears the feedback and draft, and refocuses the field. | Integration, `client/src/App.test.tsx` |
| Read-error proposal | Seed malformed JSON or an invalid record array. In another case, make reading storage throw. | Open App, attempt creation, then make the read succeed and choose Retry loading. | The read error is visible, creation is unavailable, and storage receives no write. Retry restores the valid list in stored order and enables creation. | Integration, `client/src/App.test.tsx` |

## Boundaries and fixtures

- Use Vitest with jsdom and React Testing Library. Interact with App by role and label, using user-event for keyboard and pointer input. Reset storage between tests. Exercise the real storage module and inject failures at the browser Storage boundary.
- In `client/src/taskStorage.test.ts`, cover missing keys, ordered round trips, duplicate titles with distinct IDs, invalid JSON and record shapes, and read and write exceptions. Use fixed IDs for seeded records and assert uniqueness for newly created records.

## Test-first sequence

1. Write storage round-trip and reload tests. Expect failure until the storage module and initial App list render exist. Pass when the list restores in order and invalid storage reaches the read-error state.
2. Write submission, validation, and duplicate tests. Expect failure until the form submits a trimmed title, prepends one record, and clears and refocuses after saving.
3. Write write-failure and retry tests. Expect failure until App keeps the previous list and the form retains its draft on a failed write. Pass when retry creates one task and clears the error.
4. Verify browser layout and keyboard flow once the styled screen is available. Run the client checks locally and confirm the app CI job reports them for the proposed PR commit.

## Verification

- Run `npm ci`, `npm run lint`, `npm run build`, and `npm test` from `client/`. The build runs TypeScript before Vite. Add a `test` script for `vitest run` and commit the updated lockfile with test dependencies. Use Node 26 locally and in CI.
- Propose a separate app workflow alongside the existing template workflow. Run install, lint, build, and tests in a stable `Client checks` job on PRs and default-branch pushes. Add the merge-queue event if the target branch uses one. Verify the required check with the maintainer once the job reports.
- With `npm run dev`, check a wide viewport at 1280 px and a narrow viewport at 320 px. Inspect control placement, wrapping, visible focus, tab order, label association, and announced errors. Exercise click, Enter, duplicates, validation, and browser reload. Temporarily make Storage writes throw, verify the draft and list, restore writes, and retry. Check read recovery with a malformed value in a disposable browser profile. Capture empty and populated states for review.
