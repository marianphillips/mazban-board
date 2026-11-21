import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Board } from '../shared/board.js';
import { createApp } from './app.js';
import { createFileStore, createMemoryStore } from './store.js';

describe('API', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp(createMemoryStore());
  });

  async function getBoard(): Promise<Board> {
    return (await request(app).get('/api/board').expect(200)).body;
  }

  it('returns the default board', async () => {
    const board = await getBoard();
    expect(board.columns).toHaveLength(3);
  });

  it('creates, updates, moves and deletes a card', async () => {
    const [todo, doing] = (await getBoard()).columns;

    let res = await request(app).post('/api/cards').send({ columnId: todo.id, title: 'Write tests' }).expect(201);
    const cardId = res.body.columns[0].cardIds[0];
    expect(res.body.cards[cardId]).toMatchObject({ title: 'Write tests', priority: 'medium' });

    res = await request(app).patch(`/api/cards/${cardId}`).send({ priority: 'high', description: 'all of them' }).expect(200);
    expect(res.body.cards[cardId]).toMatchObject({ priority: 'high', description: 'all of them' });

    res = await request(app).post(`/api/cards/${cardId}/move`).send({ toColumnId: doing.id, toIndex: 0 }).expect(200);
    expect(res.body.columns[1].cardIds).toEqual([cardId]);
    expect(res.body.columns[0].cardIds).toEqual([]);

    res = await request(app).delete(`/api/cards/${cardId}`).expect(200);
    expect(res.body.cards[cardId]).toBeUndefined();
  });

  it('creates, renames, reorders and deletes a column', async () => {
    let res = await request(app).post('/api/columns').send({ title: 'Review' }).expect(201);
    const col = res.body.columns[3];
    expect(col.title).toBe('Review');

    res = await request(app).patch(`/api/columns/${col.id}`).send({ title: 'QA' }).expect(200);
    expect(res.body.columns[3].title).toBe('QA');

    res = await request(app).post(`/api/columns/${col.id}/move`).send({ toIndex: 0 }).expect(200);
    expect(res.body.columns[0].id).toBe(col.id);

    res = await request(app).delete(`/api/columns/${col.id}`).expect(200);
    expect(res.body.columns).toHaveLength(3);
  });

  it('validates input', async () => {
    const [todo] = (await getBoard()).columns;
    await request(app).post('/api/cards').send({ columnId: todo.id }).expect(400);
    await request(app).post('/api/cards').send({ columnId: todo.id, title: 'x', priority: 'urgent' }).expect(400);
    await request(app).post('/api/cards').send({ columnId: 'nope', title: 'x' }).expect(404);
    await request(app).patch('/api/cards/nope').send({ title: 'x' }).expect(404);
    await request(app).post('/api/columns').send({ title: '   ' }).expect(400);
    await request(app).post(`/api/columns/${todo.id}/move`).send({ toIndex: -1 }).expect(400);
    await request(app)
      .post('/api/columns')
      .set('Content-Type', 'application/json')
      .send('{bad json')
      .expect(400);
    await request(app).get('/api/nope').expect(404);
  });
});

describe('file store', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'mazban-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('persists changes to disk and serialises concurrent writes', async () => {
    const file = path.join(dir, 'nested', 'board.json');
    const app = createApp(createFileStore(file));
    const board: Board = (await request(app).get('/api/board')).body;
    const columnId = board.columns[0].id;

    await Promise.all(
      Array.from({ length: 10 }, (_, i) => request(app).post('/api/cards').send({ columnId, title: `card ${i}` })),
    );

    const saved = JSON.parse(await readFile(file, 'utf8')) as Board;
    expect(saved.columns[0].cardIds).toHaveLength(10);

    // A fresh store reads the same data back.
    const reloaded = createApp(createFileStore(file));
    const res = await request(reloaded).get('/api/board');
    expect(res.body).toEqual(saved);
  });
});
