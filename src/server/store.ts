import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { type Board, createDefaultBoard, isValidBoard } from '../shared/board.js';

export interface BoardStore {
  get(): Promise<Board>;
  /** Apply a change and persist it. Updates run one at a time, in order. */
  update(fn: (board: Board) => Board): Promise<Board>;
}

/** Keeps the board in a JSON file, written atomically (temp file + rename). */
export function createFileStore(filePath: string): BoardStore {
  let board: Board | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<Board> {
    if (board) return board;
    try {
      const parsed: unknown = JSON.parse(await readFile(filePath, 'utf8'));
      if (isValidBoard(parsed)) {
        board = parsed;
        return board;
      }
      console.warn(`[store] ${filePath} is not a valid board; starting fresh.`);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
    board = createDefaultBoard();
    await persist(board);
    return board;
  }

  async function persist(next: Board): Promise<void> {
    await mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(next, null, 2));
    await rename(tmp, filePath);
  }

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => undefined);
    return run;
  }

  return {
    get: () => enqueue(load),
    update: (fn) =>
      enqueue(async () => {
        const current = await load();
        const next = fn(current);
        if (next !== current) {
          await persist(next);
          board = next;
        }
        return next;
      }),
  };
}

/** In-memory store, used by tests. */
export function createMemoryStore(initial: Board = createDefaultBoard()): BoardStore {
  let board = initial;
  return {
    get: async () => board,
    update: async (fn) => (board = fn(board)),
  };
}
