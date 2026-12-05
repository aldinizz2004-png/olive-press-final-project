import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Notice } from '../types/api';

interface ToastApi {
  success: (text: string) => void;
  error: (text: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const VISIBLE_MS = 3500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const counter = useRef(0);

  const push = useCallback((text: string, tone: Notice['tone']) => {
    counter.current += 1;
    setNotice({ id: counter.current, text, tone });
  }, []);

  const api = useMemo<ToastApi>(
    () => ({ success: (text) => push(text, 'success'), error: (text) => push(text, 'error') }),
    [push],
  );

  useEffect(() => {
    if (notice === null) return undefined;
    const timer = window.setTimeout(() => setNotice(null), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-container position-fixed bottom-0 start-50 translate-middle-x p-3" role="status" aria-live="polite">
        {notice !== null && (
          <div className="toast show glass rounded-pill align-items-center">
            <div className="toast-body d-flex align-items-center gap-2 px-4">
              <span className={notice.tone === 'success' ? 'toast-dot' : 'toast-dot toast-dot-error'} aria-hidden="true" />
              {notice.text}
            </div>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (context === null) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
