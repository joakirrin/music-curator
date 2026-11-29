// src/components/ExportYouTubeModal.tsx
/**
 * Export to YouTube Modal - Chunk 8
 * 
 * Handles 3 scenarios:
 * 1. Export New: Create new playlist on YouTube (first time)
 * 2. Sync: Add only new songs to existing YouTube playlist (append-only)
 * 3. Replace: Delete old playlist and create new one
 */

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Circle, CircleDot, Link as LinkIcon, Youtube } from 'lucide-react';
import { exportPlaylistToYouTube, syncPlaylistToYouTube } from '@/services/youtubePlaylistService';
import { youtubeAuth } from '@/services/youtubeAuth';
import { checkPlaylistLimit } from '@/utils/youtubePlaylistHelpers';
import type { Playlist } from '@/types/playlist';
import type { ExportProgress, ExportReport } from '@/services/export/types';
import { FoneaSheet, StatTiles } from './FoneaSheet';
import { sheetBtn } from './sheetStyles';

interface ExportYouTubeModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlist: Playlist;
  onExportComplete: (updatedPlaylist: Playlist) => void;
}

type ViewState = 'options' | 'exporting' | 'results';
type ExportMode = 'new' | 'sync' | 'replace';

export function ExportYouTubeModal({
  isOpen,
  onClose,
  playlist,
  onExportComplete,
}: ExportYouTubeModalProps) {
  const [viewState, setViewState] = useState<ViewState>('options');
  const [selectedMode, setSelectedMode] = useState<ExportMode>('sync');
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportReport, setExportReport] = useState<ExportReport | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check auth and determine mode on open
  useEffect(() => {
    if (isOpen) {
      checkAuth();
      determineDefaultMode();
    }
  }, [isOpen]);

  const checkAuth = async () => {
    const auth = await youtubeAuth.isAuthenticated();
    setIsAuthenticated(auth);
    
    if (!auth) {
      toast.error('Please log in to YouTube first');
      onClose();
    }
  };

  const determineDefaultMode = () => {
    const hasYouTubePlaylist = !!playlist.platformPlaylists?.youtube?.id;
    
    if (hasYouTubePlaylist) {
      // Default to sync if playlist exists
      setSelectedMode('sync');
    } else {
      // Default to new if no YouTube playlist
      setSelectedMode('new');
    }
  };

  const handleExport = async () => {
    setViewState('exporting');
    setExportProgress({ stage: 'resolving', current: 0, total: 1, message: 'Starting export...' });

    try {
      let report: ExportReport;

      if (selectedMode === 'sync') {
        // Append-only sync
        report = await syncPlaylistToYouTube(playlist, setExportProgress);
      } else {
        // Export new or replace (both create new playlist)
        report = await exportPlaylistToYouTube(playlist, setExportProgress);
      }

      setExportReport(report);
      setViewState('results');

      if (report.success) {
        // Update playlist with YouTube info
        const updatedPlaylist: Playlist = {
          ...playlist,
          platformPlaylists: {
            ...playlist.platformPlaylists,
            youtube: {
              id: report.playlistId!,
              url: report.playlistUrl!,
              synced: true,
            },
          },
        };

        onExportComplete(updatedPlaylist);
        
        if (selectedMode === 'sync') {
          toast.success(`Added ${report.successful.total} songs to YouTube!`);
        } else {
          toast.success('Playlist exported to YouTube!');
        }
      } else {
        toast.error(report.error || 'Export failed');
      }
    } catch (error) {
      console.error('Export error:', error);
      toast.error(error instanceof Error ? error.message : 'Export failed');
      setViewState('options');
    }
  };

  const handleClose = () => {
    if (viewState === 'exporting') return; // Don't close during export
    
    setViewState('options');
    setExportProgress(null);
    setExportReport(null);
    onClose();
  };

  if (!isOpen || !isAuthenticated) return null;

  const hasYouTubePlaylist = !!playlist.platformPlaylists?.youtube?.id;
  const songCount = playlist.songs.length;
  const limitWarning = checkPlaylistLimit(songCount);
  const busy = viewState === 'exporting';

  const modeCard = (mode: ExportMode, title: string, text: string) => {
    const on = selectedMode === mode;
    return (
      <label
        key={mode}
        className={`flex items-start gap-2.5 rounded-xl border-[1.5px] p-3 cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-[#2f5bff] ${
          on ? 'border-fonea-teal bg-fonea-teal-tint' : 'border-fonea-rule'
        }`}
      >
        <input
          type="radio"
          name="exportMode"
          value={mode}
          checked={on}
          onChange={() => setSelectedMode(mode)}
          className="sr-only"
        />
        {on ? (
          <CircleDot className="h-[22px] w-[22px] text-fonea-teal flex-none" aria-hidden="true" />
        ) : (
          <Circle className="h-[22px] w-[22px] text-fonea-rule flex-none" aria-hidden="true" />
        )}
        <span>
          <b className="block">{title}</b>
          <span className="text-[13px] text-fonea-ink-2">{text}</span>
        </span>
      </label>
    );
  };

  const footer =
    viewState === 'options' ? (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={handleExport}
          disabled={!!limitWarning && limitWarning.startsWith('Cannot')}
          className={`${sheetBtn.base} ${sheetBtn.danger}`}
        >
          <Youtube className="h-5 w-5" aria-hidden="true" />
          {selectedMode === 'sync' ? 'Sync to YouTube' : 'Export to YouTube'}
        </button>
        <button type="button" onClick={handleClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
          Cancel
        </button>
      </div>
    ) : viewState === 'exporting' ? (
      <button type="button" disabled className={`${sheetBtn.base} ${sheetBtn.line}`}>
        Exporting...
      </button>
    ) : (
      <div className="flex flex-col gap-2">
        {exportReport?.playlistUrl && (
          <a
            href={exportReport.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${sheetBtn.base} ${sheetBtn.ink}`}
          >
            <LinkIcon className="h-5 w-5" aria-hidden="true" />
            Open on YouTube
          </a>
        )}
        <button type="button" onClick={handleClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
          Close
        </button>
      </div>
    );

  return (
    <FoneaSheet
      z="z-[70]"
      title={
        viewState === 'results' && exportReport
          ? exportReport.success
            ? selectedMode === 'sync'
              ? 'Synced to YouTube'
              : 'Exported to YouTube'
            : 'Export failed'
          : viewState === 'exporting'
            ? selectedMode === 'sync'
              ? 'Syncing to YouTube'
              : 'Exporting to YouTube'
            : 'Export to YouTube'
      }
      onClose={handleClose}
      closeDisabled={busy}
      dismissible={!busy}
      footer={footer}
    >
      {viewState === 'options' && (
        <div>
          <p className="text-[15px] text-fonea-ink-2 mb-3">
            "{playlist.name}", {songCount} song{songCount !== 1 ? 's' : ''}
            {playlist.isPublic ? ', public' : ', private'}.{' '}
            {hasYouTubePlaylist
              ? 'This playlist is already on YouTube. What should happen?'
              : `Creates a new playlist on YouTube with all ${songCount} songs.`}
          </p>

          {limitWarning && (
            <p className="rounded-[10px] bg-fonea-warn-tint p-3 text-sm font-semibold text-[#4d3800] mb-3" role="alert">
              {limitWarning}
            </p>
          )}

          <div className="space-y-2">
            {hasYouTubePlaylist && (
              <>
                {modeCard('sync', 'Add new songs', 'Keeps what is there and adds the new songs at the end. The safest option.')}
                {modeCard(
                  'replace',
                  'Replace playlist',
                  `Removes all songs and creates a fresh playlist with the current ${songCount} songs.`
                )}
              </>
            )}
            {modeCard(
              'new',
              hasYouTubePlaylist ? 'Create a new playlist' : 'Create new playlist',
              hasYouTubePlaylist
                ? `Leaves the old one untouched (suggested name: "${playlist.name} (2)").`
                : 'Creates a brand new playlist on YouTube with all songs.'
            )}
          </div>
        </div>
      )}

      {viewState === 'exporting' && exportProgress && (
        <div className="py-2" role="status">
          <p className="text-[15px] text-fonea-ink-2 mb-3">{exportProgress.message}</p>
          <div className="h-2 rounded-full bg-fonea-paper overflow-hidden">
            <div
              className="h-full bg-fonea-magenta transition-all duration-300"
              style={{ width: `${(exportProgress.current / exportProgress.total) * 100}%` }}
            />
          </div>
          <p className="text-sm text-fonea-ink-2 text-center mt-1 tabular-nums">
            {exportProgress.current} / {exportProgress.total}
          </p>

          <div className="grid grid-cols-3 gap-2 text-xs font-semibold mt-4">
            {[
              ['resolving', 'Resolving songs'],
              ['creating', selectedMode === 'sync' ? 'Checking playlist' : 'Creating playlist'],
              ['adding_tracks', 'Adding songs'],
            ].map(([stage, label]) => (
              <div
                key={stage}
                className={`rounded-lg p-2 text-center ${
                  exportProgress.stage === stage ? 'bg-fonea-magenta-tint text-fonea-magenta' : 'bg-fonea-paper text-fonea-ink-2'
                }`}
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      )}

      {viewState === 'results' && exportReport && (
        <div>
          <p className="text-[15px] text-fonea-ink-2 mb-3">
            {exportReport.success
              ? `"${playlist.name}" is synced with YouTube.`
              : exportReport.error || `"${playlist.name}" could not be exported.`}
          </p>

          <StatTiles
            items={[
              { value: `${exportReport.statistics.successRate.toFixed(0)}%`, label: 'success' },
              { value: exportReport.successful.total, label: selectedMode === 'sync' ? 'added' : 'exported' },
              { value: exportReport.failed.count, label: 'failed' },
            ]}
          />
          <p className="text-xs text-fonea-ink-2 text-center tabular-nums mb-3">
            Took {(exportReport.statistics.exportDuration / 1000).toFixed(1)}s
          </p>

          {exportReport.failed.count > 0 && (
            <p className="rounded-[10px] bg-fonea-warn-tint p-3 text-sm font-semibold text-[#4d3800]">
              {exportReport.failed.count} song{exportReport.failed.count !== 1 ? 's' : ''} could not be added (not found
              on YouTube or unavailable).
            </p>
          )}
        </div>
      )}
    </FoneaSheet>
  );
}
