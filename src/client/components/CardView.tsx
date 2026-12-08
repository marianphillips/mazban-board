import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Card } from '../../shared/board';

interface CardContentProps {
  card: Card;
}

/** Visual body of a card, shared by the sortable card and the drag overlay. */
export function CardContent({ card }: CardContentProps) {
  return (
    <>
      <span className={`priority priority-${card.priority}`}>{card.priority}</span>
      <span className="card-title">{card.title}</span>
      {card.description && <span className="card-description">{card.description}</span>}
    </>
  );
}

interface Props {
  card: Card;
  columnId: string;
  onOpen: () => void;
}

/**
 * A draggable card. Pointer: click opens it, drag moves it.
 * Keyboard: Enter opens it, Space picks it up (arrows move, Space drops, Esc cancels).
 */
export function CardView({ card, columnId, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: 'card', columnId },
  });

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <li
      ref={setNodeRef}
      className={`card${isDragging ? ' is-dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-roledescription="draggable card"
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onOpen();
          return;
        }
        listeners?.onKeyDown?.(e);
      }}
    >
      <CardContent card={card} />
    </li>
  );
}
