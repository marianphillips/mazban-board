import { type FormEvent, useState } from 'react';

export function AddColumnForm({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');

  function close() {
    setTitle('');
    setOpen(false);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    onAdd(clean);
    close();
  }

  return (
    <div className="column add-column">
      {open ? (
        <form className="add-form" onSubmit={submit}>
          <input
            aria-label="Column title"
            placeholder="Column title"
            autoFocus
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && close()}
          />
          <div className="add-form-actions">
            <button type="submit" className="btn primary">
              Add column
            </button>
            <button type="button" className="btn ghost" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="add-card-toggle" onClick={() => setOpen(true)}>
          + Add column
        </button>
      )}
    </div>
  );
}
