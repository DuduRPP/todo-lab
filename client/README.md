# Todo Lab

Todo Lab is a personal task list that saves in your browser. Enter a title and press Enter or select **Add task**. Titles must contain 1 to 120 characters after trimming. Duplicate titles are allowed, and new tasks appear first.

Each browser origin has its own list. Simultaneous edits across tabs are uncoordinated.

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

The client uses React, TypeScript, and Vite. Vitest and React Testing Library cover storage and form behavior. See the [Create Task architecture](../docs/features/create-task/architecture.md).
