import { useState } from 'react';

interface Props {
  value: string;
  label: string;
  className?: string;
  onSave: (value: string) => void;
}

/** Text that turns into an input when clicked. Enter or blur saves, Escape cancels. */
export function InlineEdit({ value, label, className, onSave }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <button
        type="button"
        className={`inline-edit ${className ?? ''}`}
        title="Click to rename"
        onClick={() => setDraft(value)}
      >
        {value}
      </button>
    );
  }

  function commit() {
    const clean = draft?.trim();
    setDraft(null);
    if (clean && clean !== value) onSave(clean);
  }

  return (
    <input
      className={`inline-edit-input ${className ?? ''}`}
      aria-label={label}
      autoFocus
      maxLength={100}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') setDraft(null);
      }}
    />
  );
}
