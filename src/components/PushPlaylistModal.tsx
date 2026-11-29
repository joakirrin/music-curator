// FILE: src/components/PushPlaylistModal.tsx (MODIFIED - Phase 4.5.6)

import { useState, useEffect } from 'react';
import type { Playlist } from '@/types/playlist';
import type { Song } from '@/types/song';
import { FoneaLogo } from './FoneaLogo';
import { FoneaSheet, SpotifyMark, StatTiles } from './FoneaSheet';
import { sheetBtn, sheetInput, sheetLabel } from './sheetStyles';
// MODIFIED: Import the new types and components
import { pushPlaylistToSpotify } from '@/services/spotifyPlaylistService';
import type { ExtendedPushResult } from '@/services/export/spotifyExportVerification';
import type { VerificationResult } from '@/services/export/exportVerificationService';
import { ExportResultsModal } from './ExportResultsModal';
import { formatPlaylistDescription } from '@/utils/formatters';
import { FEATURES } from '@/config/features';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlist: Playlist | null;
  onSuccess: (playlistId: string, spotifyPlaylistId: string, spotifyUrl: string) => void;
  // NEW: Callback to update playlist songs with sync status
  onUpdatePlaylistSongs?: (playlistId: string, updatedSongs: Song[]) => void;
};

type Stage = 'confirm' | 'pushing' | 'success' | 'error';

