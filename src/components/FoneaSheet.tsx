// Shared shell for the playlist screens (roadmap 1.4b part 2a):
// bottom sheet on phones, centered card from 640 px. Light "ticket stock" surface.
import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

type SheetProps = {
  title: ReactNode;
  children: ReactNode;
  /** Close (X button, scrim tap, Escape). Omit to make the sheet non-dismissible. */
  onClose?: () => void;
  /** Tailwind z-index class; callers stack sheets (detail 60, export 70, results 80). */
  z?: string;
  size?: 'md' | 'lg';
  /** Hide the X button (for example while an export is running). */
  closeDisabled?: boolean;
  /** Pinned under the scrolling body */
  footer?: ReactNode;
  /** Let Escape and scrim close the sheet. Default true. */
  dismissible?: boolean;
};

export function FoneaSheet({
  title,
  children,
  onClose,
  z = 'z-[60]',
  size = 'md',
  closeDisabled = false,
  footer,
  dismissible = true,
}: SheetProps) {
  const canClose = !!onClose && dismissible && !closeDisabled;

  useEffect(() => {
    if (!canClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [canClose, onClose]);

  return (
    <div
      className={`fixed inset-0 ${z} flex items-end sm:items-center justify-center bg-fonea-ink/55 sm:p-4`}
      onClick={(e) => {
        e.stopPropagation();
        if (canClose) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md'} max-h-[92vh] flex flex-col bg-white text-fonea-ink rounded-t-[20px] sm:rounded-2xl shadow-[0_-12px_32px_-12px_rgba(0,0,0,0.4)] sm:shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden mx-auto mt-2 h-[5px] w-10 rounded-full bg-fonea-rule" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-2 sm:px-6 sm:pt-5">
          <h2 className="text-xl font-extrabold tracking-tight leading-tight min-w-0">{title}</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              disabled={closeDisabled}
              className="-mr-2 -mt-1 w-11 h-11 grid place-items-center rounded-xl text-fonea-ink-2 hover:bg-fonea-paper disabled:opacity-40 flex-none"
              aria-label="Close"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4 sm:px-6">{children}</div>
        {footer && <div className="px-4 pt-2 pb-6 sm:px-6 sm:pb-5 border-t border-fonea-rule">{footer}</div>}
      </div>
    </div>
  );
}

/** Three-up number tiles used by export and import results. */
export function StatTiles({ items }: { items: { value: ReactNode; label: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2 mb-4">
      {items.map((it) => (
        <div key={it.label} className="rounded-[10px] bg-fonea-paper p-2.5 text-center text-xs text-fonea-ink-2">
          <b className="block text-xl text-fonea-ink tabular-nums">{it.value}</b>
          {it.label}
        </div>
      ))}
    </div>
  );
}

export function SpotifyMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
      <path d="M12 0a12 12 0 100 24 12 12 0 000-24Zm5.2 16.7a.9.9 0 01-1.2.3c-3.2-2-7.6-2.5-12.3-1.3a.9.9 0 01-.4-1.7c5.1-1.3 10.2-.7 13.9 1.6a.9.9 0 01.4 1.1Zm1.7-3.6a1 1 0 01-1.3.3c-3.7-2.3-9.3-3-13.5-1.6a1 1 0 11-.6-1.9c4.9-1.5 11.2-.7 15.5 2a1 1 0 01-.1 1.2Zm.1-3.8c-4.3-2.6-11.4-2.8-15.8-1.5a1.2 1.2 0 11-.7-2.2c5.1-1.5 13-1.2 18 1.8a1.2 1.2 0 01-1.3 2Z" />
    </svg>
  );
}
