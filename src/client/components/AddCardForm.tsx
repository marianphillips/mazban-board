import { type FormEvent, useState } from 'react';
import type { NewCard } from '../../shared/board';

export function AddCardForm({ onAdd }: { onAdd: (card: NewCard) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');

  if (!open) {
    return (
      <button type="button" className="add-card-toggle" onClick={() => setOpen(true)}>
        + Add card
      </button>
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    onAdd({ title: clean });
    setTitle(''); // keep the form open for quick entry
  }

  function close() {
    setTitle('');
    setOpen(false);
  }

  return (
    <form className="add-form" onSubmit={submit}>
      <textarea
        aria-label="Card title"
        placeholder="What needs doing?"
        autoFocus
        rows={2}
        maxLength={200}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) submit(e);
          if (e.key === 'Escape') close();
        }}
      />
      <div className="add-form-actions">
        <button type="submit" className="btn primary">
          Add
        </button>
        <button type="button" className="btn ghost" onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  );
}