export const PushPlaylistModal = ({
  open,
  onOpenChange,
  playlist,
  onSuccess,
  onUpdatePlaylistSongs, // NEW
}: Props) => {
  const [stage, setStage] = useState<Stage>('confirm');
  const [_progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [result, setResult] = useState<ExtendedPushResult | null>(null);
  const [description, setDescription] = useState(playlist?.description || '');
  
  // NEW: State for export results modal
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);

  // Reset when modal opens
  useEffect(() => {
    if (open) {
      setStage('confirm');
      setProgress(0);
      setProgressMessage('');
      setResult(null);
      setDescription(playlist?.description || '');
      // NEW: Reset results modal state
      setShowResultsModal(false);
      setVerificationResult(null);
    }
  }, [open, playlist]);

  const handlePush = async () => {
    if (!playlist) return;

    setStage('pushing');
    setProgress(0);

    const playlistToPush: Playlist = {
      ...playlist,
      description: description,
    };

    // MODIFIED: Call returns ExtendedPushResult now
    const result: ExtendedPushResult = await pushPlaylistToSpotify(playlistToPush, (progressUpdate) => {
      setProgress(progressUpdate.current);
      setProgressMessage(progressUpdate.message);
      if (progressUpdate.stage === 'resolving') {
        setProgressMessage(progressUpdate.message);
      }
    });

    setResult(result);

    if (result.success && result.playlistId && result.playlistUrl) {
      // NEW: Update songs with sync status
      if (result.updatedSongs && onUpdatePlaylistSongs) {
        onUpdatePlaylistSongs(playlist.id, result.updatedSongs);
      }
      
      // NEW: Show verification results if available
      if (result.verification) {
        setVerificationResult(result.verification);
        setShowResultsModal(true);
      }
      
      setStage('success');
      onSuccess(playlist.id, result.playlistId, result.playlistUrl);
    } else {
      setStage('error');
    }
  };

  const handleClose = () => {
    onOpenChange(false);
  };
  
  // NEW: Handle closing the results modal
  const handleResultsModalClose = () => {
    setShowResultsModal(false);
    handleClose();
  };

  const songsWithDirectLink = playlist?.songs.filter(song => {
      const hasPlatformId = !!song.platformIds?.spotify?.id;
      const hasLegacyId = 
        song.serviceUri?.startsWith('spotify:') ||
        song.spotifyUri?.startsWith('spotify:') ||
        !!song.serviceId ||
        !!song.spotifyId;
      return hasPlatformId || hasLegacyId;
  }) || [];

  const songsToBeSearched = (playlist?.songs.length || 0) - songsWithDirectLink.length;

  if (!open || !playlist) return null;

  const previewDescription = formatPlaylistDescription(description);
  const busy = stage === 'pushing';
  const titles: Record<Stage, string> = {
    confirm: 'Export to Spotify',
    pushing: 'Exporting to Spotify',
    success: 'Exported to Spotify',
    error: 'Export failed',
  };

  return (
    <>
      <FoneaSheet
        z="z-[70]"
        title={titles[stage]}
        onClose={handleClose}
        closeDisabled={busy}
        dismissible={!busy}
      >
        {/* Confirm Stage */}
        {stage === 'confirm' && (
          <div>
            <p className="text-[15px] text-fonea-ink-2 mb-3">
              Creates "{playlist.name}" in your Spotify account, or updates it if it's already there.
            </p>

            <StatTiles
              items={[
                { value: playlist.songs.length, label: 'songs' },
                { value: songsWithDirectLink.length, label: 'found directly' },
                { value: songsToBeSearched, label: 'to search' },
              ]}
            />

            <label htmlFor="description" className={sheetLabel}>
              Description (optional)
            </label>
            <textarea
              id="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${sheetInput} py-2 resize-none`}
              placeholder="My favorite tracks for beach days..."
            />

            <p className={`${sheetLabel} mt-3`}>Preview</p>
            <div className="rounded-[10px] bg-fonea-paper p-3 text-sm text-fonea-ink-2 whitespace-pre-wrap">
              {previewDescription}
            </div>
            {FEATURES.BRANDING_ON_EXPORT.enabled && !FEATURES.BRANDING_ON_EXPORT.removable && (
              <p className="text-xs text-fonea-ink-2 text-center mt-2">
                Branding can be removed with Premium (coming soon)
              </p>
            )}

            {songsToBeSearched > 0 && (
              <p className="text-[13px] text-fonea-ink-2 mt-3 leading-snug">
                The {songsToBeSearched} song{songsToBeSearched !== 1 ? 's' : ''} without a direct link will be found with a smart search. This may take a moment.
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handlePush}
                disabled={playlist.songs.length === 0}
                className={`${sheetBtn.base} ${sheetBtn.spotify}`}
              >
                <SpotifyMark />
                Export to Spotify
              </button>
              <button type="button" onClick={handleClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Pushing Stage */}
        {stage === 'pushing' && (
          <div className="py-4" role="status">
            <div className="flex justify-center mb-4">
              <FoneaLogo variant="icon" className="h-16 w-16 text-fonea-ink animate-bounce motion-reduce:animate-none" />
            </div>
            <p className="text-center font-bold text-lg mb-1">Exporting your playlist...</p>
            <p className="text-center text-sm text-fonea-ink-2 mb-4">{progressMessage || 'Initializing...'}</p>
            <div className="h-2 rounded-full bg-fonea-paper overflow-hidden">
              <div
                className="h-full bg-fonea-teal transition-all duration-300 ease-out"
                style={{ width: `${_progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Success Stage */}
        {stage === 'success' && result && !showResultsModal && (
          <div>
            <p className="text-[15px] text-fonea-ink-2 mb-4">"{playlist.name}" is now on Spotify.</p>
            <div className="flex flex-col gap-2">
              {result.playlistUrl && (
                <a
                  href={result.playlistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${sheetBtn.base} ${sheetBtn.spotify}`}
                >
                  <SpotifyMark />
                  Open in Spotify
                </a>
              )}
              <button type="button" onClick={handleClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
                Close
              </button>
            </div>
          </div>
        )}

        {/* Error Stage */}
        {stage === 'error' && result && (
          <div>
            <p className="font-bold mb-1">Something went wrong</p>
            <p className="text-[15px] text-fonea-ink-2 mb-3">{result.error || 'Failed to push playlist to Spotify'}</p>
            <div className="rounded-[10px] bg-fonea-magenta-tint p-3 text-sm text-fonea-magenta font-semibold mb-4">
              {result.error?.includes('Not logged in')
                ? 'Please sign in to Spotify and try again.'
                : result.error?.includes('No songs could be found')
                ? 'No songs could be found on Spotify, even with smart search.'
                : 'Try again or check your internet connection.'}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setStage('confirm');
                  setResult(null);
                }}
                className={`${sheetBtn.base} ${sheetBtn.ink}`}
              >
                Try again
              </button>
              <button type="button" onClick={handleClose} className={`${sheetBtn.base} ${sheetBtn.line}`}>
                Close
              </button>
            </div>
          </div>
        )}
      </FoneaSheet>

      {/* Export Results Modal */}
      {showResultsModal && verificationResult && (
        <ExportResultsModal
          isOpen={showResultsModal}
          onClose={handleResultsModalClose}
          verification={verificationResult}
          playlistUrl={result?.playlistUrl}
          platform="Spotify"
          playlistName={playlist?.name || ''}
          onRetryFailed={() => {
            // TODO: Implement retry logic
            console.log('Retry failed songs - to be implemented');
            setShowResultsModal(false);
          }}
        />
      )}
    </>
  );
};
