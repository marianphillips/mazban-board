import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { type Board, type Column, type NewCard, matchesQuery } from '../../shared/board';
import { AddCardForm } from './AddCardForm';
import { CardView } from './CardView';
import { InlineEdit } from './InlineEdit';

interface Props {
  board: Board;
  column: Column;
  query: string;
  onOpenCard: (cardId: string) => void;
  onAddCard: (card: NewCard) => void;
  onRename: (title: string) => void;
  onRemove: () => void;
}

/** A sortable column. Its header is the drag handle; the whole column is a drop target for cards. */
export function ColumnView({ board, column, query, onOpenCard, onAddCard, onRename, onRemove }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver } =
    useSortable({ id: column.id, data: { type: 'column' } });

  const visibleIds = column.cardIds.filter((id) => matchesQuery(board.cards[id], query));

  function handleRemove() {
    const count = column.cardIds.length;
    const message =
      count > 0
        ? `Delete "${column.title}" and its ${count} card${count === 1 ? '' : 's'}?`
        : `Delete "${column.title}"?`;
    if (window.confirm(message)) onRemove();
  }

  return (
    <section
      ref={setNodeRef}
      className={`column${isDragging ? ' is-dragging' : ''}${isOver ? ' is-over' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={column.title}
    >
      <header className="column-header">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="icon-btn drag-handle"
          aria-label={`Move column ${column.title}`}
          {...attributes}
          {...listeners}
        >
          ⠿
        </button>
        <InlineEdit value={column.title} label="Column title" onSave={onRename} className="column-title" />
        <span className="count" aria-label={`${column.cardIds.length} cards`}>
          {column.cardIds.length}
        </span>
        <button
          type="button"
          className="icon-btn danger"
          aria-label={`Delete column ${column.title}`}
          onClick={handleRemove}
        >
          ×
        </button>
      </header>

      <SortableContext items={visibleIds} strategy={verticalListSortingStrategy}>
        <ol className="cards">
          {visibleIds.map((id) => (
            <CardView key={id} card={board.cards[id]} columnId={column.id} onOpen={() => onOpenCard(id)} />
          ))}
          {visibleIds.length === 0 && <li className="empty">{query ? 'No matching cards' : 'Drop cards here'}</li>}
        </ol>
      </SortableContext>

      <AddCardForm onAdd={onAddCard} />
    </section>
  );
}

/** Static copy of a column, rendered in the drag overlay. */
export function ColumnPreview({ board, column }: { board: Board; column: Column }) {
  return (
    <section className="column is-overlay">
      <header className="column-header">
        <span className="icon-btn drag-handle">⠿</span>
        <span className="column-title">{column.title}</span>
        <span className="count">{column.cardIds.length}</span>
      </header>
      <ol className="cards">
        {column.cardIds.slice(0, 6).map((id) => (
          <li key={id} className="card">
            <span className="card-title">{board.cards[id].title}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
