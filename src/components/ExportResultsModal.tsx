// src/components/ExportResultsModal.tsx
/**
 * Export Results Modal (Phase 4.5.6; restyled in roadmap 1.4b part 2a)
 *
 * Displays detailed results after exporting a playlist to a streaming platform.
 * Shows success rate, failed songs, and provides options to retry or manually resolve.
 */

import { useState } from 'react';
import { ChevronDown, Link as LinkIcon, RefreshCw, X } from 'lucide-react';
import type { VerificationResult } from '@/services/export/exportVerificationService';
import { FoneaSheet, SpotifyMark, StatTiles } from './FoneaSheet';
import { sheetBtn } from './sheetStyles';

interface ExportResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  verification: VerificationResult;
  playlistUrl?: string;
  platform: string;
  playlistName: string;
  onRetryFailed?: () => void;
}

export function ExportResultsModal({
  isOpen,
  onClose,
  verification,
  playlistUrl,
  platform,
  playlistName,
  onRetryFailed,
}: ExportResultsModalProps) {
  const [showFailedList, setShowFailedList] = useState(false);

  if (!isOpen) return null;

  const { totalSuccessful, totalFailed, successRate, failedSongs } = verification;
  const hasFailures = totalFailed > 0;

  return (
    <FoneaSheet z="z-[80]" title={`Exported to ${platform}`} onClose={onClose}>
      <p className="text-[15px] text-fonea-ink-2 mb-3">
        {hasFailures
          ? `${totalSuccessful} of ${totalSuccessful + totalFailed} songs of "${playlistName}" are in your ${platform} playlist.`
          : `All ${totalSuccessful} songs of "${playlistName}" were added to your ${platform} playlist.`}
      </p>

      <StatTiles
        items={[
          { value: `${successRate.toFixed(0)}%`, label: 'success' },
          { value: totalSuccessful, label: 'added' },
          { value: totalFailed, label: 'failed' },
        ]}
      />

      {/* Failed songs section */}
      {hasFailures && (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => setShowFailedList(!showFailedList)}
            aria-expanded={showFailedList}
            className="w-full min-h-[48px] rounded-[10px] bg-fonea-warn-tint px-3 flex items-center justify-between text-left text-sm font-bold text-[#4d3800]"
          >
            <span>
              {totalFailed} song{totalFailed !== 1 ? 's' : ''} not added
            </span>
            <ChevronDown
              className={`h-5 w-5 transition-transform ${showFailedList ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          <p className="text-[13px] text-fonea-ink-2 mt-2">
            These songs could not be added to your {platform} playlist. They are marked in your Fonea playlist.
          </p>

          {showFailedList && (
            <ul className="mt-2 max-h-64 overflow-y-auto">
              {failedSongs.map((song, idx) => (
                <li key={idx} className="flex items-start gap-2 py-2 border-b-[1.5px] border-fonea-paper text-sm">
                  <X className="h-4 w-4 mt-0.5 text-fonea-magenta flex-none" aria-hidden="true" />
                  <span className="min-w-0">
                    <b className="font-bold">{song.title}</b>
                    <span className="text-fonea-ink-2">, {song.artist}</span>
                    <span className="block text-[13px] text-fonea-ink-2">{song.reason}</span>
                    {song.tier && <span className="block text-xs text-fonea-ink-2">Source: {song.tier}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2 mt-4">
        {playlistUrl && (
          <a
            href={playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${sheetBtn.base} ${platform === 'Spotify' ? sheetBtn.spotify : sheetBtn.ink}`}
          >
            {platform === 'Spotify' ? <SpotifyMark /> : <LinkIcon className="h-5 w-5" aria-hidden="true" />}
            Open in {platform}
          </a>
        )}
        {hasFailures && onRetryFailed && (
          <button type="button" onClick={onRetryFailed} className={`${sheetBtn.base} ${sheetBtn.line}`}>
            <RefreshCw className="h-5 w-5" aria-hidden="true" />
            Retry failed
          </button>
        )}
        <button type="button" onClick={onClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
          Close
        </button>
      </div>
    </FoneaSheet>
  );
}
