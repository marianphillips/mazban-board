import { useCallback, useEffect, useRef, useState } from 'react';
import type { Board } from '../shared/board';
import { api } from './api';

/**
 * Loads the board from the API and runs mutations against it.
 * Mutations can apply an optimistic change immediately; the server's response
 * then replaces local state. Only the latest request's response is applied, so
 * out-of-order responses can't roll the board back.
 */
export function useBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const seq = ++latest.current;
    try {
      const next = await api.getBoard();
      if (seq === latest.current) {
        setBoard(next);
        setError(null);
      }
    } catch (err) {
      if (seq === latest.current) setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const mutate = useCallback(
    async (request: () => Promise<Board>, optimistic?: (board: Board) => Board) => {
      const seq = ++latest.current;
      if (optimistic) setBoard((b) => (b ? optimistic(b) : b));
      try {
        const next = await request();
        if (seq === latest.current) {
          setBoard(next);
          setError(null);
        }
      } catch (err) {
        setError((err as Error).message);
        void reload();
      }
    },
    [reload],
  );

  return { board, error, mutate, dismissError: () => setError(null) };
}
