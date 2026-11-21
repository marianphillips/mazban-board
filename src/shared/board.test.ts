import { describe, expect, it } from 'vitest';
import {
  type Board,
  addCard,
  addColumn,
  createDefaultBoard,
  isValidBoard,
  matchesQuery,
  moveCard,
  moveColumn,
  removeCard,
  removeColumn,
  renameColumn,
  updateCard,
} from './board';

function boardWithCards(): Board {
  let b: Board = {
    columns: [
      { id: 'a', title: 'A', cardIds: [] },
      { id: 'b', title: 'B', cardIds: [] },
    ],
    cards: {},
  };
  b = addCard(b, 'a', { title: 'one' }, 'c1');
  b = addCard(b, 'a', { title: 'two' }, 'c2');
  b = addCard(b, 'a', { title: 'three' }, 'c3');
  return b;
}

describe('board', () => {
  it('creates a valid default board with three columns', () => {
    const b = createDefaultBoard();
    expect(b.columns.map((c) => c.title)).toEqual(['To Do', 'In Progress', 'Done']);
    expect(isValidBoard(b)).toBe(true);
  });

  it('rejects boards with dangling or duplicate card ids', () => {
    expect(isValidBoard({ columns: [{ id: 'a', title: 'A', cardIds: ['x'] }], cards: {} })).toBe(false);
    const b = boardWithCards();
    expect(isValidBoard({ ...b, columns: [...b.columns, { id: 'z', title: 'Z', cardIds: ['c1'] }] })).toBe(false);
    expect(isValidBoard(null)).toBe(false);
  });

  it('adds, renames, moves and removes columns', () => {
    let b = boardWithCards();
    b = addColumn(b, '  C  ', 'c');
    expect(b.columns.map((c) => c.title)).toEqual(['A', 'B', 'C']);
    expect(addColumn(b, '   ')).toBe(b);

    b = renameColumn(b, 'c', 'Done');
    expect(b.columns[2].title).toBe('Done');

    b = moveColumn(b, 'c', 0);
    expect(b.columns.map((c) => c.id)).toEqual(['c', 'a', 'b']);

    b = removeColumn(b, 'a');
    expect(b.columns.map((c) => c.id)).toEqual(['c', 'b']);
    expect(b.cards).toEqual({});
  });

  it('adds cards with trimmed fields and a default priority', () => {
    const b = addCard(createDefaultBoard(), 'missing', { title: 'x' });
    expect(Object.keys(b.cards)).toHaveLength(0);

    const card = boardWithCards().cards.c1;
    expect(card).toMatchObject({ title: 'one', description: '', priority: 'medium' });
  });

  it('updates only valid card fields', () => {
    let b = boardWithCards();
    b = updateCard(b, 'c1', { title: '  new  ', description: ' d ', priority: 'high' });
    expect(b.cards.c1).toMatchObject({ title: 'new', description: 'd', priority: 'high' });

    b = updateCard(b, 'c1', { title: '   ', priority: 'urgent' as never });
    expect(b.cards.c1).toMatchObject({ title: 'new', priority: 'high' });
  });

  it('removes a card from its column', () => {
    const b = removeCard(boardWithCards(), 'c2');
    expect(b.columns[0].cardIds).toEqual(['c1', 'c3']);
    expect(b.cards.c2).toBeUndefined();
  });

  it('reorders cards within a column using array-move semantics', () => {
    const b = boardWithCards();
    expect(moveCard(b, 'c1', 'a', 2).columns[0].cardIds).toEqual(['c2', 'c3', 'c1']);
    expect(moveCard(b, 'c3', 'a', 0).columns[0].cardIds).toEqual(['c3', 'c1', 'c2']);
  });

  it('moves cards across columns, appending by default and clamping the index', () => {
    const b = boardWithCards();
    let next = moveCard(b, 'c2', 'b');
    expect(next.columns[0].cardIds).toEqual(['c1', 'c3']);
    expect(next.columns[1].cardIds).toEqual(['c2']);

    next = moveCard(next, 'c1', 'b', 99);
    expect(next.columns[1].cardIds).toEqual(['c2', 'c1']);
  });

  it('does not mutate its input', () => {
    const b = boardWithCards();
    const snapshot = structuredClone(b);
    moveCard(b, 'c1', 'b', 0);
    removeCard(b, 'c2');
    updateCard(b, 'c3', { title: 'x' });
    expect(b).toEqual(snapshot);
  });

  it('matches queries against title and description, case-insensitively', () => {
    const card = { id: 'x', title: 'Fix Login', description: 'OAuth flow', priority: 'low', createdAt: '' } as const;
    expect(matchesQuery(card, 'login')).toBe(true);
    expect(matchesQuery(card, 'oauth')).toBe(true);
    expect(matchesQuery(card, 'nope')).toBe(false);
    expect(matchesQuery(card, '  ')).toBe(true);
  });
});
