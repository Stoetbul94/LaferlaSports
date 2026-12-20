'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface FormStatusMessageProps {
  type: 'success' | 'error';
  children: ReactNode;
}

const STYLES = {
  success: 'bg-green-900/20 border-green-500/50 text-green-400',
  error: 'bg-red-900/20 border-red-500/50 text-red-400',
};

/**
 * Result of a form submission. Scrolls itself into view when it appears,
 * because the submit button is often far below the top of the form.
 */
export default function FormStatusMessage({ type, children }: FormStatusMessageProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: 'center' });
  }, []);

  return (
    <div
      ref={ref}
      role={type === 'error' ? 'alert' : 'status'}
      tabIndex={-1}
      className={`mb-6 rounded-lg border px-6 py-4 focus:outline-none ${STYLES[type]}`}
    >
      {children}
    </div>
  );
}
