// src/components/ImportYouTubePlaylistModal.tsx
/**
 * Import YouTube Playlist Modal
 * 
 * Allows users to:
 * 1. View their YouTube playlists
 * 2. Select a playlist to import
 * 3. See import progress
 * 4. View import results (success rate, failed songs)
 * 5. Save the imported playlist to Fonea
 */

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Link as LinkIcon, Music, RefreshCw } from 'lucide-react';
import { youtubeAuth } from '@/services/youtubeAuth';
import { 
  getUserYouTubePlaylists, 
  importYouTubePlaylistToFonea 
} from '@/services/youtubePlaylistService';
import type { ImportProgress } from '@/services/export/types';
import type { Playlist } from '@/types/playlist';
import { FoneaSheet, StatTiles } from './FoneaSheet';
import { sheetBtn } from './sheetStyles';

interface YouTubePlaylistInfo {
  id: string;
  name: string;
  description: string;
  itemCount: number;
  thumbnailUrl?: string;
  isPublic: boolean;
  url: string;
  createdAt: string;
}

interface ImportYouTubePlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlaylistImported: (playlist: Playlist) => void;
}

type ViewState = 'list' | 'importing' | 'results';

export function ImportYouTubePlaylistModal({
  isOpen,
  onClose,
  onPlaylistImported,
}: ImportYouTubePlaylistModalProps) {
  const [viewState, setViewState] = useState<ViewState>('list');
  const [playlists, setPlaylists] = useState<YouTubePlaylistInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Import state
  const [importProgress, setImportProgress] = useState<ImportProgress | null>(null);
  const [importedPlaylist, setImportedPlaylist] = useState<Playlist | null>(null);
  const [importStats, setImportStats] = useState<{
    successRate: number;
    successful: number;
    failed: number;
    duration: number;
  } | null>(null);

  // Load playlists when modal opens
  useEffect(() => {
    if (isOpen && viewState === 'list') {
      loadPlaylists();
    }
  }, [isOpen, viewState]);

  const loadPlaylists = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Check if authenticated
      const isAuthenticated = await youtubeAuth.isAuthenticated();
      
      if (!isAuthenticated) {
        setError('Please log in to YouTube first');
        setLoading(false);
        return;
      }

      // Fetch playlists
      const fetchedPlaylists = await getUserYouTubePlaylists();
      setPlaylists(fetchedPlaylists);
      
      if (fetchedPlaylists.length === 0) {
        setError('No playlists found in your YouTube account');
      }
    } catch (err) {
      console.error('Failed to load YouTube playlists:', err);
      setError(err instanceof Error ? err.message : 'Failed to load playlists');
      toast.error('Failed to load YouTube playlists');
    } finally {
      setLoading(false);
    }
  };

  const handleImportPlaylist = async (playlistId: string) => {
    setViewState('importing');
    setImportProgress({ stage: 'fetching_playlist', current: 0, total: 1, message: 'Starting import...' });

    try {
      const { playlist, metadata, statistics } = await importYouTubePlaylistToFonea(
        playlistId,
        (progress: ImportProgress) => {
          setImportProgress(progress);
        }
      );

      // Success!
      setImportedPlaylist(playlist);
      setImportStats({
        successRate: (statistics.successful / metadata.itemCount) * 100,
        successful: statistics.successful,
        failed: statistics.failed,
        duration: statistics.duration,
      });
      setViewState('results');

      toast.success(`Imported "${playlist.name}"`, {
        description: `${statistics.successful} songs imported successfully`,
      });
    } catch (err) {
      console.error('Import failed:', err);
      const errorMessage = err instanceof Error ? err.message : 'Import failed';
      setError(errorMessage);
      toast.error('Import failed', { description: errorMessage });
      setViewState('list');
    }
  };

  const handleSavePlaylist = () => {
    if (importedPlaylist) {
      onPlaylistImported(importedPlaylist);
      toast.success('Playlist added to Fonea');
      handleClose();
    }
  };

  const handleClose = () => {
    // Reset state
    setViewState('list');
    setImportProgress(null);
    setImportedPlaylist(null);
    setImportStats(null);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  const importing = viewState === 'importing';

  const footer =
    viewState === 'list' ? (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={loadPlaylists}
          disabled={loading}
          className={`${sheetBtn.base} ${sheetBtn.line}`}
        >
          <RefreshCw className="h-5 w-5" aria-hidden="true" />
          Refresh
        </button>
        <button type="button" onClick={handleClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
          Cancel
        </button>
      </div>
    ) : viewState === 'results' ? (
      <div className="flex flex-col gap-2">
        <button type="button" onClick={handleSavePlaylist} className={`${sheetBtn.base} ${sheetBtn.ink}`}>
          Add to Fonea
        </button>
        <button type="button" onClick={handleClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
          Close
        </button>
      </div>
    ) : undefined;

  return (
    <FoneaSheet
      z="z-[80]"
      size="lg"
      title={viewState === 'results' ? 'Import complete' : importing ? 'Importing from YouTube' : 'Import from YouTube'}
      onClose={handleClose}
      closeDisabled={importing}
      dismissible={!importing}
      footer={footer}
    >
      {/* LIST VIEW */}
      {viewState === 'list' && (
        <div>
          <p className="text-[15px] text-fonea-ink-2 mb-3">
            Choose one of your YouTube playlists. Fonea checks each song and adds it to your library as a new playlist.
          </p>

          {loading && (
            <div className="flex flex-col items-center justify-center py-10" role="status">
              <div className="animate-spin motion-reduce:animate-none rounded-full h-10 w-10 border-b-2 border-fonea-magenta mb-3"></div>
              <p className="text-sm text-fonea-ink-2">Loading your YouTube playlists...</p>
            </div>
          )}

          {error && (
            <p className="rounded-[10px] bg-fonea-magenta-tint p-3 text-sm font-semibold text-fonea-magenta" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && playlists.length > 0 && (
            <>
              <p className="text-sm font-bold text-fonea-ink-2 mb-1 tabular-nums">
                {playlists.length} playlists found. Tap one to import it.
              </p>
              <ul>
                {playlists.map((playlist) => (
                  <li key={playlist.id}>
                    <button
                      type="button"
                      onClick={() => handleImportPlaylist(playlist.id)}
                      className="w-full min-h-[64px] flex items-center gap-3 py-2.5 border-b-[1.5px] border-fonea-paper text-left"
                    >
                      {playlist.thumbnailUrl ? (
                        <img src={playlist.thumbnailUrl} alt="" className="w-16 h-10 rounded-md object-cover flex-none" />
                      ) : (
                        <span className="w-16 h-10 rounded-md bg-fonea-paper grid place-items-center flex-none">
                          <Music className="h-5 w-5 text-fonea-ink-2" aria-hidden="true" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <b className="block font-bold truncate">{playlist.name}</b>
                        <span className="block text-[13px] text-fonea-ink-2 tabular-nums">
                          {playlist.itemCount} {playlist.itemCount === 1 ? 'video' : 'videos'}
                          {playlist.isPublic ? ' · Public' : ' · Private'}
                        </span>
                        {playlist.description && (
                          <span className="block text-[13px] text-fonea-ink-2 line-clamp-1">{playlist.description}</span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-[13px] text-fonea-ink-2 mt-3">
                Videos that are not songs, or that can't be matched, are counted as failed so you can review them.
              </p>
            </>
          )}

          {!loading && !error && playlists.length === 0 && (
            <p className="text-sm text-fonea-ink-2 py-6 text-center">No playlists found.</p>
          )}
        </div>
      )}

      {/* IMPORTING VIEW */}
      {importing && importProgress && (
        <div className="py-4" role="status">
          <div className="flex items-center justify-between text-sm text-fonea-ink-2 mb-2">
            <span className="capitalize">{importProgress.stage.replace(/_/g, ' ')}</span>
            <span className="tabular-nums">
              {importProgress.current} / {importProgress.total}
            </span>
          </div>
          <div className="h-2 rounded-full bg-fonea-paper overflow-hidden">
            <div
              className="h-full bg-fonea-magenta transition-all duration-300 ease-out"
              style={{ width: `${Math.min((importProgress.current / importProgress.total) * 100, 100)}%` }}
            />
          </div>
          <p className="font-bold text-center mt-4">{importProgress.message}</p>
          <p className="text-sm text-fonea-ink-2 text-center mt-1">This may take a few moments. Please wait.</p>
        </div>
      )}

      {/* RESULTS VIEW */}
      {viewState === 'results' && importedPlaylist && importStats && (
        <div>
          <p className="text-[15px] text-fonea-ink-2 mb-3">
            {importStats.successful} of {importStats.successful + importStats.failed} songs of "{importedPlaylist.name}" are ready.
          </p>

          <StatTiles
            items={[
              { value: `${importStats.successRate.toFixed(0)}%`, label: 'success' },
              { value: importStats.successful, label: 'imported' },
              { value: importStats.failed, label: 'failed' },
            ]}
          />
          <p className="text-xs text-fonea-ink-2 text-center tabular-nums mb-3">
            Took {(importStats.duration / 1000).toFixed(1)}s
          </p>

          {importedPlaylist.platformPlaylists?.youtube?.url && (
            <a
              href={importedPlaylist.platformPlaylists.youtube.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-bold underline underline-offset-4 break-all"
            >
              <LinkIcon className="h-4 w-4 flex-none" aria-hidden="true" />
              Open on YouTube
            </a>
          )}

          {importStats.failed > 0 && (
            <p className="rounded-[10px] bg-fonea-warn-tint p-3 text-sm font-semibold text-[#4d3800] mt-2">
              {importStats.failed} song{importStats.failed !== 1 ? 's' : ''} could not be imported (likely deleted or
              private videos).
            </p>
          )}

          <p className="text-[13px] text-fonea-ink-2 mt-3">
            Tap "Add to Fonea" to save it. Then you can edit it, export it to Spotify, or ask for recommendations.
          </p>
        </div>
      )}
    </FoneaSheet>
  );
}
