import { type FormEvent, useEffect, useRef, useState } from 'react';
import { type Card, type Column, PRIORITIES, type Priority } from '../../shared/board';

export type CardDialogResult =
  | { action: 'cancel' }
  | { action: 'delete' }
  | { action: 'save'; values: { title: string; description: string; priority: Priority; columnId: string } };

interface Props {
  card: Card;
  columns: Column[];
  onClose: (result: CardDialogResult) => void;
}

export function CardDialog({ card, columns, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [priority, setPriority] = useState<Priority>(card.priority);
  const [columnId, setColumnId] = useState(() => columns.find((c) => c.cardIds.includes(card.id))?.id ?? '');

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function save(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onClose({ action: 'save', values: { title, description, priority, columnId } });
  }

  function remove() {
    if (window.confirm(`Delete "${card.title}"?`)) onClose({ action: 'delete' });
  }

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="card-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose({ action: 'cancel' });
      }}
      onClick={(e) => e.target === ref.current && onClose({ action: 'cancel' })}
    >
      <form onSubmit={save}>
        <h2 id="card-dialog-title">Edit card</h2>
        <label>
          Title
          <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Description
          <textarea rows={5} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <div className="field-row">
          <label>
            Priority
            <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p[0].toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Column
            <select value={columnId} onChange={(e) => setColumnId(e.target.value)}>
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="meta">Created {new Date(card.createdAt).toLocaleString()}</p>
        <div className="dialog-actions">
          <button type="button" className="btn ghost danger" onClick={remove}>
            Delete
          </button>
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={() => onClose({ action: 'cancel' })}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
