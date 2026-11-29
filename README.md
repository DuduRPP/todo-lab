<p align="center">
  <img src="docs/assets/todo-lab/icon.png" width="144" alt="Todo Lab cobalt checklist icon">
</p>

<h1 align="center">Todo Lab</h1>

<p align="center">A simple task list that keeps your tasks in your browser.</p>

<p align="center">
  <a href="https://github.com/DuduRPP/todo-lab-client/actions/workflows/client-checks.yml"><img src="https://github.com/DuduRPP/todo-lab-client/actions/workflows/client-checks.yml/badge.svg" alt="Client checks"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2449c4" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> · <a href="#architecture">Architecture</a>
</p>

## Preview

<img src="docs/assets/todo-lab/desktop.png" width="760" alt="Todo Lab on desktop with three sample tasks and the Add task button beside the title field">

[See the mobile layout](docs/assets/todo-lab/mobile.png)

## What you can do

- Add a task with the + button or Enter. New tasks appear first.
- Check a task to complete it or uncheck it to reopen it. Tasks stay in order.
- Select � on any task, then confirm in the dialog to remove it permanently.
- Tasks and their completion status are saved in the same browser.
- Correct invalid titles and retry failed saves without losing your draft.

## Quick start

Use Node.js 26 and npm, matching the client CI configuration.

```sh
cd client
npm ci
npm run dev
```

Open the local address Vite prints. From `client/`, run `npm test`, `npm run lint`, and `npm run build` to check your changes.

## GitHub Pages

Open [Todo Lab](https://dudurpp.github.io/todo-lab/). Pushes to `main` publish the client after lint, build, and tests pass. For a fork, set the Pages source to **GitHub Actions** under **Settings → Pages**.

## Architecture

The client uses React, TypeScript, and Vite. React manages the form and ordered list. The storage module validates the list and persists it to browser localStorage. Vitest and Testing Library cover the behavior. [Architecture](docs/features/create-task/architecture.md) · [Test specification](docs/features/create-task/test-spec.md)

## License

[MIT](LICENSE)
