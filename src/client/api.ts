import type { Board, CardChanges, NewCard } from '../shared/board';

async function request(method: string, url: string, body?: unknown): Promise<Board> {
  const res = await fetch(`/api${url}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as Board;
}

export const api = {
  getBoard: () => request('GET', '/board'),

  addColumn: (title: string) => request('POST', '/columns', { title }),
  renameColumn: (id: string, title: string) => request('PATCH', `/columns/${id}`, { title }),
  removeColumn: (id: string) => request('DELETE', `/columns/${id}`),
  moveColumn: (id: string, toIndex: number) => request('POST', `/columns/${id}/move`, { toIndex }),

  addCard: (columnId: string, card: NewCard) => request('POST', '/cards', { columnId, ...card }),
  updateCard: (id: string, changes: CardChanges) => request('PATCH', `/cards/${id}`, changes),
  removeCard: (id: string) => request('DELETE', `/cards/${id}`),
  moveCard: (id: string, toColumnId: string, toIndex?: number) =>
    request('POST', `/cards/${id}/move`, { toColumnId, toIndex }),
};
