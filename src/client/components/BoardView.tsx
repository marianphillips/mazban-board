import {
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  type UniqueIdentifier,
  closestCenter,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useState } from 'react';
import { type Board, type NewCard, findColumnOfCard, moveCard } from '../../shared/board';
import { AddColumnForm } from './AddColumnForm';
import { CardContent } from './CardView';
import { ColumnPreview, ColumnView } from './ColumnView';

interface Props {
  board: Board;
  query: string;
  onOpenCard: (cardId: string) => void;
  onMoveCard: (cardId: string, toColumnId: string, toIndex: number) => void;
  onMoveColumn: (columnId: string, toIndex: number) => void;
  onAddCard: (columnId: string, card: NewCard) => void;
  onAddColumn: (title: string) => void;
  onRenameColumn: (columnId: string, title: string) => void;
  onRemoveColumn: (columnId: string) => void;
}

type DragType = 'card' | 'column';

function typeOf(data: { current?: Record<string, unknown> } | undefined): DragType | undefined {
  return data?.current?.type as DragType | undefined;
}

/** Column id for a droppable id, which may be a column or a card. */
function columnIdFor(board: Board, id: UniqueIdentifier): string | undefined {
  const key = String(id);
  return board.columns.some((c) => c.id === key) ? key : findColumnOfCard(board, key)?.id;
}

/**
 * Columns only collide with columns. Cards prefer the card under the pointer,
 * then the column under the pointer, then the nearest target (keyboard dragging).
 */
const collisionDetection: CollisionDetection = (args) => {
  const ofType = (type: DragType) => args.droppableContainers.filter((c) => typeOf(c.data) === type);

  if (typeOf(args.active.data) === 'column') {
    return closestCenter({ ...args, droppableContainers: ofType('column') });
  }
  const hits = pointerWithin(args);
  if (hits.length) {
    const cardIds = new Set(ofType('card').map((c) => c.id));
    const cardHits = hits.filter((h) => cardIds.has(h.id));
    return cardHits.length ? cardHits : hits;
  }
  return closestCorners(args);
};

export function BoardView(props: Props) {
  const { board, query } = props;
  const [active, setActive] = useState<{ id: string; type: DragType } | null>(null);
  // While a card is dragged across columns, this holds the in-progress layout.
  const [preview, setPreview] = useState<Board | null>(null);
  const shown = preview ?? board;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  );

  function reset() {
    setActive(null);
    setPreview(null);
  }

  function handleDragStart({ active }: DragStartEvent) {
    const type = typeOf(active.data);
    if (!type) return;
    setActive({ id: String(active.id), type });
    setPreview(board);
  }

  /** Move the card into another column as soon as it's dragged over it. */
  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || typeOf(active.data) !== 'card') return;
    const cardId = String(active.id);
    setPreview((current) => {
      if (!current) return current;
      const from = findColumnOfCard(current, cardId)?.id;
      const to = columnIdFor(current, over.id);
      if (!from || !to || from === to) return current;

      const target = current.columns.find((c) => c.id === to)!;
      if (typeOf(over.data) !== 'card') return moveCard(current, cardId, to);

      const translated = active.rect.current.translated;
      const isBelow = translated ? translated.top > over.rect.top + over.rect.height / 2 : false;
      return moveCard(current, cardId, to, target.cardIds.indexOf(String(over.id)) + (isBelow ? 1 : 0));
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const base = preview;
    reset();
    if (!over || !base) return;
    const activeId = String(active.id);

    if (typeOf(active.data) === 'column') {
      const toIndex = board.columns.findIndex((c) => c.id === String(over.id));
      const fromIndex = board.columns.findIndex((c) => c.id === activeId);
      if (toIndex !== -1 && toIndex !== fromIndex) props.onMoveColumn(activeId, toIndex);
      return;
    }

    const toColumnId = columnIdFor(base, over.id);
    const target = base.columns.find((c) => c.id === toColumnId);
    if (!toColumnId || !target) return;

    // Index in the target column once the card has been taken out of it (array-move semantics).
    let toIndex = target.cardIds.indexOf(activeId);
    if (typeOf(over.data) === 'card' && over.id !== active.id) {
      toIndex = target.cardIds.indexOf(String(over.id));
    }
    if (toIndex === -1) toIndex = target.cardIds.filter((id) => id !== activeId).length;

    const original = findColumnOfCard(board, activeId);
    if (original?.id === toColumnId && original.cardIds.indexOf(activeId) === toIndex) return;
    props.onMoveCard(activeId, toColumnId, toIndex);
  }

  const activeCard = active?.type === 'card' ? shown.cards[active.id] : undefined;
  const activeColumn = active?.type === 'column' ? shown.columns.find((c) => c.id === active.id) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={reset}
    >
      <main className="board" aria-label="Kanban board">
        <SortableContext items={shown.columns.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
          {shown.columns.map((column) => (
            <ColumnView
              key={column.id}
              board={shown}
              column={column}
              query={query}
              onOpenCard={props.onOpenCard}
              onAddCard={(card) => props.onAddCard(column.id, card)}
              onRename={(title) => props.onRenameColumn(column.id, title)}
              onRemove={() => props.onRemoveColumn(column.id)}
            />
          ))}
        </SortableContext>
        <AddColumnForm onAdd={props.onAddColumn} />
      </main>

      <DragOverlay>
        {activeCard && (
          <div className="card is-overlay">
            <CardContent card={activeCard} />
          </div>
        )}
        {activeColumn && <ColumnPreview board={shown} column={activeColumn} />}
      </DragOverlay>
    </DndContext>
  );
}
