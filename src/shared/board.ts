// Board types and pure state operations, shared by the server and the client.
// Every operation returns a new board and never mutates its input.

export const PRIORITIES = ['low', 'medium', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface Card {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  createdAt: string;
}

export interface Column {
  id: string;
  title: string;
  cardIds: string[];
}

export interface Board {
  columns: Column[];
  cards: Record<string, Card>;
}

export interface NewCard {
  title: string;
  description?: string;
  priority?: Priority;
}

export type CardChanges = Partial<Pick<Card, 'title' | 'description' | 'priority'>>;

export function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && (PRIORITIES as readonly string[]).includes(value);
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function createDefaultBoard(): Board {
  return {
    columns: [
      { id: createId('col'), title: 'To Do', cardIds: [] },
      { id: createId('col'), title: 'In Progress', cardIds: [] },
      { id: createId('col'), title: 'Done', cardIds: [] },
    ],
    cards: {},
  };
}

export function isValidBoard(value: unknown): value is Board {
  if (!value || typeof value !== 'object') return false;
  const board = value as Board;
  if (!Array.isArray(board.columns) || !board.cards || typeof board.cards !== 'object') return false;
  const seen = new Set<string>();
  for (const col of board.columns) {
    if (!col || typeof col.id !== 'string' || typeof col.title !== 'string' || !Array.isArray(col.cardIds)) {
      return false;
    }
    for (const cardId of col.cardIds) {
      if (!board.cards[cardId] || seen.has(cardId)) return false;
      seen.add(cardId);
    }
  }
  return true;
}

export function findColumnOfCard(board: Board, cardId: string): Column | undefined {
  return board.columns.find((c) => c.cardIds.includes(cardId));
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(n, max));
}

function mapColumn(board: Board, columnId: string, fn: (c: Column) => Column): Board {
  return { ...board, columns: board.columns.map((c) => (c.id === columnId ? fn(c) : c)) };
}

// ---- Columns -------------------------------------------------------------

export function addColumn(board: Board, title: string, id = createId('col')): Board {
  const clean = title.trim();
  if (!clean) return board;
  return { ...board, columns: [...board.columns, { id, title: clean, cardIds: [] }] };
}

export function renameColumn(board: Board, columnId: string, title: string): Board {
  const clean = title.trim();
  if (!clean) return board;
  return mapColumn(board, columnId, (c) => ({ ...c, title: clean }));
}

export function removeColumn(board: Board, columnId: string): Board {
  const col = board.columns.find((c) => c.id === columnId);
  if (!col) return board;
  const cards = { ...board.cards };
  for (const id of col.cardIds) delete cards[id];
  return { columns: board.columns.filter((c) => c.id !== columnId), cards };
}

export function moveColumn(board: Board, columnId: string, toIndex: number): Board {
  const from = board.columns.findIndex((c) => c.id === columnId);
  if (from === -1) return board;
  const columns = [...board.columns];
  const [col] = columns.splice(from, 1);
  columns.splice(clamp(toIndex, 0, columns.length), 0, col);
  return { ...board, columns };
}

// ---- Cards ---------------------------------------------------------------

export function addCard(
  board: Board,
  columnId: string,
  input: NewCard,
  id = createId('card'),
  now = new Date(),
): Board {
  const title = input.title.trim();
  if (!title || !board.columns.some((c) => c.id === columnId)) return board;
  const card: Card = {
    id,
    title,
    description: (input.description ?? '').trim(),
    priority: isPriority(input.priority) ? input.priority : 'medium',
    createdAt: now.toISOString(),
  };
  const next = mapColumn(board, columnId, (c) => ({ ...c, cardIds: [...c.cardIds, id] }));
  return { ...next, cards: { ...board.cards, [id]: card } };
}

export function updateCard(board: Board, cardId: string, changes: CardChanges): Board {
  const card = board.cards[cardId];
  if (!card) return board;
  const next: Card = { ...card };
  if (typeof changes.title === 'string' && changes.title.trim()) next.title = changes.title.trim();
  if (typeof changes.description === 'string') next.description = changes.description.trim();
  if (isPriority(changes.priority)) next.priority = changes.priority;
  return { ...board, cards: { ...board.cards, [cardId]: next } };
}

export function removeCard(board: Board, cardId: string): Board {
  const col = findColumnOfCard(board, cardId);
  if (!col) return board;
  const cards = { ...board.cards };
  delete cards[cardId];
  const next = mapColumn(board, col.id, (c) => ({ ...c, cardIds: c.cardIds.filter((id) => id !== cardId) }));
  return { ...next, cards };
}

/**
 * Move a card into `toColumnId` at `toIndex`. The index is the card's position
 * in the target column after it has been taken out of its current column.
 * An omitted index appends the card to the end.
 */
export function moveCard(board: Board, cardId: string, toColumnId: string, toIndex?: number): Board {
  if (!findColumnOfCard(board, cardId) || !board.columns.some((c) => c.id === toColumnId)) return board;
  const columns = board.columns.map((c) => {
    const ids = c.cardIds.filter((id) => id !== cardId);
    if (c.id === toColumnId) {
      ids.splice(clamp(toIndex ?? ids.length, 0, ids.length), 0, cardId);
    }
    return { ...c, cardIds: ids };
  });
  return { ...board, columns };
}

export function matchesQuery(card: Card, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return card.title.toLowerCase().includes(q) || card.description.toLowerCase().includes(q);
}
