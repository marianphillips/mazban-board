# Mazban Board

A kanban board built with **React**, **dnd kit**, **Express** and **TypeScript**.

- Drag cards to reorder them in a column or move them to another column
- Drag columns by their ⠿ handle to reorder them
- Add, rename (click the title) and delete columns
- Add cards, then click one to edit its title, description, priority or column, or to delete it
- Filter cards by title or description
- Drag and drop works from the keyboard too (see below)
- The board is saved by the Express server in a JSON file
- Follows your system's light or dark mode

> **Status:** for personal use only. It runs locally and isn't hosted anywhere, so the repo has no infrastructure as code or deployment setup.

## Getting started

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:5173. `npm run dev` starts two processes:

| Process | URL                   | What it does                                    |
| ------- | --------------------- | ----------------------------------------------- |
| client  | http://localhost:5173 | Vite dev server with hot reload; proxies `/api` |
| server  | http://localhost:3001 | Express API, restarts when server files change  |

## Scripts

| Command             | Description                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`       | Run the client and server in watch mode                                                          |
| `npm run build`     | Type-check, build the client into `dist/client`, compile the server into `dist/server`           |
| `npm start`         | Run the production server; it serves the API and the built client on one port                    |
| `npm run typecheck` | Type-check the client and server                                                                 |
| `npm run lint`      | Lint with ESLint (TypeScript, React hooks and accessibility rules); `lint:fix` fixes what it can |
| `npm run format`    | Format everything with Prettier; `format:check` only reports                                     |

## Running with Docker

```bash
docker compose up
```

Then open http://localhost:3001. This builds the production image (rebuilding on every `up`, so it always runs your latest code) and runs the server as a non-root user. It uses the same `data/board.json` as `npm run dev`. Don't run both at once, or they'll overwrite each other's changes. If port 3001 is in use, for example by `npm run dev`, pick another: `PORT=3002 docker compose up`.

## Configuration

| Variable    | Default           | Description                        |
| ----------- | ----------------- | ---------------------------------- |
| `PORT`      | `3001`            | Port the Express server listens on |
| `DATA_FILE` | `data/board.json` | Where the board is saved           |

The data file is created automatically the first time the server starts. The `data/` folder is git-ignored.

## Keyboard controls

| Key        | On a card            | On a column's ⠿ handle |
| ---------- | -------------------- | ---------------------- |
| `Enter`    | Open the card        | n/a                    |
| `Space`    | Pick up / drop       | Pick up / drop         |
| Arrow keys | Move while picked up | Move while picked up   |
| `Esc`      | Cancel the drag      | Cancel the drag        |

## Project structure

```
src/
  shared/board.ts        Board types and pure state functions, used by client and server
  server/
    index.ts             Entry point (port, data file, static files in production)
    app.ts               Express app and REST routes, with input validation
    store.ts             JSON file store: one write at a time, atomic saves
  client/
    main.tsx, App.tsx    React entry point and top-level state
    api.ts               Typed fetch wrapper for the REST API
    useBoard.ts          Loads the board; optimistic updates
    components/
      BoardView.tsx      DndContext: sensors, collision detection, drag handlers
      ColumnView.tsx     Sortable column with a sortable list of cards
      CardView.tsx       Sortable card
      CardDialog.tsx     Edit-card modal
      ...
```

## API

Every change returns the whole updated board as JSON.

| Method   | Path                    | Body                                                               |
| -------- | ----------------------- | ------------------------------------------------------------------ |
| `GET`    | `/api/health`           | none; returns `{ "status": "ok" }`                                 |
| `GET`    | `/api/board`            | none                                                               |
| `POST`   | `/api/columns`          | `{ title }`                                                        |
| `PATCH`  | `/api/columns/:id`      | `{ title }`                                                        |
| `DELETE` | `/api/columns/:id`      | none (deletes the column's cards too)                              |
| `POST`   | `/api/columns/:id/move` | `{ toIndex }`                                                      |
| `POST`   | `/api/cards`            | `{ columnId, title, description?, priority? }`                     |
| `PATCH`  | `/api/cards/:id`        | `{ title?, description?, priority? }`                              |
| `DELETE` | `/api/cards/:id`        | none                                                               |
| `POST`   | `/api/cards/:id/move`   | `{ toColumnId, toIndex? }` (no `toIndex` puts the card at the end) |

`priority` is `low`, `medium` or `high`. Errors come back as `{ "error": "message" }` with a 400 or 404 status.
