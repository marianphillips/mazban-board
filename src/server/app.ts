import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  type Board,
  addCard,
  addColumn,
  findColumnOfCard,
  isPriority,
  moveCard,
  moveColumn,
  removeCard,
  removeColumn,
  renameColumn,
  updateCard,
} from '../shared/board.js';
import type { BoardStore } from './store.js';

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function field(req: Request, name: string): unknown {
  const body: unknown = req.body;
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>)[name] : undefined;
}

function requireString(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `"${field}" is required`);
  if (value.length > maxLength) throw new HttpError(400, `"${field}" must be at most ${maxLength} characters`);
  return value;
}

function optionalString(value: unknown, field: string, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new HttpError(400, `"${field}" must be a string`);
  if (value.length > maxLength) throw new HttpError(400, `"${field}" must be at most ${maxLength} characters`);
  return value;
}

function optionalIndex(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  if (!Number.isInteger(value) || (value as number) < 0) {
    throw new HttpError(400, `"${field}" must be a non-negative integer`);
  }
  return value as number;
}

function optionalPriority(value: unknown) {
  if (value === undefined) return undefined;
  if (!isPriority(value)) throw new HttpError(400, '"priority" must be low, medium or high');
  return value;
}

function assertColumn(board: Board, id: string): void {
  if (!board.columns.some((c) => c.id === id)) throw new HttpError(404, 'Column not found');
}

function assertCard(board: Board, id: string): void {
  if (!board.cards[id] || !findColumnOfCard(board, id)) throw new HttpError(404, 'Card not found');
}

type Handler = (req: Request, res: Response) => Promise<unknown>;
const route = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};

export interface AppOptions {
  /** Directory of the built client to serve (production only). */
  staticDir?: string;
}

export function createApp(store: BoardStore, options: AppOptions = {}) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const api = express.Router();

  /** Validate against the current board and apply the change inside the store's update queue. */
  const mutate = (res: Response, fn: (board: Board) => Board) => store.update(fn).then((board) => res.json(board));

  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  api.get(
    '/board',
    route(async (_req, res) => res.json(await store.get())),
  );

  api.post(
    '/columns',
    route(async (req, res) => {
      const title = requireString(field(req, 'title'), 'title', 100);
      res.status(201);
      return mutate(res, (b) => addColumn(b, title));
    }),
  );

  api.patch(
    '/columns/:id',
    route(async (req, res) => {
      const title = requireString(field(req, 'title'), 'title', 100);
      return mutate(res, (b) => {
        assertColumn(b, req.params.id as string);
        return renameColumn(b, req.params.id as string, title);
      });
    }),
  );

  api.delete(
    '/columns/:id',
    route(async (req, res) =>
      mutate(res, (b) => {
        assertColumn(b, req.params.id as string);
        return removeColumn(b, req.params.id as string);
      }),
    ),
  );

  api.post(
    '/columns/:id/move',
    route(async (req, res) => {
      const toIndex = optionalIndex(field(req, 'toIndex'), 'toIndex');
      if (toIndex === undefined) throw new HttpError(400, '"toIndex" is required');
      return mutate(res, (b) => {
        assertColumn(b, req.params.id as string);
        return moveColumn(b, req.params.id as string, toIndex);
      });
    }),
  );

  api.post(
    '/cards',
    route(async (req, res) => {
      const columnId = requireString(field(req, 'columnId'), 'columnId', 100);
      const title = requireString(field(req, 'title'), 'title', 200);
      const description = optionalString(field(req, 'description'), 'description', 4000);
      const priority = optionalPriority(field(req, 'priority'));
      res.status(201);
      return mutate(res, (b) => {
        assertColumn(b, columnId);
        return addCard(b, columnId, { title, description, priority });
      });
    }),
  );

  api.patch(
    '/cards/:id',
    route(async (req, res) => {
      const title = optionalString(field(req, 'title'), 'title', 200);
      if (title !== undefined && !title.trim()) throw new HttpError(400, '"title" cannot be empty');
      const description = optionalString(field(req, 'description'), 'description', 4000);
      const priority = optionalPriority(field(req, 'priority'));
      return mutate(res, (b) => {
        assertCard(b, req.params.id as string);
        return updateCard(b, req.params.id as string, { title, description, priority });
      });
    }),
  );

  api.delete(
    '/cards/:id',
    route(async (req, res) =>
      mutate(res, (b) => {
        assertCard(b, req.params.id as string);
        return removeCard(b, req.params.id as string);
      }),
    ),
  );

  api.post(
    '/cards/:id/move',
    route(async (req, res) => {
      const toColumnId = requireString(field(req, 'toColumnId'), 'toColumnId', 100);
      const toIndex = optionalIndex(field(req, 'toIndex'), 'toIndex');
      return mutate(res, (b) => {
        assertCard(b, req.params.id as string);
        assertColumn(b, toColumnId);
        return moveCard(b, req.params.id as string, toColumnId, toIndex);
      });
    }),
  );

  app.use('/api', api);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // In production, serve the built React app and fall back to index.html.
  if (options.staticDir) {
    const staticDir = options.staticDir;
    app.use(express.static(staticDir));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
