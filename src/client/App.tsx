import { useState } from 'react';
import { moveCard, moveColumn, removeCard, removeColumn, renameColumn, updateCard } from '../shared/board';
import { api } from './api';
import { BoardView } from './components/BoardView';
import { CardDialog, type CardDialogResult } from './components/CardDialog';
import { useBoard } from './useBoard';

export function App() {
  const { board, error, mutate, dismissError } = useBoard();
  const [query, setQuery] = useState('');
  const [editingCardId, setEditingCardId] = useState<string | null>(null);

  if (!board) {
    return <div className="status">{error ? `Couldn't load the board: ${error}` : 'Loading…'}</div>;
  }

  const editingCard = editingCardId ? board.cards[editingCardId] : undefined;

  function handleCardDialog(result: CardDialogResult) {
    const id = editingCardId;
    setEditingCardId(null);
    if (!id) return;
    if (result.action === 'delete') {
      void mutate(
        () => api.removeCard(id),
        (b) => removeCard(b, id),
      );
    } else if (result.action === 'save') {
      const { columnId, ...changes } = result.values;
      const inColumn = (b: typeof board) => b?.columns.find((c) => c.cardIds.includes(id))?.id === columnId;
      void mutate(
        async () => {
          const updated = await api.updateCard(id, changes);
          return inColumn(updated) ? updated : api.moveCard(id, columnId);
        },
        (b) => {
          const next = updateCard(b, id, changes);
          return inColumn(next) ? next : moveCard(next, id, columnId);
        },
      );
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1 className="brand">Mazban</h1>
        <input
          className="search"
          type="search"
          placeholder="Filter cards…"
          aria-label="Filter cards"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </header>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="btn ghost" onClick={dismissError}>
            Dismiss
          </button>
        </div>
      )}

      <BoardView
        board={board}
        query={query}
        onOpenCard={setEditingCardId}
        onMoveCard={(cardId, toColumnId, toIndex) =>
          mutate(
            () => api.moveCard(cardId, toColumnId, toIndex),
            (b) => moveCard(b, cardId, toColumnId, toIndex),
          )
        }
        onMoveColumn={(columnId, toIndex) =>
          mutate(
            () => api.moveColumn(columnId, toIndex),
            (b) => moveColumn(b, columnId, toIndex),
          )
        }
        onAddCard={(columnId, card) => mutate(() => api.addCard(columnId, card))}
        onAddColumn={(title) => mutate(() => api.addColumn(title))}
        onRenameColumn={(columnId, title) =>
          mutate(
            () => api.renameColumn(columnId, title),
            (b) => renameColumn(b, columnId, title),
          )
        }
        onRemoveColumn={(columnId) =>
          mutate(
            () => api.removeColumn(columnId),
            (b) => removeColumn(b, columnId),
          )
        }
      />

      {editingCard && <CardDialog card={editingCard} columns={board.columns} onClose={handleCardDialog} />}
    </div>
  );
}
