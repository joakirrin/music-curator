// src/components/SessionIndicator.tsx
/**
 * Displays current session duration and provides "New Session" button (desktop).
 * On phones the same action lives in the menu sheet.
 */

import { useSessionState } from '@/hooks/useSessionState';
import { confirmNewSession } from '@/utils/confirmNewSession';

type Props = {
  songCount: number;
  onNewSession: () => void;
};

export function SessionIndicator({ songCount, onNewSession }: Props) {
  const { formattedDuration } = useSessionState();

  return (
    <div className="hidden sm:block bg-fonea-stock border-b border-fonea-rule">
      <div className="container mx-auto px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-fonea-ink-2">
          <span>
            <span className="font-bold text-fonea-ink tabular-nums">{songCount}</span> song{songCount !== 1 ? 's' : ''} in library
          </span>
          <span className="hidden md:inline">
            Session: <span className="font-semibold text-fonea-ink tabular-nums">{formattedDuration}</span>
          </span>
        </div>
        <button
          onClick={() => confirmNewSession(songCount, onNewSession)}
          className="min-h-[36px] px-3 rounded-lg border border-fonea-rule bg-fonea-stock text-fonea-ink text-sm font-semibold hover:border-fonea-ink transition-colors"
          title="Clear chat and library, start fresh session"
        >
          New Session
        </button>
      </div>
    </div>
  );
}
