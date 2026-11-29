# Todo Lab

Todo Lab is a personal task list that saves in your browser. Enter a title and press Enter or select **Add task**. Titles must contain 1 to 120 characters after trimming. Duplicate titles are allowed, and new tasks appear first.

Check a task to complete it or uncheck it to reopen it. Select **Delete** on any task, then **Delete task** to remove it permanently. Select **Cancel** or press Escape within the confirmation to keep it.

Each browser origin stores its own list and completion states in localStorage. Simultaneous edits across tabs are uncoordinated.

## Run locally

Use Node.js 26 and run these commands from `client/`.

```sh
npm ci
npm run dev
```

## Verify

```sh
npm run lint
npm run build
npm test
```

The client uses React, TypeScript, and Vite. Vitest and React Testing Library cover task actions and storage. See the [Create Task architecture](../docs/features/create-task/architecture.md) and [Complete and Delete Tasks architecture](../docs/features/complete-delete-tasks/architecture.md).
