import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, describeError, isAbort } from '../services/http';
import type { LoadStatus } from '../types/api';

interface AsyncState<T> {
  status: LoadStatus;
  data: T | null;
  error: string;
  errorCode: number | null;
}

export interface AsyncResult<T> extends AsyncState<T> {
  reload: () => void;
}

export function useAsync<T>(load: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[], refreshMs?: number): AsyncResult<T> {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading', data: null, error: '', errorCode: null });
  const [version, setVersion] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let active = true;
    let controller = new AbortController();

    const run = async (background: boolean) => {
      controller.abort();
      controller = new AbortController();
      if (!background) setState((previous) => ({ status: 'loading', data: previous.data, error: '', errorCode: null }));
      try {
        const data = await loadRef.current(controller.signal);
        if (active) setState({ status: 'ready', data, error: '', errorCode: null });
      } catch (reason) {
        if (!active || isAbort(reason)) return;
        if (!background) setState({ status: 'error', data: null, error: describeError(reason), errorCode: reason instanceof ApiError ? reason.status : null });
      }
    };

    void run(false);
    const timer = refreshMs === undefined ? undefined : window.setInterval(() => void run(true), refreshMs);

    return () => {
      active = false;
      controller.abort();
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [...deps, version, refreshMs]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { ...state, reload };
}
