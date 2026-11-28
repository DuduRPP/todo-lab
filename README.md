# Todo Lab

A small React task list for capturing tasks in the browser.

## Features

- Create a task with a title using the button or Enter.
- Keep tasks in browser storage between visits, with newest tasks first.
- See validation and retry when a title or browser storage needs attention.

## Getting started

Install Node.js 24 or later and npm, then run:

```sh
cd client
npm ci
npm run dev
```

Open the local address printed by Vite.

## Checks

From `client/`, run `npm test`, `npm run lint`, and `npm run build`.

## Architecture

React owns the task list and form state. The storage module validates and saves the list in browser localStorage. [Create Task design](docs/features/create-task/architecture.md) and [test specification](docs/features/create-task/test-spec.md) describe the approved behavior.

## License

[MIT](LICENSE)
